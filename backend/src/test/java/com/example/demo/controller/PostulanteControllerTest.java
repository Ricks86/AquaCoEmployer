package com.example.demo.controller;

import com.example.demo.Model.Cargo;
import com.example.demo.Model.Estado;
import com.example.demo.Model.Familia;
import com.example.demo.Model.Postulante;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PostulanteControllerTest {

    @Mock
    private PostulanteRepository postulanteRepository;

    @Mock
    private CargoRepository cargoRepository;

    @Mock
    private FamiliaRepository familiaRepository;

    @Mock
    private OfertaRepository ofertaRepository;

    @Mock
    private EntrevistaRepository entrevistaRepository;

    @Mock
    private GeminiCvService geminiCvService;

    @Mock
    private ResendEmailService resendEmailService;

    @InjectMocks
    private PostulanteController postulanteController;

    private Postulante postulante;
    private Cargo cargo;
    private Familia familia;

    @BeforeEach
    void setUp() {
        familia = new Familia();
        familia.setId(1L);
        familia.setNombre("Operaciones");

        cargo = new Cargo();
        cargo.setId(2L);
        cargo.setNombre("Supervisor de Centro");
        cargo.setFamilia(familia);

        postulante = new Postulante();
        postulante.setId(100L);
        postulante.setNombre("Diego Valenzuela");
        postulante.setEmail("diego@aquachile.cl");
        postulante.setTel("+56987654321");
        postulante.setCargo(cargo);
        postulante.setEstado(Estado.PENDIENTE);
        postulante.setCv("CV_Diego_Valenzuela.pdf");
    }

    @Test
    @DisplayName("GET /api/postulantes: Retorna lista de postulantes ordenados")
    void testGetAllPostulantes() {
        when(postulanteRepository.findAllByOrderByIdDesc()).thenReturn(List.of(postulante));

        ResponseEntity<List<PostulanteDTO>> response = postulanteController.getAllPostulantes();

        assertNotNull(response.getBody());
        assertEquals(1, response.getBody().size());
        assertEquals("Diego Valenzuela", response.getBody().get(0).getNombre());
        assertEquals("Supervisor de Centro", response.getBody().get(0).getCargo());
        assertEquals("Operaciones", response.getBody().get(0).getFamilia());
        verify(postulanteRepository, times(1)).findAllByOrderByIdDesc();
    }

    @Test
    @DisplayName("POST /api/postulantes: Crea y persiste postulante resolviendo familia y cargo")
    void testCreatePostulante() {
        when(familiaRepository.findByNombreIgnoreCase("Operaciones")).thenReturn(Optional.of(familia));
        when(cargoRepository.findByNombreIgnoreCase("Supervisor de Centro")).thenReturn(Optional.of(cargo));
        when(postulanteRepository.save(any(Postulante.class))).thenReturn(postulante);
        when(geminiCvService.evaluarCandidato(any(Postulante.class), any(), any(), any()))
                .thenReturn(new GeminiCvService.ResultadoAnalisisIa(85, "Buen candidato"));
        when(resendEmailService.notificarPostulacionRecibida(any(Postulante.class), any()))
                .thenReturn(new ResendEmailService.ResultadoEnvioCita(true, "Enviado", null));
        when(resendEmailService.notificarNuevaPostulacionAnalista(any(Postulante.class), any()))
                .thenReturn(new ResendEmailService.ResultadoEnvioCita(true, "Aviso analista enviado", null));

        ResponseEntity<?> response = postulanteController.createPostulante(
                "Diego Valenzuela",
                "diego@aquachile.cl",
                "+56987654321",
                "Supervisor de Centro",
                "Operaciones",
                null,
                "Experiencia en centros mar",
                null,
                null,
                null
        );

        assertNotNull(response.getBody());
        assertTrue(response.getBody() instanceof PostulanteDTO);
        assertEquals("Diego Valenzuela", ((PostulanteDTO) response.getBody()).getNombre());
        verify(familiaRepository, times(1)).findByNombreIgnoreCase("Operaciones");
        verify(cargoRepository, times(1)).findByNombreIgnoreCase("Supervisor de Centro");
        verify(postulanteRepository, atLeastOnce()).save(any(Postulante.class));
    }

    @Test
    @DisplayName("POST /api/postulantes/desde-forms: Crea postulante desde Forms")
    void testFormsIntegrationCreatesApplicant() {
        ReflectionTestUtils.setField(postulanteController, "powerAutomateToken", "token-configurado");
        PowerAutomatePostulanteRequest request = new PowerAutomatePostulanteRequest();
        request.setResponseId("forms-response-new");
        request.setNombre("Diego Valenzuela");
        request.setEmail("diego@aquachile.cl");
        request.setTel("+56987654321");
        request.setCargo("Supervisor de Centro");
        request.setFamilia("Operaciones");
        request.setCvSharePointUrl("https://contoso.sharepoint.com/sites/rrhh/cv.pdf");

        when(postulanteRepository.findByFormsResponseId("forms-response-new")).thenReturn(Optional.empty());
        when(familiaRepository.findByNombreIgnoreCase("Operaciones")).thenReturn(Optional.of(familia));
        when(cargoRepository.findByNombreIgnoreCase("Supervisor de Centro")).thenReturn(Optional.of(cargo));
        when(postulanteRepository.save(any(Postulante.class))).thenAnswer(invocation -> {
            Postulante saved = invocation.getArgument(0);
            saved.setId(101L);
            return saved;
        });

        ResponseEntity<?> response = postulanteController.recibirPostulanteDesdeForms(
                request,
                "token-configurado"
        );

        assertEquals(200, response.getStatusCode().value());
        assertInstanceOf(PostulanteDTO.class, response.getBody());
        PostulanteDTO body = (PostulanteDTO) response.getBody();
        assertEquals("Diego Valenzuela", body.getNombre());
        assertEquals("https://contoso.sharepoint.com/sites/rrhh/cv.pdf", body.getSharePointCvUrl());
        verify(postulanteRepository).save(any(Postulante.class));
        verifyNoInteractions(geminiCvService, resendEmailService);
    }

    @Test
    @DisplayName("POST /api/postulantes/desde-forms: Rechaza token inválido")
    void testFormsIntegrationRejectsInvalidToken() {
        ReflectionTestUtils.setField(postulanteController, "powerAutomateToken", "token-configurado");

        ResponseEntity<?> response = postulanteController.recibirPostulanteDesdeForms(
                new PowerAutomatePostulanteRequest(),
                "token-incorrecto"
        );

        assertEquals(401, response.getStatusCode().value());
        verifyNoInteractions(postulanteRepository, cargoRepository, familiaRepository);
    }

    @Test
    @DisplayName("POST /api/postulantes/desde-forms: Reintento actualiza los enlaces sin duplicar")
    void testFormsIntegrationRetryUpdatesExistingApplicant() {
        ReflectionTestUtils.setField(postulanteController, "powerAutomateToken", "token-configurado");
        postulante.setFormsResponseId("forms-response-123");

        PowerAutomatePostulanteRequest request = new PowerAutomatePostulanteRequest();
        request.setResponseId("forms-response-123");
        request.setNombre("Diego Valenzuela");
        request.setCargo("Supervisor de Centro");
        request.setFamilia("Operaciones");
        request.setReclutador("Reclutador de prueba");
        request.setOrigenCandidato("Referido");
        request.setUbicacionCargo("Puerto Montt");
        request.setRequiereReferencias("Sí");
        request.setCeco("00123");
        request.setCandidatoReferido("Sí");
        request.setCarpetaSharePointUrl("https://contoso.sharepoint.com/sites/rrhh/carpeta");
        request.setCvSharePointUrl("https://contoso.sharepoint.com/sites/rrhh/cv.pdf");
        DocumentoSharePointRequest documento = new DocumentoSharePointRequest();
        documento.setNombre("CV.pdf");
        documento.setUrl("https://contoso.sharepoint.com/sites/rrhh/cv.pdf");
        documento.setTipoContenido("application/pdf");
        DocumentoSharePointRequest anexo = new DocumentoSharePointRequest();
        anexo.setNombre("Anexo.pdf");
        anexo.setUrl("https://contoso.sharepoint.com/sites/rrhh/anexo.pdf");
        request.setDocumentosSharePoint(List.of(documento, anexo));

        when(postulanteRepository.findByFormsResponseId("forms-response-123"))
                .thenReturn(Optional.of(postulante));
        when(postulanteRepository.save(postulante)).thenReturn(postulante);

        ResponseEntity<?> response = postulanteController.recibirPostulanteDesdeForms(
                request,
                "token-configurado"
        );

        assertEquals(200, response.getStatusCode().value());
        assertInstanceOf(PostulanteDTO.class, response.getBody());
        assertEquals(2, ((PostulanteDTO) response.getBody()).getDocumentosSharePoint().size());
        assertEquals("https://contoso.sharepoint.com/sites/rrhh/cv.pdf", postulante.getSharePointCvUrl());
        assertEquals("Reclutador de prueba", postulante.getReclutador());
        assertEquals("Puerto Montt", postulante.getUbicacionCargo());
        assertEquals("00123", postulante.getCeco());
        assertEquals(2, postulante.getDocumentosSharePoint().size());
        assertEquals("Anexo.pdf", postulante.getDocumentosSharePoint().get(1).getNombre());
        verify(postulanteRepository).save(postulante);
        verifyNoInteractions(cargoRepository, familiaRepository);
    }

    @Test
    @DisplayName("POST /api/postulantes/desde-forms: Rechaza enlaces ajenos a SharePoint")
    void testFormsIntegrationRejectsExternalDocumentUrls() {
        ReflectionTestUtils.setField(postulanteController, "powerAutomateToken", "token-configurado");
        PowerAutomatePostulanteRequest request = new PowerAutomatePostulanteRequest();
        request.setResponseId("forms-response-456");
        request.setNombre("Diego Valenzuela");
        request.setCargo("Supervisor de Centro");
        request.setFamilia("Operaciones");
        DocumentoSharePointRequest documento = new DocumentoSharePointRequest();
        documento.setNombre("Enlace inválido");
        documento.setUrl("https://otro-dominio.example/documento.pdf");
        request.setDocumentosSharePoint(List.of(documento));

        ResponseEntity<?> response = postulanteController.recibirPostulanteDesdeForms(
                request,
                "token-configurado"
        );

        assertEquals(400, response.getStatusCode().value());
        verifyNoInteractions(postulanteRepository, cargoRepository, familiaRepository);
    }

    @Test
    @DisplayName("POST /api/postulantes/{id}/analizar-ia, /analizar-todos y GET /{id}/cv desde Oracle BLOB")
    void testAnalizarIaYDescargarCvDesdeBd() {
        byte[] pdfBytes = com.example.demo.service.PdfDemoGenerator.generarCvDemo(
                "Diego Valenzuela", "Supervisor", "Operaciones", null);
        postulante.setCvContenido(pdfBytes);

        when(postulanteRepository.findById(100L)).thenReturn(Optional.of(postulante));
        when(postulanteRepository.findById(999L)).thenReturn(Optional.empty());
        when(postulanteRepository.findAllByOrderByIdDesc()).thenReturn(List.of(postulante));
        when(postulanteRepository.save(any(Postulante.class))).thenReturn(postulante);
        when(geminiCvService.evaluarCandidato(any(), any(), any(), any()))
                .thenReturn(new GeminiCvService.ResultadoAnalisisIa(88, "Muy buen ajuste"));

        ResponseEntity<PostulanteDTO> ind = postulanteController.analizarPostulanteConIa(100L, "AIza123");
        assertEquals(200, ind.getStatusCode().value());
        assertEquals(88, ind.getBody().getPuntajeIa());
        assertEquals(404, postulanteController.analizarPostulanteConIa(999L, null).getStatusCode().value());

        ResponseEntity<List<PostulanteDTO>> todos = postulanteController.analizarTodosConIa("AIza123");
        assertEquals(200, todos.getStatusCode().value());
        assertEquals(1, todos.getBody().size());

        var dlOk = postulanteController.downloadCv(100L);
        assertEquals(200, dlOk.getStatusCode().value());
        assertEquals(404, postulanteController.downloadCv(999L).getStatusCode().value());

        postulante.setCvContenido(null);
        var dlPlaceholder = postulanteController.downloadCv(100L);
        assertEquals(200, dlPlaceholder.getStatusCode().value());
    }

    @Test
    @DisplayName("GET /api/postulantes/{id}/carpeta e /informe: Retorna expediente unificado")
    void testCarpetaPrivadaEInforme() {
        com.example.demo.Model.Entrevista ent = new com.example.demo.Model.Entrevista();
        ent.setId(5L);
        ent.setPostulante(postulante);
        ent.setEstado("Finalizado");
        ent.setComentarios("Apto para el cargo");
        ent.setTranscripcionCompleta("Transcripción de entrevista");

        when(postulanteRepository.findById(100L)).thenReturn(Optional.of(postulante));
        when(postulanteRepository.findById(999L)).thenReturn(Optional.empty());
        when(entrevistaRepository.findByPostulanteIdOrderByIdDesc(100L)).thenReturn(List.of(ent));
        when(entrevistaRepository.findFirstByPostulanteIdOrderByIdDesc(100L)).thenReturn(Optional.of(ent));

        var carpeta = postulanteController.getCarpetaPrivada(100L);
        assertEquals(200, carpeta.getStatusCode().value());
        assertEquals("CARP-2026-0100", carpeta.getBody().get("codigoCarpeta"));
        assertEquals(404, postulanteController.getCarpetaPrivada(999L).getStatusCode().value());

        var informe = postulanteController.downloadInformePsicolaboral(100L);
        assertEquals(200, informe.getStatusCode().value());
        assertTrue(new String(informe.getBody()).contains("CARP-2026-0100"));
        assertEquals(404, postulanteController.downloadInformePsicolaboral(999L).getStatusCode().value());
    }
}
