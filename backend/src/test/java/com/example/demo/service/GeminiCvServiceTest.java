package com.example.demo.service;

import com.example.demo.Model.Cargo;
import com.example.demo.Model.Familia;
import com.example.demo.Model.Postulante;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class GeminiCvServiceTest {

    private GeminiCvService service;
    private Postulante postulante;
    private byte[] pdfValido;

    @BeforeEach
    void setUp() {
        service = new GeminiCvService();
        Familia fam = new Familia();
        fam.setNombre("Tecnología/TI");
        Cargo cargo = new Cargo();
        cargo.setNombre("Desarrollador Full Stack");
        cargo.setFamilia(fam);

        postulante = new Postulante();
        postulante.setNombre("Camila Morales");
        postulante.setCv("CV_Camila.pdf");
        postulante.setCargo(cargo);

        pdfValido = PdfDemoGenerator.generarCvDemo(
                "Camila Morales",
                "Desarrollador Full Stack",
                "Tecnología/TI",
                "7 anos de experiencia en Java Spring Boot y React"
        );
    }

    @Test
    void testValidarArchivoCvFormatosYErrores() {
        assertFalse(service.validarArchivoCv("vacio.pdf", null).valido());
        assertFalse(service.validarArchivoCv("corto.pdf", new byte[]{1, 2, 3}).valido());
        assertFalse(service.validarArchivoCv("falso.pdf", new byte[100]).valido());
        assertFalse(service.validarArchivoCv("txt.txt", new byte[100]).valido());

        byte[] docx = new byte[100];
        docx[0] = 0x50; docx[1] = 0x4B; docx[2] = 0x03; docx[3] = 0x04;
        assertTrue(service.validarArchivoCv("cv.docx", docx).valido());

        byte[] doc = new byte[100];
        doc[0] = (byte) 0xD0; doc[1] = (byte) 0xCF; doc[2] = 0x11; doc[3] = (byte) 0xE0;
        assertTrue(service.validarArchivoCv("cv.doc", doc).valido());

        assertTrue(service.validarArchivoCv("cv.pdf", pdfValido).valido());
    }

    @Test
    void testEvaluarSinApiKey() {
        GeminiCvService.ResultadoAnalisisIa res = service.evaluarCandidato(postulante, pdfValido, "application/pdf", "");
        assertEquals(0, res.puntaje());
        assertTrue(res.resumen().contains("Gemini API Key"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void testEvaluarConHttpClientMockeadoExitoYError() throws Exception {
        HttpClient mockClient = mock(HttpClient.class);
        HttpResponse<String> mockResp = mock(HttpResponse.class);
        when(mockResp.statusCode()).thenReturn(200);
        when(mockResp.body()).thenReturn("{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"{\\\"puntaje\\\": 91, \\\"resumen\\\": \\\"Perfil altamente compatible con Java y React.\\\"}\"}]}}]}");
        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(mockResp);

        ReflectionTestUtils.setField(service, "httpClient", mockClient);

        GeminiCvService.ResultadoAnalisisIa res = service.evaluarCandidato(postulante, pdfValido, "application/pdf", "AIzaTestKey123");
        assertEquals(91, res.puntaje());
        assertTrue(res.resumen().contains("Perfil altamente compatible"));

        // Simular error HTTP 500 de Gemini
        HttpResponse<String> mockErr = mock(HttpResponse.class);
        when(mockErr.statusCode()).thenReturn(500);
        when(mockErr.body()).thenReturn("Internal Server Error");
        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(mockErr);

        GeminiCvService.ResultadoAnalisisIa errRes = service.evaluarCandidato(postulante, pdfValido, "application/pdf", "AIzaTestKey123");
        assertEquals(0, errRes.puntaje());
        assertTrue(errRes.resumen().contains("No se pudo completar el análisis"));
    }
}
