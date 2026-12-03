package com.example.demo.controller;

import com.example.demo.Model.*;
import com.example.demo.dto.DocumentoSharePointDTO;
import com.example.demo.dto.DocumentoSharePointRequest;
import com.example.demo.dto.PostulanteDTO;
import com.example.demo.dto.PowerAutomatePostulanteRequest;
import com.example.demo.repositories.CargoRepository;
import com.example.demo.repositories.FamiliaRepository;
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
        log.info("Postulante guardado con ID {} y Puntaje IA {} en Oracle DB", guardado.getId(), guardado.getPuntajeIa());

        if (guardado.getEmail() != null && !guardado.getEmail().isBlank()) {
            ResendEmailService.ResultadoEnvioCita resultadoCorreo =
                    resendEmailService.notificarPostulacionRecibida(guardado, resendApiKeyHeader);
            if (!resultadoCorreo.correoEnviado()) {
                log.info("Confirmación por correo no enviada al postular: {}", resultadoCorreo.mensaje());
            }
        }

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
