package com.example.demo.service;

import com.example.demo.Model.Cargo;
import com.example.demo.Model.Entrevista;
import com.example.demo.Model.Postulante;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ResendEmailServiceTest {

    private ResendEmailService service;
    private Postulante postulante;
    private Entrevista entrevista;

    @BeforeEach
    void setUp() {
        service = new ResendEmailService();

        Cargo cargo = new Cargo();
        cargo.setNombre("Desarrollador Full Stack");

        postulante = new Postulante();
        postulante.setNombre("Camila <Script> Morales");
        postulante.setEmail("camila@ejemplo.com");
        postulante.setCargo(cargo);

        entrevista = new Entrevista();
        entrevista.setPostulante(postulante);
        entrevista.setEstado("Aprobado");
        entrevista.setComentarios("Excelente perfil técnico & cultural.");
    }

    @Test
    @DisplayName("generarGoogleCalendarUrl incluye título, fechas y zona horaria America/Santiago")
    void testGenerarGoogleCalendarUrl() {
        String url = service.generarGoogleCalendarUrl(
                "Camila Morales",
                "Desarrollador Full Stack",
                "Psic. Valeria Lagos",
                "2026-12-10T10:30",
                45,
                "Online (Google Meet)",
                "https://meet.google.com/abc-defg-hij",
                "Conectarse 5 minutos antes."
        );

        assertTrue(url.startsWith("https://calendar.google.com/calendar/render?action=TEMPLATE"));
        assertTrue(url.contains("20261210T103000%2F20261210T111500"));
        assertTrue(url.contains("America/Santiago"));
    }

    @Test
    @DisplayName("notificarPostulacionRecibida sin API key no falla y retorna aviso claro")
    void testNotificarPostulacionSinApiKey() {
        ResendEmailService.ResultadoEnvioCita res = service.notificarPostulacionRecibida(postulante, "");

        assertFalse(res.correoEnviado());
        assertTrue(res.mensaje().contains("RESEND_API_KEY"));
    }

    @Test
    @DisplayName("notificarDictamenFinal ignora estados intermedios y procesa Aprobado/Rechazado")
    void testNotificarDictamenEstados() {
        entrevista.setEstado("En evaluación");
        ResendEmailService.ResultadoEnvioCita resIntermedio = service.notificarDictamenFinal(entrevista, "");
        assertFalse(resIntermedio.correoEnviado());
        assertTrue(resIntermedio.mensaje().contains("no requiere correo"));

        entrevista.setEstado("Aprobado");
        ResendEmailService.ResultadoEnvioCita resAprobado = service.notificarDictamenFinal(entrevista, "");
        assertFalse(resAprobado.correoEnviado());
        assertTrue(resAprobado.mensaje().contains("RESEND_API_KEY"));

        entrevista.setEstado("Rechazado");
        ResendEmailService.ResultadoEnvioCita resRechazado = service.notificarDictamenFinal(entrevista, "");
        assertFalse(resRechazado.correoEnviado());
        assertTrue(resRechazado.mensaje().contains("RESEND_API_KEY"));
    }
}
