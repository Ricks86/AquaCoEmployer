package com.example.demo.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class PdfDemoGeneratorTest {

    @Test
    @DisplayName("generarCvDemo produce un PDF válido aceptado por GeminiCvService.validarArchivoCv")
    void testGenerarCvDemoValido() {
        byte[] pdfBytes = PdfDemoGenerator.generarCvDemo(
                "Camila Morales Sepúlveda",
                "Desarrollador Full Stack Senior",
                "Tecnología/TI",
                "5 años de experiencia en Java, Spring Boot y React."
        );

        GeminiCvService geminiCvService = new GeminiCvService();
        GeminiCvService.ValidacionCv validacion = geminiCvService.validarArchivoCv("CV_Camila.pdf", pdfBytes);

        assertTrue(validacion.valido(), validacion.motivoError());
        assertEquals("application/pdf", validacion.mimeType());
    }
}
