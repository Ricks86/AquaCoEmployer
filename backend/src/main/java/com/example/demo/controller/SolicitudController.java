package com.example.demo.controller;

import com.example.demo.Model.Entrevista;
import com.example.demo.Model.Evaluador;
import com.example.demo.Model.Postulante;
import com.example.demo.dto.ActualizarEvaluacionRequest;
import com.example.demo.dto.AgendarCitaRequest;
import com.example.demo.dto.CrearSolicitudRequest;
import com.example.demo.dto.SolicitudDTO;
import com.example.demo.repositories.EntrevistaRepository;
import com.example.demo.repositories.EvaluadorRepository;
import com.example.demo.repositories.PostulanteRepository;
import com.example.demo.service.ResendEmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/solicitudes")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class SolicitudController {

    private final EntrevistaRepository entrevistaRepository;
    private final PostulanteRepository postulanteRepository;
    private final EvaluadorRepository evaluadorRepository;
    private final ResendEmailService resendEmailService;

    @GetMapping
    public ResponseEntity<List<SolicitudDTO>> getAllSolicitudes() {
        List<Entrevista> entrevistas = entrevistaRepository.findAllByOrderByIdDesc();
        List<SolicitudDTO> dtos = entrevistas.stream()
                .map(e -> toDTO(e, null))
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @PostMapping
    public ResponseEntity<SolicitudDTO> createSolicitud(@RequestBody CrearSolicitudRequest req) {
        log.info("Creando solicitud para postulante ID: {}", req.getPostulanteId());

        Postulante postulante = postulanteRepository.findById(req.getPostulanteId())
                .orElseThrow(() -> new IllegalArgumentException("Postulante no encontrado"));

        String evaluadorNombre = req.getResponsable() != null && !req.getResponsable().isBlank()
                ? req.getResponsable()
                : "Psic. Valeria Lagos";

        Evaluador evaluador = evaluadorRepository.findByNombreIgnoreCase(evaluadorNombre)
                .orElseGet(() -> {
                    Evaluador ev = new Evaluador();
                    ev.setNombre(evaluadorNombre);
                    return evaluadorRepository.save(ev);
                });

        Entrevista entrevista = new Entrevista();
        entrevista.setPostulante(postulante);
        entrevista.setEvaluador(evaluador);
        entrevista.setFecha(LocalDateTime.now());
        entrevista.setEstado("Por agendar");
        entrevista.setComentarios(req.getObservaciones());

        Entrevista guardada = entrevistaRepository.save(entrevista);
        log.info("Solicitud guardada con ID {} en Oracle DB", guardada.getId());

        return ResponseEntity.ok(toDTO(guardada, null));
    }

    @PostMapping("/{id}/agendar")
    public ResponseEntity<SolicitudDTO> agendarCitaEvaluacion(
            @PathVariable String id,
            @RequestBody AgendarCitaRequest req,
            @RequestHeader(value = "X-Resend-Api-Key", required = false) String resendApiKeyHeader) {

        Long numericId = parseId(id);
        if (req.getFechaHoraCita() == null || req.getFechaHoraCita().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La fecha y hora de la cita es obligatoria");
        }
        log.info("Agendando cita en Google Calendar y notificando vía Resend para solicitud ID: {}", numericId);

        Entrevista entrevista = entrevistaRepository.findById(numericId)
                .orElseThrow(() -> new IllegalArgumentException("Solicitud no encontrada con ID: " + id));

        entrevista.setFechaHoraCita(req.getFechaHoraCita());
        entrevista.setDuracionMinutos(req.getDuracionMinutos() != null ? req.getDuracionMinutos() : 45);
        entrevista.setModalidadCita(
                req.getModalidadCita() != null && !req.getModalidadCita().isBlank()
                        ? req.getModalidadCita()
                        : "Online (Google Meet)"
        );
        entrevista.setEnlaceMeetUbicacion(req.getEnlaceMeetUbicacion());
        entrevista.setEstado("Agendado");

        if (req.getFechaHoraCita() != null && req.getFechaHoraCita().length() >= 10) {
            entrevista.setFechaEvaluacion(req.getFechaHoraCita().substring(0, 10));
        }

        if (req.getNotasCandidato() != null && !req.getNotasCandidato().isBlank()) {
            entrevista.setComentarios(req.getNotasCandidato());
        }

        ResendEmailService.ResultadoEnvioCita resultadoEnvio = resendEmailService.agendarYNotificarPorResend(
                entrevista,
                req.getNotasCandidato(),
                req.getEmailDestinatario(),
                resendApiKeyHeader
        );

        entrevista.setGoogleCalendarUrl(resultadoEnvio.googleCalendarUrl());
        if (entrevista.getGoogleEventId() == null || entrevista.getGoogleEventId().isBlank()) {
            entrevista.setGoogleEventId("GCAL-AQUACHILE-" + numericId);
        }
        entrevista.setCorreoNotificado(resultadoEnvio.correoEnviado());

        Entrevista actualizada = entrevistaRepository.save(entrevista);
        return ResponseEntity.ok(toDTO(actualizada, resultadoEnvio.mensaje()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SolicitudDTO> updateEvaluacion(
            @PathVariable String id,
            @RequestBody ActualizarEvaluacionRequest req,
            @RequestHeader(value = "X-Resend-Api-Key", required = false) String resendApiKeyHeader) {

        Long numericId = parseId(id);
        log.info("Actualizando evaluación de solicitud ID: {}", numericId);

        Entrevista entrevista = entrevistaRepository.findById(numericId)
                .orElseThrow(() -> new IllegalArgumentException("Solicitud no encontrada con ID: " + id));

        if (req.getEstado() != null) {
            entrevista.setEstado(req.getEstado());
        }
        if (req.getFechaEvaluacion() != null) {
            entrevista.setFechaEvaluacion(req.getFechaEvaluacion());
        }
        if (req.getComentarios() != null) {
            entrevista.setComentarios(req.getComentarios());
        }
        if (req.getCriterioCompetencias() != null) {
            entrevista.setCriterioCompetencias(req.getCriterioCompetencias());
        }
        if (req.getCriterioZulliger() != null) {
            entrevista.setCriterioZulliger(req.getCriterioZulliger());
        }
        if (req.getCriterioReferencias() != null) {
            entrevista.setCriterioReferencias(req.getCriterioReferencias());
        }
        if (req.getCriterioFitCultural() != null) {
            entrevista.setCriterioFitCultural(req.getCriterioFitCultural());
        }

        Entrevista actualizada = entrevistaRepository.save(entrevista);

        String mensajeNotificacion = null;
        boolean debeNotificar = !Boolean.FALSE.equals(req.getNotificarCandidato());
        String estadoFinal = actualizada.getEstado();
        if (debeNotificar && ("Aprobado".equalsIgnoreCase(estadoFinal) || "Rechazado".equalsIgnoreCase(estadoFinal))) {
            ResendEmailService.ResultadoEnvioCita resultado =
                    resendEmailService.notificarDictamenFinal(actualizada, resendApiKeyHeader);
            mensajeNotificacion = resultado.mensaje();
            if (resultado.correoEnviado()) {
                actualizada.setCorreoNotificado(true);
                actualizada = entrevistaRepository.save(actualizada);
            }
        }

        return ResponseEntity.ok(toDTO(actualizada, mensajeNotificacion));
    }

    private Long parseId(String idStr) {
        try {
            if (idStr != null && idStr.toUpperCase().startsWith("SOL-")) {
                return Long.parseLong(idStr.substring(4));
            }
            return Long.parseLong(idStr);
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID de solicitud inválido: " + idStr);
        }
    }

    private SolicitudDTO toDTO(Entrevista e, String mensajeNotificacion) {
        Postulante p = e.getPostulante();
        return SolicitudDTO.builder()
                .id("SOL-" + e.getId())
                .postulanteId(p != null ? String.valueOf(p.getId()) : "")
                .nombre(p != null ? p.getNombre() : "")
                .cargo(p != null && p.getCargo() != null ? p.getCargo().getNombre() : "")
                .familia(p != null && p.getCargo() != null && p.getCargo().getFamilia() != null
                        ? p.getCargo().getFamilia().getNombre() : "")
                .fecha(e.getFecha() != null ? e.getFecha().toLocalDate().toString() : "")
                .responsable(e.getEvaluador() != null ? e.getEvaluador().getNombre() : "Psic. Valeria Lagos")
                .estado(e.getEstado() != null ? e.getEstado() : "Por agendar")
                .comentarios(e.getComentarios() != null ? e.getComentarios() : "")
                .fechaEvaluacion(e.getFechaEvaluacion())
                .criterioCompetencias(e.getCriterioCompetencias() != null ? e.getCriterioCompetencias() : false)
                .criterioZulliger(e.getCriterioZulliger() != null ? e.getCriterioZulliger() : false)
                .criterioReferencias(e.getCriterioReferencias() != null ? e.getCriterioReferencias() : false)
                .criterioFitCultural(e.getCriterioFitCultural() != null ? e.getCriterioFitCultural() : false)
                .email(p != null ? p.getEmail() : "")
                .tel(p != null ? p.getTel() : "")
                .cv(p != null ? p.getCv() : "CV.pdf")
                .puntajePromedio(e.getPuntajePromedio() != null ? e.getPuntajePromedio() : 0.0)
                .transcripcionCompleta(e.getTranscripcionCompleta())
                .fechaHoraCita(e.getFechaHoraCita())
                .duracionMinutos(e.getDuracionMinutos())
                .modalidadCita(e.getModalidadCita())
                .enlaceMeetUbicacion(e.getEnlaceMeetUbicacion())
                .googleCalendarUrl(e.getGoogleCalendarUrl())
                .googleEventId(e.getGoogleEventId())
                .correoNotificado(e.getCorreoNotificado() != null ? e.getCorreoNotificado() : false)
                .mensajeNotificacion(mensajeNotificacion)
                .build();
    }
}
