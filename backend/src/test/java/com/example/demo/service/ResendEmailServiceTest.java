package com.example.demo.service;

import com.example.demo.Model.Cargo;
import com.example.demo.Model.Entrevista;
import com.example.demo.Model.Postulante;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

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

    @Test
    @DisplayName("agendarYNotificarPorResend y notificarDictamenFinal con HttpClient mockeado (200 y 422)")
    @SuppressWarnings("unchecked")
    void testEnvioRealMockeado() throws Exception {
        HttpClient mockClient = mock(HttpClient.class);
        HttpResponse<String> okResp = mock(HttpResponse.class);
        when(okResp.statusCode()).thenReturn(200);
        when(okResp.body()).thenReturn("{\"id\":\"email_123\"}");
        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(okResp);

        ReflectionTestUtils.setField(service, "httpClient", mockClient);
        ReflectionTestUtils.setField(service, "fromEmail", "AquaChile <onboarding@resend.dev>");

        entrevista.setFechaHoraCita("2026-12-15T10:30");
        entrevista.setDuracionMinutos(45);
        entrevista.setModalidadCita("Online (Google Meet)");
        entrevista.setEnlaceMeetUbicacion("https://meet.google.com/abc-defg-hij");

        ResendEmailService.ResultadoEnvioCita resCita = service.agendarYNotificarPorResend(
                entrevista, "Traer CI <script>alert(1)</script>", null, "re_test_123");
        assertTrue(resCita.correoEnviado());
        assertTrue(resCita.googleCalendarUrl().contains("calendar.google.com"));

        entrevista.setEstado("Aprobado");
        ResendEmailService.ResultadoEnvioCita resAprob = service.notificarDictamenFinal(entrevista, "re_test_123");
        assertTrue(resAprob.correoEnviado());

        ResendEmailService.ResultadoEnvioCita resPost = service.notificarPostulacionRecibida(postulante, "re_test_123");
        assertTrue(resPost.correoEnviado());

        ReflectionTestUtils.setField(service, "analystEmail", "analista@aquachile.cl");
        ResendEmailService.ResultadoEnvioCita resAnalista = service.notificarNuevaPostulacionAnalista(postulante, "re_test_123");
        assertTrue(resAnalista.correoEnviado());

        HttpResponse<String> errResp = mock(HttpResponse.class);
        when(errResp.statusCode()).thenReturn(422);
        when(errResp.body()).thenReturn("{\"message\":\"invalid\"}");
        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(errResp);

        ResendEmailService.ResultadoEnvioCita resErr = service.notificarDictamenFinal(entrevista, "re_test_123");
        assertFalse(resErr.correoEnviado());
        assertTrue(resErr.mensaje().contains("HTTP 422"));
    }
}
