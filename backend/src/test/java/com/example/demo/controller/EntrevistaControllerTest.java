package com.example.demo.controller;

import com.example.demo.Model.Cargo;
import com.example.demo.Model.Entrevista;
import com.example.demo.Model.Postulante;
import com.example.demo.Model.RespuestaEntrevista;
import com.example.demo.dto.AnalisisAudioResponseDTO;
import com.example.demo.dto.CrearRespuestaRequest;
import com.example.demo.dto.EntrevistaDetalleDTO;
import com.example.demo.dto.RespuestaEntrevistaDTO;
import com.example.demo.repositories.EntrevistaRepository;
import com.example.demo.repositories.RespuestaEntrevistaRepository;
import com.example.demo.service.GeminiEntrevistaService;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EntrevistaControllerTest {

    @Mock
    private EntrevistaRepository entrevistaRepository;

    @Mock
    private RespuestaEntrevistaRepository respuestaEntrevistaRepository;

    @Mock
    private GeminiEntrevistaService geminiEntrevistaService;

    @InjectMocks
    private EntrevistaController entrevistaController;

    private Entrevista entrevista;
    private Postulante postulante;

    @BeforeEach
    void setUp() {
        Cargo cargo = new Cargo();
        cargo.setId(10L);
        cargo.setNombre("Desarrollador Full Stack");

        postulante = new Postulante();
        postulante.setId(1L);
        postulante.setNombre("Camila Morales");
        postulante.setCargo(cargo);

        entrevista = new Entrevista();
        entrevista.setId(100L);
        entrevista.setPostulante(postulante);
        entrevista.setFecha(LocalDateTime.now());
        entrevista.setEstado("Pendiente");
        entrevista.setRespuestas(new ArrayList<>());
    }

    @Test
    @DisplayName("POST /respuestas: Guarda la respuesta y recalcula el puntaje promedio en la entrevista")
    void testRegistrarRespuesta() {
        when(entrevistaRepository.findById(100L)).thenReturn(Optional.of(entrevista));

        RespuestaEntrevista mockGuardada = RespuestaEntrevista.builder()
                .id(UUID.randomUUID())
                .entrevista(entrevista)
                .textoPregunta("¿Cómo manejas la presión?")
                .transcripcionFragmento("Suelo priorizar tareas y comunicarme con el equipo.")
                .puntaje(0.9)
                .observaciones("Excelente claridad conceptual.")
                .build();

        when(respuestaEntrevistaRepository.save(any(RespuestaEntrevista.class))).thenReturn(mockGuardada);
        when(entrevistaRepository.save(any(Entrevista.class))).thenReturn(entrevista);

        CrearRespuestaRequest request = CrearRespuestaRequest.builder()
                .textoPregunta("¿Cómo manejas la presión?")
                .transcripcionFragmento("Suelo priorizar tareas y comunicarme con el equipo.")
                .puntaje(0.9)
                .observaciones("Excelente claridad conceptual.")
                .build();

        ResponseEntity<RespuestaEntrevistaDTO> response = entrevistaController.registrarRespuesta("100", request);

        assertNotNull(response.getBody());
        assertEquals(0.9, response.getBody().getPuntaje());
        assertEquals("En evaluación", entrevista.getEstado());
        assertEquals(0.9, entrevista.getPuntajePromedio());
        verify(respuestaEntrevistaRepository, times(1)).save(any(RespuestaEntrevista.class));
        verify(entrevistaRepository, times(1)).save(entrevista);
    }

    @Test
    @DisplayName("POST /respuestas con prefijo SOL-100: Funciona de forma transparente")
    void testRegistrarRespuestaConPrefijoSol() {
        when(entrevistaRepository.findById(100L)).thenReturn(Optional.of(entrevista));

        RespuestaEntrevista mockGuardada = RespuestaEntrevista.builder()
                .id(UUID.randomUUID())
                .entrevista(entrevista)
                .textoPregunta("Pregunta X")
                .puntaje(0.85)
                .build();

        when(respuestaEntrevistaRepository.save(any(RespuestaEntrevista.class))).thenReturn(mockGuardada);
        when(entrevistaRepository.save(any(Entrevista.class))).thenReturn(entrevista);

        CrearRespuestaRequest request = CrearRespuestaRequest.builder()
                .textoPregunta("Pregunta X")
                .puntaje(0.85)
                .build();

        ResponseEntity<RespuestaEntrevistaDTO> response = entrevistaController.registrarRespuesta("SOL-100", request);

        assertNotNull(response.getBody());
        assertEquals(0.85, response.getBody().getPuntaje());
    }

    @Test
    @DisplayName("GET /postulante/{id}: Retorna la entrevista activa y sus respuestas")
    void testGetEntrevistaActiva() {
        when(entrevistaRepository.findFirstByPostulanteIdAndEstadoIgnoreCase(1L, "En evaluación"))
                .thenReturn(Optional.of(entrevista));

        ResponseEntity<EntrevistaDetalleDTO> response = entrevistaController.getEntrevistaActiva(1L);

        assertNotNull(response.getBody());
        assertEquals(100L, response.getBody().getId());
        assertEquals("SOL-100", response.getBody().getIdFormateado());
        assertEquals("Camila Morales", response.getBody().getPostulanteNombre());
        assertEquals("Desarrollador Full Stack", response.getBody().getCargo());
    }

    @Test
    @DisplayName("POST /analizar-audio y PUT /{id}/transcripcion")
    void testAnalizarAudioYTranscripcion() {
        MockMultipartFile audio = new MockMultipartFile("audio", "a.webm", "audio/webm", "bytes".getBytes());
        AnalisisAudioResponseDTO mockDto = AnalisisAudioResponseDTO.builder()
                .transcripcionDiarizada("[Candidato]: Hola")
                .puntajeSugerido(0.9)
                .build();
        when(geminiEntrevistaService.analizarAudioPregunta(any(), any(), any(), any(), any())).thenReturn(mockDto);

        ResponseEntity<AnalisisAudioResponseDTO> audioRes = entrevistaController.analizarAudio(
                audio, "Pregunta", "Esperada", null, "AIza123");
        assertEquals(0.9, audioRes.getBody().getPuntajeSugerido());

        when(entrevistaRepository.findById(100L)).thenReturn(Optional.of(entrevista));
        when(entrevistaRepository.save(any(Entrevista.class))).thenReturn(entrevista);

        ResponseEntity<EntrevistaDetalleDTO> trRes = entrevistaController.actualizarTranscripcionCompleta(
                "SOL-100", Map.of("transcripcionCompleta", "Transcripción final"));
        assertEquals("Transcripción final", trRes.getBody().getTranscripcionCompleta());
    }
}
