package com.example.demo.service;

import com.example.demo.dto.AnalisisAudioResponseDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class GeminiEntrevistaServiceTest {

    private GeminiEntrevistaService service;

    @BeforeEach
    void setUp() {
        service = new GeminiEntrevistaService();
    }

    @Test
    void testAudioVacioLanzaBadRequest() {
        MockMultipartFile vacio = new MockMultipartFile("audio", "a.webm", "audio/webm", new byte[0]);
        assertThrows(ResponseStatusException.class,
                () -> service.analizarAudioPregunta(vacio, "Pregunta", "Esperada", null));
    }

    @Test
    void testModoSimuladoSinApiKey() {
        MockMultipartFile audio = new MockMultipartFile("audio", "respuesta.webm", "audio/webm", "audio-bytes".getBytes());
        AnalisisAudioResponseDTO dto = service.analizarAudioPregunta(
                audio, "¿Cómo manejas conflictos?", "Escucha activa", null, "");
        assertNotNull(dto);
        assertNotNull(dto.getTranscripcionDiarizada());
        assertTrue(dto.getPuntajeSugerido() >= 0.0 && dto.getPuntajeSugerido() <= 1.0);
    }

    @Test
    @SuppressWarnings("unchecked")
    void testAnalisisConHttpClientMockeado() throws Exception {
        HttpClient mockClient = mock(HttpClient.class);
        HttpResponse<String> mockResp = mock(HttpResponse.class);
        when(mockResp.statusCode()).thenReturn(200);
        when(mockResp.body()).thenReturn("{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"{\\\"transcripcionDiarizada\\\": \\\"[Candidato]: Resuelvo con dialogo.\\\", \\\"puntajeSugerido\\\": 0.85, \\\"evaluacionBreve\\\": \\\"Clara.\\\", \\\"preguntaRefuerzo\\\": null}\"}]}}]}");
        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(mockResp);

        ReflectionTestUtils.setField(service, "httpClient", mockClient);

        MockMultipartFile audio = new MockMultipartFile("audio", "resp.mp3", null, "fake-mp3-bytes".getBytes());
        AnalisisAudioResponseDTO dto = service.analizarAudioPregunta(
                audio, "Liderazgo", "Comunicación", "Contexto", "AIzaTestKey123");

        assertNotNull(dto);
        assertEquals(0.85, dto.getPuntajeSugerido());
        assertTrue(dto.getTranscripcionDiarizada().contains("Resuelvo"));
    }
}
