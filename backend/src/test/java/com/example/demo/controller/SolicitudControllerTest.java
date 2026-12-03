package com.example.demo.controller;

import com.example.demo.Model.Cargo;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SolicitudControllerTest {

    @Mock
    private EntrevistaRepository entrevistaRepository;

    @Mock
    private PostulanteRepository postulanteRepository;

    @Mock
    private EvaluadorRepository evaluadorRepository;

    @Mock
    private ResendEmailService resendEmailService;

    @InjectMocks
    private SolicitudController solicitudController;

    private Postulante postulante;
    private Evaluador evaluador;
    private Entrevista entrevista;

    @BeforeEach
    void setUp() {
        Cargo cargo = new Cargo();
        cargo.setId(1L);
        cargo.setNombre("Operario de Piscicultura");

        postulante = new Postulante();
        postulante.setId(10L);
        postulante.setNombre("Esteban Soto");
        postulante.setCargo(cargo);

        evaluador = new Evaluador();
        evaluador.setId(20L);
        evaluador.setNombre("Psic. Valeria Lagos");

        entrevista = new Entrevista();
        entrevista.setId(50L);
        entrevista.setPostulante(postulante);
        entrevista.setEvaluador(evaluador);
        entrevista.setFecha(LocalDateTime.now());
        entrevista.setEstado("Pendiente");
        entrevista.setComentarios("Entrevista inicial");
        entrevista.setPuntajePromedio(0.0);
    }

    @Test
    @DisplayName("GET /api/solicitudes: Retorna lista de solicitudes mapeadas a DTO")
    void testGetAllSolicitudes() {
        when(entrevistaRepository.findAllByOrderByIdDesc()).thenReturn(List.of(entrevista));

        ResponseEntity<List<SolicitudDTO>> response = solicitudController.getAllSolicitudes();

        assertNotNull(response.getBody());
        assertEquals(1, response.getBody().size());
        assertEquals("SOL-50", response.getBody().get(0).getId());
        assertEquals("Esteban Soto", response.getBody().get(0).getNombre());
        assertEquals("Pendiente", response.getBody().get(0).getEstado());
        verify(entrevistaRepository, times(1)).findAllByOrderByIdDesc();
    }

    @Test
    @DisplayName("POST /api/solicitudes: Crea una nueva solicitud correctamente")
    void testCreateSolicitud() {
        CrearSolicitudRequest req = new CrearSolicitudRequest();
        req.setPostulanteId(10L);
        req.setResponsable("Psic. Valeria Lagos");
        req.setObservaciones("Entrevista solicitada por turno");

        when(postulanteRepository.findById(10L)).thenReturn(Optional.of(postulante));
        when(evaluadorRepository.findByNombreIgnoreCase("Psic. Valeria Lagos")).thenReturn(Optional.of(evaluador));
        when(entrevistaRepository.save(any(Entrevista.class))).thenReturn(entrevista);

        ResponseEntity<SolicitudDTO> response = solicitudController.createSolicitud(req);

        assertNotNull(response.getBody());
        assertEquals("SOL-50", response.getBody().getId());
        assertEquals("Esteban Soto", response.getBody().getNombre());
        verify(postulanteRepository, times(1)).findById(10L);
        verify(entrevistaRepository, times(1)).save(any(Entrevista.class));
    }

    @Test
    @DisplayName("PUT /api/solicitudes/{id}: Actualiza dictamen y criterios psicolaborales")
    void testUpdateEvaluacion() {
        ActualizarEvaluacionRequest req = new ActualizarEvaluacionRequest();
        req.setEstado("Finalizado");
        req.setComentarios("Candidato altamente recomendado para faena remota");
        req.setCriterioCompetencias(true);
        req.setCriterioZulliger(true);
        req.setCriterioReferencias(true);
        req.setCriterioFitCultural(true);

        when(entrevistaRepository.findById(50L)).thenReturn(Optional.of(entrevista));
        when(entrevistaRepository.save(any(Entrevista.class))).thenReturn(entrevista);

        ResponseEntity<SolicitudDTO> response = solicitudController.updateEvaluacion("50", req, null);

        assertNotNull(response.getBody());
        assertEquals("Finalizado", entrevista.getEstado());
        assertEquals("Candidato altamente recomendado para faena remota", entrevista.getComentarios());
        assertTrue(entrevista.getCriterioCompetencias());
        assertTrue(entrevista.getCriterioFitCultural());
        verify(entrevistaRepository, times(1)).findById(50L);
        verify(entrevistaRepository, times(1)).save(entrevista);
    }

    @Test
    @DisplayName("POST /api/solicitudes/{id}/agendar: Agenda cita y valida fecha/ID")
    void testAgendarCitaEvaluacion() {
        AgendarCitaRequest req = new AgendarCitaRequest();
        assertThrows(ResponseStatusException.class,
                () -> solicitudController.agendarCitaEvaluacion("SOL-50", req, null));
        assertThrows(ResponseStatusException.class,
                () -> solicitudController.agendarCitaEvaluacion("NO_NUM", req, null));

        req.setFechaHoraCita("2026-12-20T11:00");
        req.setDuracionMinutos(45);
        req.setModalidadCita("Online (Google Meet)");
        req.setEnlaceMeetUbicacion("https://meet.google.com/abc-defg-hij");
        req.setNotasCandidato("Traer CI.");

        when(entrevistaRepository.findById(50L)).thenReturn(Optional.of(entrevista));
        when(resendEmailService.agendarYNotificarPorResend(any(), any(), any(), any()))
                .thenReturn(new ResendEmailService.ResultadoEnvioCita(true, "Enviado", "https://calendar.google.com/test"));
        when(entrevistaRepository.save(any(Entrevista.class))).thenReturn(entrevista);

        ResponseEntity<SolicitudDTO> res = solicitudController.agendarCitaEvaluacion("SOL-50", req, "re_123");
        assertNotNull(res.getBody());
        assertEquals("Agendado", res.getBody().getEstado());
        assertEquals(Boolean.TRUE, res.getBody().getCorreoNotificado());

        // Dictamen Aprobado dispara notificarDictamenFinal
        ActualizarEvaluacionRequest evalReq = new ActualizarEvaluacionRequest();
        evalReq.setEstado("Aprobado");
        evalReq.setNotificarCandidato(true);
        when(resendEmailService.notificarDictamenFinal(any(), any()))
                .thenReturn(new ResendEmailService.ResultadoEnvioCita(true, "Dictamen enviado", null));
        ResponseEntity<SolicitudDTO> evalRes = solicitudController.updateEvaluacion("50", evalReq, "re_123");
        assertEquals("Dictamen enviado", evalRes.getBody().getMensajeNotificacion());
    }
}
