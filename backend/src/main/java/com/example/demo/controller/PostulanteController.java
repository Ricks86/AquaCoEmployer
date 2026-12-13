package com.example.demo.controller;

import com.example.demo.Model.*;
import com.example.demo.dto.DocumentoSharePointDTO;
import com.example.demo.dto.DocumentoSharePointRequest;
import com.example.demo.dto.PostulanteDTO;
import com.example.demo.dto.PowerAutomatePostulanteRequest;
import com.example.demo.repositories.CargoRepository;
import com.example.demo.repositories.EntrevistaRepository;
import com.example.demo.repositories.FamiliaRepository;
import com.example.demo.repositories.OfertaRepository;
import com.example.demo.repositories.PostulanteRepository;
import com.example.demo.service.GeminiCvService;
import com.example.demo.service.ResendEmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.net.URI;
import java.net.URISyntaxException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/postulantes")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class PostulanteController {

    private final PostulanteRepository postulanteRepository;
    private final CargoRepository cargoRepository;
    private final FamiliaRepository familiaRepository;
    private final OfertaRepository ofertaRepository;
    private final EntrevistaRepository entrevistaRepository;
    private final GeminiCvService geminiCvService;
    private final ResendEmailService resendEmailService;

    @Value("${integracion.power-automate.token:}")
    private String powerAutomateToken;

    private static final String UPLOAD_DIR = "uploads";

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<PostulanteDTO>> getAllPostulantes() {
        List<Postulante> postulantes = postulanteRepository.findAllByOrderByIdDesc();
        List<PostulanteDTO> dtos = postulantes.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @PostMapping(value = "/desde-forms", consumes = MediaType.APPLICATION_JSON_VALUE)
    @Transactional
    public ResponseEntity<?> recibirPostulanteDesdeForms(
            @RequestBody PowerAutomatePostulanteRequest request,
            @RequestHeader(value = "X-PowerAutomate-Token", required = false) String token) {

        if (powerAutomateToken == null || powerAutomateToken.isBlank()) {
            return ResponseEntity.status(503).body("Integración Power Automate no configurada en el servidor.");
        }
        if (token == null || !MessageDigest.isEqual(
                powerAutomateToken.getBytes(StandardCharsets.UTF_8),
                token.getBytes(StandardCharsets.UTF_8))) {
            return ResponseEntity.status(401).body("Token de integración inválido.");
        }
        if (request == null
                || request.getResponseId() == null || request.getResponseId().isBlank()
                || request.getNombre() == null || request.getNombre().isBlank()
                || request.getCargo() == null || request.getCargo().isBlank()
                || request.getFamilia() == null || request.getFamilia().isBlank()) {
            return ResponseEntity.badRequest().body("Faltan responseId, nombre, cargo o familia.");
        }
        if (!sonEnlacesSharePointValidos(request)) {
            return ResponseEntity.badRequest().body("Los documentos deben tener nombre y enlaces HTTPS válidos de SharePoint.");
        }

        Postulante existente = postulanteRepository.findByFormsResponseId(request.getResponseId()).orElse(null);
        if (existente != null) {
            aplicarDatosForms(existente, request);
            return ResponseEntity.ok(toDTO(postulanteRepository.save(existente)));
        }

        Familia familia = familiaRepository.findByNombreIgnoreCase(request.getFamilia())
                .orElseGet(() -> {
                    Familia nueva = new Familia();
                    nueva.setNombre(request.getFamilia());
                    return familiaRepository.save(nueva);
                });
        Cargo cargo = cargoRepository.findByNombreIgnoreCase(request.getCargo())
                .orElseGet(() -> {
                    Cargo nuevo = new Cargo();
                    nuevo.setNombre(request.getCargo());
                    nuevo.setFamilia(familia);
                    return cargoRepository.save(nuevo);
                });

        Postulante postulante = new Postulante();
        postulante.setNombre(request.getNombre().trim());
        postulante.setEmail(request.getEmail());
        postulante.setTel(request.getTel());
        postulante.setCargo(cargo);
        postulante.setFecha(LocalDate.now().toString());
        postulante.setCv("CV en SharePoint");
        postulante.setObservaciones(request.getObservaciones());
        postulante.setEstado(Estado.PENDIENTE);
        aplicarDatosForms(postulante, request);
        postulante.setResumenIa("CV recibido en SharePoint. El análisis IA requiere acceso al archivo.");

        return ResponseEntity.ok(toDTO(postulanteRepository.save(postulante)));
    }

    private void aplicarDatosForms(Postulante postulante, PowerAutomatePostulanteRequest request) {
        if (request.getNombre() != null && !request.getNombre().isBlank()) {
            postulante.setNombre(request.getNombre().trim());
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            postulante.setEmail(request.getEmail().trim());
        }
        if (request.getTel() != null && !request.getTel().isBlank()) {
            postulante.setTel(request.getTel().trim());
        }
        if (request.getObservaciones() != null && !request.getObservaciones().isBlank()) {
            postulante.setObservaciones(request.getObservaciones());
        }
        postulante.setFormsResponseId(request.getResponseId());
        postulante.setReclutador(request.getReclutador());
        postulante.setOrigenCandidato(request.getOrigenCandidato());
        postulante.setUbicacionCargo(request.getUbicacionCargo());
        postulante.setRequiereReferencias(request.getRequiereReferencias());
        postulante.setCeco(request.getCeco());
        postulante.setCandidatoReferido(request.getCandidatoReferido());
        postulante.setSharePointFolderUrl(request.getCarpetaSharePointUrl());
        postulante.setSharePointCvUrl(request.getCvSharePointUrl());
        postulante.setSharePointPautaUrl(request.getPautaEntrevistaSharePointUrl());
        postulante.setSharePointInformeUrl(request.getInformePsicolaboralSharePointUrl());
        postulante.setSharePointDescriptorUrl(request.getDescriptorCargoSharePointUrl());
        if (request.getDocumentosSharePoint() != null) {
            postulante.setDocumentosSharePoint(normalizarDocumentosSharePoint(request.getDocumentosSharePoint()));
        }
    }

    private boolean sonEnlacesSharePointValidos(PowerAutomatePostulanteRequest request) {
        List<String> enlaces = List.of(
                request.getCarpetaSharePointUrl() == null ? "" : request.getCarpetaSharePointUrl(),
                request.getCvSharePointUrl() == null ? "" : request.getCvSharePointUrl(),
                request.getPautaEntrevistaSharePointUrl() == null ? "" : request.getPautaEntrevistaSharePointUrl(),
                request.getInformePsicolaboralSharePointUrl() == null ? "" : request.getInformePsicolaboralSharePointUrl(),
                request.getDescriptorCargoSharePointUrl() == null ? "" : request.getDescriptorCargoSharePointUrl()
        );
        if (enlaces.stream().anyMatch(enlace ->
                !enlace.isBlank() && (enlace.length() > 2000 || !esEnlaceSharePoint(enlace)))) {
            return false;
        }

        List<DocumentoSharePointRequest> documentos = request.getDocumentosSharePoint();
        return documentos == null || documentos.stream().allMatch(documento ->
                documento != null
                        && documento.getNombre() != null
                        && !documento.getNombre().isBlank()
                        && documento.getNombre().length() <= 255
                        && documento.getUrl() != null
                        && documento.getUrl().length() <= 2000
                        && esEnlaceSharePoint(documento.getUrl())
                        && (documento.getTipoContenido() == null || documento.getTipoContenido().length() <= 255));
    }

    private boolean esEnlaceSharePoint(String value) {
        try {
            URI uri = new URI(value.trim());
            String host = uri.getHost();
            return "https".equalsIgnoreCase(uri.getScheme())
                    && host != null
                    && (host.toLowerCase().endsWith(".sharepoint.com")
                    || host.toLowerCase().endsWith(".sharepoint.us")
                    || host.toLowerCase().endsWith(".sharepoint.cn"));
        } catch (URISyntaxException e) {
            return false;
        }
    }

    private List<DocumentoSharePoint> normalizarDocumentosSharePoint(List<DocumentoSharePointRequest> documentos) {
        Map<String, DocumentoSharePoint> unicosPorUrl = new LinkedHashMap<>();
        for (DocumentoSharePointRequest request : documentos) {
            String url = request.getUrl().trim();
            DocumentoSharePoint documento = new DocumentoSharePoint();
            documento.setNombre(request.getNombre().trim());
            documento.setUrl(url);
            documento.setTipoContenido(
                    request.getTipoContenido() == null ? null : request.getTipoContenido().trim());
            unicosPorUrl.putIfAbsent(url, documento);
        }
        return new ArrayList<>(unicosPorUrl.values());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PostulanteDTO> createPostulante(
            @RequestParam("nombre") String nombre,
            @RequestParam(value = "email", required = false) String email,
            @RequestParam(value = "tel", required = false) String tel,
            @RequestParam("cargo") String cargoNombre,
            @RequestParam("familia") String familiaNombre,
            @RequestParam(value = "ofertaId", required = false) Long ofertaId,
            @RequestParam(value = "observaciones", required = false) String observaciones,
            @RequestParam(value = "cv", required = false) MultipartFile cvFile,
            @RequestHeader(value = "X-Gemini-Api-Key", required = false) String apiKeyHeader,
            @RequestHeader(value = "X-Resend-Api-Key", required = false) String resendApiKeyHeader) {

        log.info("Registrando nuevo postulante en BD: {}", nombre);

        // 1. Resolver Familia y Cargo
        Familia familia = familiaRepository.findByNombreIgnoreCase(familiaNombre)
                .orElseGet(() -> {
                    Familia f = new Familia();
                    f.setNombre(familiaNombre);
                    return familiaRepository.save(f);
                });

        Cargo cargo = cargoRepository.findByNombreIgnoreCase(cargoNombre)
                .orElseGet(() -> {
                    Cargo c = new Cargo();
                    c.setNombre(cargoNombre);
                    c.setFamilia(familia);
                    return cargoRepository.save(c);
                });

        // 2. Manejo de archivo CV
        String cvFileName = "CV_" + nombre.replaceAll("\\s+", "_") + ".pdf";
        byte[] cvBytes = null;
        String mimeType = null;

        if (cvFile != null && !cvFile.isEmpty()) {
            try {
                cvBytes = cvFile.getBytes();
                mimeType = cvFile.getContentType();
                Path uploadPath = Paths.get(UPLOAD_DIR);
                if (!Files.exists(uploadPath)) {
                    Files.createDirectories(uploadPath);
                }
                cvFileName = System.currentTimeMillis() + "_" + cvFile.getOriginalFilename();
                Path filePath = uploadPath.resolve(cvFileName);
                Files.write(filePath, cvBytes);
            } catch (IOException e) {
                log.error("Error guardando archivo CV en disco: {}", e.getMessage());
            }
        }

        // 3. Crear entidad y evaluar CV con Gemini IA
        Postulante p = new Postulante();
        p.setNombre(nombre);
        p.setEmail(email);
        p.setTel(tel);
        p.setCargo(cargo);
        if (ofertaId != null && ofertaRepository != null) {
            ofertaRepository.findById(ofertaId).ifPresent(p::setOferta);
        }
        p.setFecha(LocalDate.now().toString());
        p.setCv(cvFileName);
        if (cvBytes != null && cvBytes.length > 0) {
            p.setCvContenido(cvBytes);
        }
        p.setObservaciones(observaciones);
        p.setEstado(Estado.PENDIENTE);

        GeminiCvService.ResultadoAnalisisIa analisis = geminiCvService.evaluarCandidato(p, cvBytes, mimeType, apiKeyHeader);
        p.setPuntajeIa(analisis.puntaje());
        p.setResumenIa(analisis.resumen());

        Postulante guardado = postulanteRepository.save(p);
        if (guardado.getCodigoCarpeta() == null || guardado.getCodigoCarpeta().isBlank()) {
            guardado.setCodigoCarpeta(String.format("CARP-2026-%04d", guardado.getId() != null ? guardado.getId() : 1L));
            guardado = postulanteRepository.save(guardado);
        }
        log.info("Postulante guardado con ID {} y Puntaje IA {} en Oracle DB", guardado.getId(), guardado.getPuntajeIa());

        List<String> logsEnvio = new ArrayList<>();
        if (guardado.getEmail() != null && !guardado.getEmail().isBlank()) {
            ResendEmailService.ResultadoEnvioCita resultadoCorreo =
                    resendEmailService.notificarPostulacionRecibida(guardado, resendApiKeyHeader);
            logsEnvio.add("Candidato: " + resultadoCorreo.mensaje());
            if (!resultadoCorreo.correoEnviado()) {
                log.info("Confirmación por correo no enviada al postular: {}", resultadoCorreo.mensaje());
            }
        } else {
            logsEnvio.add("Candidato: sin correo electrónico registrado.");
        }

        ResendEmailService.ResultadoEnvioCita resultadoAnalista =
                resendEmailService.notificarNuevaPostulacionAnalista(guardado, resendApiKeyHeader);
        logsEnvio.add("Analista: " + resultadoAnalista.mensaje());
        guardado.setLogNotificaciones(String.join(" | ", logsEnvio));
        guardado = postulanteRepository.save(guardado);

        return ResponseEntity.ok(toDTO(guardado));
    }

    @PostMapping("/{id}/analizar-ia")
    @Transactional
    public ResponseEntity<PostulanteDTO> analizarPostulanteConIa(
            @PathVariable Long id,
            @RequestHeader(value = "X-Gemini-Api-Key", required = false) String apiKeyHeader) {

        Postulante p = postulanteRepository.findById(id).orElse(null);
        if (p == null) {
            return ResponseEntity.notFound().build();
        }

        byte[] cvBytes = leerBytesCvSiExiste(p);
        String mimeType = (p.getCv() != null && p.getCv().toLowerCase().endsWith(".pdf")) ? "application/pdf" : "text/plain";

        GeminiCvService.ResultadoAnalisisIa analisis = geminiCvService.evaluarCandidato(p, cvBytes, mimeType, apiKeyHeader);
        p.setPuntajeIa(analisis.puntaje());
        p.setResumenIa(analisis.resumen());

        Postulante actualizado = postulanteRepository.save(p);
        return ResponseEntity.ok(toDTO(actualizado));
    }

    @PostMapping("/analizar-todos")
    @Transactional
    public ResponseEntity<List<PostulanteDTO>> analizarTodosConIa(
            @RequestHeader(value = "X-Gemini-Api-Key", required = false) String apiKeyHeader) {

        List<Postulante> postulantes = postulanteRepository.findAllByOrderByIdDesc();
        for (Postulante p : postulantes) {
            byte[] cvBytes = leerBytesCvSiExiste(p);
            String mimeType = (p.getCv() != null && p.getCv().toLowerCase().endsWith(".pdf")) ? "application/pdf" : "text/plain";
            GeminiCvService.ResultadoAnalisisIa analisis = geminiCvService.evaluarCandidato(p, cvBytes, mimeType, apiKeyHeader);
            p.setPuntajeIa(analisis.puntaje());
            p.setResumenIa(analisis.resumen());
            postulanteRepository.save(p);
        }

        List<PostulanteDTO> dtos = postulantes.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}/cv")
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> downloadCv(@PathVariable Long id) {
        Postulante p = postulanteRepository.findById(id).orElse(null);
        if (p == null || p.getCv() == null) {
            return ResponseEntity.notFound().build();
        }

        byte[] bytesEnBd = p.getCvContenido();
        if (bytesEnBd != null && bytesEnBd.length > 0) {
            MediaType contentType = p.getCv().toLowerCase().endsWith(".pdf")
                    ? MediaType.APPLICATION_PDF
                    : MediaType.APPLICATION_OCTET_STREAM;
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + p.getCv() + "\"")
                    .contentType(contentType)
                    .body(new org.springframework.core.io.ByteArrayResource(bytesEnBd));
        }

        File file = new File(UPLOAD_DIR, p.getCv());
        if (!file.exists()) {
            String cargoNombre = p.getCargo() != null ? p.getCargo().getNombre() : "General";
            byte[] placeholder = ("Currículum Vitae de: " + p.getNombre() + "\nCargo: " + cargoNombre).getBytes();
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + p.getCv() + "\"")
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .body(new org.springframework.core.io.ByteArrayResource(placeholder));
        }

        Resource resource = new FileSystemResource(file);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + p.getCv() + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(resource);
    }

    @GetMapping("/{id}/carpeta")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getCarpetaPrivada(@PathVariable Long id) {
        Postulante p = postulanteRepository.findById(id).orElse(null);
        if (p == null) {
            return ResponseEntity.notFound().build();
        }
        String codigoCarpeta = p.getCodigoCarpeta() != null && !p.getCodigoCarpeta().isBlank()
                ? p.getCodigoCarpeta()
                : String.format("CARP-2026-%04d", p.getId() != null ? p.getId() : 0L);

        List<Entrevista> entrevistas = entrevistaRepository != null
                ? entrevistaRepository.findByPostulanteIdOrderByIdDesc(id)
                : List.of();

        List<Map<String, Object>> evaluaciones = entrevistas.stream().map(e -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", String.valueOf(e.getId()));
            item.put("estado", e.getEstado() != null ? e.getEstado() : "Pendiente");
            item.put("evaluador", e.getEvaluador() != null ? e.getEvaluador().getNombre() : "Sin asignar");
            item.put("fechaEvaluacion", e.getFechaEvaluacion() != null ? e.getFechaEvaluacion() : "");
            item.put("criterioCompetencias", Boolean.TRUE.equals(e.getCriterioCompetencias()));
            item.put("criterioZulliger", Boolean.TRUE.equals(e.getCriterioZulliger()));
            item.put("criterioReferencias", Boolean.TRUE.equals(e.getCriterioReferencias()));
            item.put("criterioFitCultural", Boolean.TRUE.equals(e.getCriterioFitCultural()));
            item.put("comentarios", e.getComentarios() != null ? e.getComentarios() : "");
            item.put("puntajePromedio", e.getPuntajePromedio());
            item.put("transcripcionCompleta", e.getTranscripcionCompleta() != null ? e.getTranscripcionCompleta() : "");
            item.put("tieneTranscripcion", e.getTranscripcionCompleta() != null && !e.getTranscripcionCompleta().isBlank());
            return item;
        }).collect(Collectors.toList());

        Map<String, Object> carpeta = new LinkedHashMap<>();
        carpeta.put("codigoCarpeta", codigoCarpeta);
        carpeta.put("postulanteId", String.valueOf(p.getId()));
        carpeta.put("nombre", p.getNombre());
        carpeta.put("email", p.getEmail() != null ? p.getEmail() : "");
        carpeta.put("cargo", p.getCargo() != null ? p.getCargo().getNombre() : "");
        carpeta.put("familia", p.getCargo() != null && p.getCargo().getFamilia() != null ? p.getCargo().getFamilia().getNombre() : "");
        carpeta.put("ofertaTitulo", p.getOferta() != null ? p.getOferta().getTitulo() : null);
        carpeta.put("cvNombre", p.getCv() != null ? p.getCv() : "CV.pdf");
        carpeta.put("tieneCv", (p.getCvContenido() != null && p.getCvContenido().length > 0) || (p.getCv() != null && !p.getCv().isBlank()));
        carpeta.put("cvUrl", "/api/postulantes/" + id + "/cv");
        carpeta.put("informeUrl", "/api/postulantes/" + id + "/informe");
        carpeta.put("puntajeIa", p.getPuntajeIa());
        carpeta.put("resumenIa", p.getResumenIa());
        carpeta.put("logNotificaciones", p.getLogNotificaciones() != null ? p.getLogNotificaciones() : "Sin registros de notificación");
        carpeta.put("evaluaciones", evaluaciones);
        return ResponseEntity.ok(carpeta);
    }

    @GetMapping("/{id}/informe")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> downloadInformePsicolaboral(@PathVariable Long id) {
        Postulante p = postulanteRepository.findById(id).orElse(null);
        if (p == null) {
            return ResponseEntity.notFound().build();
        }
        String codigoCarpeta = p.getCodigoCarpeta() != null && !p.getCodigoCarpeta().isBlank()
                ? p.getCodigoCarpeta()
                : String.format("CARP-2026-%04d", p.getId() != null ? p.getId() : 0L);

        Entrevista e = entrevistaRepository != null
                ? entrevistaRepository.findFirstByPostulanteIdOrderByIdDesc(id).orElse(null)
                : null;

        String cargo = p.getCargo() != null ? p.getCargo().getNombre() : "General";
        String evaluador = (e != null && e.getEvaluador() != null) ? e.getEvaluador().getNombre() : "Equipo Selección";
        String estado = (e != null && e.getEstado() != null) ? e.getEstado() : "Pendiente";
        String comentarios = (e != null && e.getComentarios() != null && !e.getComentarios().isBlank())
                ? e.getComentarios()
                : "Sin observaciones clínicas registradas.";
        String transcripcion = (e != null && e.getTranscripcionCompleta() != null && !e.getTranscripcionCompleta().isBlank())
                ? e.getTranscripcionCompleta()
                : "Sin transcripción registrada.";

        String html = "<!DOCTYPE html><html lang='es'><head><meta charset='UTF-8'/>"
                + "<title>Informe Psicolaboral - " + codigoCarpeta + "</title>"
                + "<style>body{font-family:Arial,sans-serif;max-width:820px;margin:28px auto;color:#0f172a;line-height:1.5;}"
                + ".hdr{background:#0b1329;color:#fff;padding:18px 24px;border-radius:10px;}"
                + ".card{border:1px solid #cbd5e1;border-radius:10px;padding:16px;margin-top:16px;}"
                + "h2{font-size:15px;margin:0 0 8px;color:#0f766e;}</style></head><body>"
                + "<div class='hdr'><div style='font-size:12px;color:#5eead4;'>CARPETA PRIVADA " + codigoCarpeta + "</div>"
                + "<h1 style='margin:4px 0 0;font-size:20px;'>Informe Psicolaboral AquaChile</h1></div>"
                + "<div class='card'><h2>1. Identificación del Candidato</h2>"
                + "<p><strong>Nombre:</strong> " + p.getNombre() + "<br/>"
                + "<strong>Cargo:</strong> " + cargo + "<br/>"
                + "<strong>Evaluador:</strong> " + evaluador + "<br/>"
                + "<strong>Dictamen actual:</strong> " + estado + "</p></div>"
                + "<div class='card'><h2>2. Análisis Curricular IA</h2>"
                + "<p><strong>Puntaje IA:</strong> " + (p.getPuntajeIa() != null ? p.getPuntajeIa() + "/100" : "Sin evaluar") + "</p>"
                + "<p>" + (p.getResumenIa() != null ? p.getResumenIa() : "Sin resumen IA") + "</p></div>"
                + "<div class='card'><h2>3. Evaluación Psicolaboral</h2>"
                + "<p>" + comentarios.replace("\n", "<br/>") + "</p></div>"
                + "<div class='card'><h2>4. Transcripción de Entrevista</h2>"
                + "<p style='white-space:pre-line;'>" + transcripcion + "</p></div>"
                + "</body></html>";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"Informe_" + codigoCarpeta + ".html\"")
                .contentType(MediaType.TEXT_HTML)
                .body(html.getBytes(StandardCharsets.UTF_8));
    }

    private byte[] leerBytesCvSiExiste(Postulante p) {
        if (p.getCvContenido() != null && p.getCvContenido().length > 0) {
            return p.getCvContenido();
        }
        String cvName = p.getCv();
        if (cvName == null || cvName.isBlank()) {
            return null;
        }
        try {
            File file = new File(UPLOAD_DIR, cvName);
            if (file.exists() && file.isFile()) {
                byte[] bytes = Files.readAllBytes(file.toPath());
                p.setCvContenido(bytes);
                return bytes;
            }
        } catch (IOException e) {
            log.warn("No se pudo leer archivo CV {}: {}", cvName, e.getMessage());
        }
        return null;
    }

    private PostulanteDTO toDTO(Postulante p) {
        return PostulanteDTO.builder()
                .id(String.valueOf(p.getId()))
                .nombre(p.getNombre())
                .email(p.getEmail() != null ? p.getEmail() : "")
                .tel(p.getTel() != null ? p.getTel() : "")
                .cargo(p.getCargo() != null ? p.getCargo().getNombre() : "")
                .familia(p.getCargo() != null && p.getCargo().getFamilia() != null ? p.getCargo().getFamilia().getNombre() : "")
                .fecha(p.getFecha() != null ? p.getFecha() : "")
                .cv(p.getCv() != null ? p.getCv() : "CV.pdf")
                .codigoCarpeta(p.getCodigoCarpeta() != null ? p.getCodigoCarpeta() : String.format("CARP-2026-%04d", p.getId() != null ? p.getId() : 0L))
                .logNotificaciones(p.getLogNotificaciones())
                .ofertaId(p.getOferta() != null ? p.getOferta().getId() : null)
                .ofertaTitulo(p.getOferta() != null ? p.getOferta().getTitulo() : null)
                .observaciones(p.getObservaciones())
                .reclutador(p.getReclutador())
                .origenCandidato(p.getOrigenCandidato())
                .ubicacionCargo(p.getUbicacionCargo())
                .requiereReferencias(p.getRequiereReferencias())
                .ceco(p.getCeco())
                .candidatoReferido(p.getCandidatoReferido())
                .puntajeIa(p.getPuntajeIa())
                .resumenIa(p.getResumenIa())
                .sharePointFolderUrl(p.getSharePointFolderUrl())
                .sharePointCvUrl(p.getSharePointCvUrl())
                .sharePointPautaUrl(p.getSharePointPautaUrl())
                .sharePointInformeUrl(p.getSharePointInformeUrl())
                .sharePointDescriptorUrl(p.getSharePointDescriptorUrl())
                .documentosSharePoint(p.getDocumentosSharePoint() == null
                        ? List.of()
                        : p.getDocumentosSharePoint().stream()
                                .map(documento -> DocumentoSharePointDTO.builder()
                                        .nombre(documento.getNombre())
                                        .url(documento.getUrl())
                                        .tipoContenido(documento.getTipoContenido())
                                        .build())
                                .collect(Collectors.toList()))
                .build();
    }
}
