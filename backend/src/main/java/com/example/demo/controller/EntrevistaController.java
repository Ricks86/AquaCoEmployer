package com.example.demo.controller;

import com.example.demo.Model.Entrevista;
import com.example.demo.Model.RespuestaEntrevista;
import com.example.demo.dto.AnalisisAudioResponseDTO;
import com.example.demo.dto.CrearRespuestaRequest;
import com.example.demo.dto.EntrevistaDetalleDTO;
import com.example.demo.dto.RespuestaEntrevistaDTO;
import com.example.demo.repositories.EntrevistaRepository;
import com.example.demo.repositories.RespuestaEntrevistaRepository;
import com.example.demo.service.GeminiEntrevistaService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/entrevistas")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class EntrevistaController {

    private final EntrevistaRepository entrevistaRepository;
    private final RespuestaEntrevistaRepository respuestaEntrevistaRepository;
    private final GeminiEntrevistaService geminiEntrevistaService;

    /**
     * POST /api/entrevistas/analizar-audio
     * Analiza el fragmento de audio de una respuesta de entrevista mediante Gemini IA,
     * obteniendo transcripción diarizada ([Evaluador]: y [Candidato]:), puntaje sugerido (0.00 a 1.00),
     * evaluación breve y pregunta de refuerzo si el puntaje es menor a 0.60.
     */
    @PostMapping(value = "/analizar-audio", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AnalisisAudioResponseDTO> analizarAudio(
            @RequestParam("audio") MultipartFile audio,
            @RequestParam(value = "textoPregunta", required = false, defaultValue = "") String textoPregunta,
            @RequestParam(value = "respuestaEsperada", required = false, defaultValue = "") String respuestaEsperada,
            @RequestParam(value = "contextoPrevio", required = false) String contextoPrevio,
            @RequestHeader(value = "X-Gemini-Api-Key", required = false) String apiKey) {

        log.info("Analizando audio de entrevista para pregunta: '{}'", textoPregunta);

        AnalisisAudioResponseDTO resultado = geminiEntrevistaService.analizarAudioPregunta(
                audio, textoPregunta, respuestaEsperada, contextoPrevio, apiKey);

        return ResponseEntity.ok(resultado);
    }

    /**
     * POST /api/entrevistas/{entrevistaId}/respuestas
     * Registra la evaluación de una pregunta individual, almacena la transcripción de ese tramo
     * y recalcula automáticamente el puntaje promedio de la entrevista padre en la base de datos Oracle.
     */
    @PostMapping("/{entrevistaId}/respuestas")
    @Transactional
    public ResponseEntity<RespuestaEntrevistaDTO> registrarRespuesta(
            @PathVariable String entrevistaId,
            @RequestBody CrearRespuestaRequest request) {

        Long idNumerico = parseEntrevistaId(entrevistaId);
        log.info("Registrando respuesta para entrevista ID: {}", idNumerico);

        Entrevista entrevista = entrevistaRepository.findById(idNumerico)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Entrevista no encontrada con ID: " + entrevistaId));

        // 1. Validar y acotar puntaje (escala 0.0 a 1.0)
        Double puntaje = request.getPuntaje();
        if (puntaje != null) {
            puntaje = Math.max(0.0, Math.min(1.0, puntaje));
        }

        // 2. Crear y guardar la entidad RespuestaEntrevista
        RespuestaEntrevista respuesta = RespuestaEntrevista.builder()
                .entrevista(entrevista)
                .textoPregunta(request.getTextoPregunta())
                .transcripcionFragmento(request.getTranscripcionFragmento())
                .puntaje(puntaje)
                .observaciones(request.getObservaciones())
                .build();

        RespuestaEntrevista guardada = respuestaEntrevistaRepository.save(respuesta);

        // 3. Asociar en memoria a la entrevista y recalcular el puntaje promedio
        if (entrevista.getRespuestas() == null) {
            entrevista.setRespuestas(new ArrayList<>());
        }
        entrevista.getRespuestas().add(guardada);
        entrevista.recalcularPuntajePromedio();

        // Si la entrevista estaba pendiente o agendada, pasa a "En evaluación"
        String estadoActual = entrevista.getEstado();
        if ("Pendiente".equalsIgnoreCase(estadoActual)
                || "Por agendar".equalsIgnoreCase(estadoActual)
                || "Agendado".equalsIgnoreCase(estadoActual)) {
            entrevista.setEstado("En evaluación");
        }

        entrevistaRepository.save(entrevista);

        log.info("Respuesta registrada (ID: {}). Nuevo promedio de entrevista #{}: {}",
                guardada.getId(), entrevista.getId(), entrevista.getPuntajePromedio());

        return ResponseEntity.ok(toRespuestaDTO(guardada));
    }

    /**
     * GET /api/entrevistas/postulante/{postulanteId}
     * Devuelve la entrevista activa (o más reciente) de un postulante junto con todas
     * las respuestas evaluadas hasta el momento.
     */
    @GetMapping("/postulante/{postulanteId}")
    @Transactional(readOnly = true)
    public ResponseEntity<EntrevistaDetalleDTO> getEntrevistaActiva(@PathVariable Long postulanteId) {
        log.info("Consultando entrevista activa para postulante ID: {}", postulanteId);

        // Prioridad: 1) En evaluación / En proceso, 2) Agendado / Por agendar / Pendiente, 3) la más reciente registrada
        Entrevista entrevista = entrevistaRepository.findFirstByPostulanteIdAndEstadoIgnoreCase(postulanteId, "En evaluación")
                .or(() -> entrevistaRepository.findFirstByPostulanteIdAndEstadoIgnoreCase(postulanteId, "En proceso"))
                .or(() -> entrevistaRepository.findFirstByPostulanteIdAndEstadoIgnoreCase(postulanteId, "Agendado"))
                .or(() -> entrevistaRepository.findFirstByPostulanteIdAndEstadoIgnoreCase(postulanteId, "Por agendar"))
                .or(() -> entrevistaRepository.findFirstByPostulanteIdAndEstadoIgnoreCase(postulanteId, "Pendiente"))
                .or(() -> entrevistaRepository.findFirstByPostulanteIdOrderByIdDesc(postulanteId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No se encontró ninguna entrevista para el postulante con ID: " + postulanteId));

        return ResponseEntity.ok(toEntrevistaDetalleDTO(entrevista));
    }

    /**
     * PUT /api/entrevistas/{entrevistaId}/transcripcion
     * Permite actualizar la transcripción completa de la sesión acumulada.
     */
    @PutMapping("/{entrevistaId}/transcripcion")
    @Transactional
    public ResponseEntity<EntrevistaDetalleDTO> actualizarTranscripcionCompleta(
            @PathVariable String entrevistaId,
            @RequestBody Map<String, String> body) {

        Long idNumerico = parseEntrevistaId(entrevistaId);
        Entrevista entrevista = entrevistaRepository.findById(idNumerico)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Entrevista no encontrada con ID: " + entrevistaId));

        String transcripcion = body.get("transcripcionCompleta");
        if (transcripcion != null) {
            entrevista.setTranscripcionCompleta(transcripcion);
        }

        Entrevista guardada = entrevistaRepository.save(entrevista);
        return ResponseEntity.ok(toEntrevistaDetalleDTO(guardada));
    }

    /**
     * Parsea identificadores numéricos o con prefijo "SOL-" (ej: "SOL-1" -> 1L).
     */
    private Long parseEntrevistaId(String idStr) {
        if (idStr == null || idStr.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID de entrevista no proporcionado");
        }
        String clean = idStr.trim();
        if (clean.toUpperCase().startsWith("SOL-")) {
            clean = clean.substring(4);
        }
        try {
            return Long.parseLong(clean);
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Formato de ID inválido: " + idStr);
        }
    }

    private RespuestaEntrevistaDTO toRespuestaDTO(RespuestaEntrevista r) {
        return RespuestaEntrevistaDTO.builder()
                .id(r.getId())
                .entrevistaId(r.getEntrevista() != null ? r.getEntrevista().getId() : null)
                .textoPregunta(r.getTextoPregunta())
                .transcripcionFragmento(r.getTranscripcionFragmento())
                .puntaje(r.getPuntaje())
                .observaciones(r.getObservaciones())
                .build();
    }

    private EntrevistaDetalleDTO toEntrevistaDetalleDTO(Entrevista e) {
        List<RespuestaEntrevistaDTO> respuestasDTO = (e.getRespuestas() != null)
                ? e.getRespuestas().stream().map(this::toRespuestaDTO).collect(Collectors.toList())
                : List.of();

        return EntrevistaDetalleDTO.builder()
                .id(e.getId())
                .idFormateado("SOL-" + e.getId())
                .postulanteId(e.getPostulante() != null ? e.getPostulante().getId() : null)
                .postulanteNombre(e.getPostulante() != null ? e.getPostulante().getNombre() : "")
                .cargo(e.getPostulante() != null && e.getPostulante().getCargo() != null
                        ? e.getPostulante().getCargo().getNombre() : "")
                .evaluador(e.getEvaluador() != null ? e.getEvaluador().getNombre() : "")
                .fecha(e.getFecha())
                .fechaEvaluacion(e.getFechaEvaluacion())
                .estado(e.getEstado())
                .puntajePromedio(e.getPuntajePromedio() != null ? e.getPuntajePromedio() : 0.0)
                .transcripcionCompleta(e.getTranscripcionCompleta())
                .comentarios(e.getComentarios())
                .criterioCompetencias(e.getCriterioCompetencias())
                .criterioZulliger(e.getCriterioZulliger())
                .criterioReferencias(e.getCriterioReferencias())
                .criterioFitCultural(e.getCriterioFitCultural())
                .respuestas(respuestasDTO)
                .build();
    }
}
