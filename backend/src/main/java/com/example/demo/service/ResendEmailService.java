package com.example.demo.service;

import com.example.demo.Model.Entrevista;
import com.example.demo.Model.Postulante;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class ResendEmailService {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15))
            .build();

    @Value("${resend.api-key:}")
    private String configuredResendApiKey;

    @Value("${resend.from-email:AquaChile RRHH <onboarding@resend.dev>}")
    private String fromEmail;

    private static final DateTimeFormatter GCAL_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");
    private static final DateTimeFormatter LEGIBLE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy 'a las' HH:mm 'hrs'");

    public record ResultadoEnvioCita(boolean correoEnviado, String mensaje, String googleCalendarUrl) {}

    /**
     * Genera la URL oficial de plantilla de Google Calendar para agendar el evento con 1 clic.
     */
    public String generarGoogleCalendarUrl(
            String nombreCandidato,
            String cargo,
            String evaluador,
            String fechaHoraCitaIso,
            int duracionMinutos,
            String modalidad,
            String enlaceUbicacion,
            String notas) {

        LocalDateTime inicio = parsearFechaHora(fechaHoraCitaIso);
        LocalDateTime fin = inicio.plusMinutes(duracionMinutos > 0 ? duracionMinutos : 45);

        String titulo = "Entrevista Psicolaboral AquaChile - " + nombreCandidato + " (" + cargo + ")";
        String fechas = inicio.format(GCAL_FORMAT) + "/" + fin.format(GCAL_FORMAT);
        String ubicacion = (enlaceUbicacion != null && !enlaceUbicacion.isBlank())
                ? enlaceUbicacion
                : modalidad;

        StringBuilder detalles = new StringBuilder();
        detalles.append("Evaluación Psicolaboral AquaChile\n");
        detalles.append("Candidato: ").append(nombreCandidato).append("\n");
        detalles.append("Cargo Postulado: ").append(cargo).append("\n");
        detalles.append("Evaluador RRHH: ").append(evaluador).append("\n");
        detalles.append("Modalidad: ").append(modalidad).append("\n");
        if (enlaceUbicacion != null && !enlaceUbicacion.isBlank()) {
            detalles.append("Enlace / Ubicación: ").append(enlaceUbicacion).append("\n");
        }
        if (notas != null && !notas.isBlank()) {
            detalles.append("\nIndicaciones adicionales:\n").append(notas);
        }

        return String.format(
                "https://calendar.google.com/calendar/render?action=TEMPLATE&text=%s&dates=%s&details=%s&location=%s&ctz=America/Santiago",
                encode(titulo),
                encode(fechas),
                encode(detalles.toString()),
                encode(ubicacion)
        );
    }

    /**
     * Envía el correo transaccional de confirmación de cita mediante la API oficial de Resend (https://api.resend.com/emails).
     */
    public ResultadoEnvioCita agendarYNotificarPorResend(
            Entrevista entrevista,
            String notasCandidato,
            String emailOverride,
            String resendApiKeyHeader) {

        Postulante p = entrevista.getPostulante();
        String nombreCandidato = p != null ? p.getNombre() : "Candidato";
        String cargo = (p != null && p.getCargo() != null) ? p.getCargo().getNombre() : "Cargo AquaChile";
        String evaluador = entrevista.getEvaluador() != null ? entrevista.getEvaluador().getNombre() : "Psic. Valeria Lagos";
        String destinatario = (emailOverride != null && !emailOverride.isBlank())
                ? emailOverride.trim()
                : (p != null && p.getEmail() != null ? p.getEmail().trim() : "");

        int duracion = entrevista.getDuracionMinutos() != null ? entrevista.getDuracionMinutos() : 45;
        String modalidad = entrevista.getModalidadCita() != null ? entrevista.getModalidadCita() : "Online (Google Meet)";
        String enlace = entrevista.getEnlaceMeetUbicacion() != null ? entrevista.getEnlaceMeetUbicacion() : "";

        String gcalUrl = generarGoogleCalendarUrl(
                nombreCandidato,
                cargo,
                evaluador,
                entrevista.getFechaHoraCita(),
                duracion,
                modalidad,
                enlace,
                notasCandidato
        );

        String apiKey = (resendApiKeyHeader != null && !resendApiKeyHeader.isBlank())
                ? resendApiKeyHeader.trim()
                : (configuredResendApiKey != null ? configuredResendApiKey.trim() : "");

        if (apiKey.isEmpty()) {
            return new ResultadoEnvioCita(
                    false,
                    "Cita agendada con Google Calendar. Configura tu RESEND_API_KEY para despachar el correo automático.",
                    gcalUrl
            );
        }

        if (destinatario.isEmpty()) {
            return new ResultadoEnvioCita(
                    false,
                    "Cita agendada en Google Calendar, pero el candidato no posee correo electrónico registrado.",
                    gcalUrl
            );
        }

        try {
            LocalDateTime fechaHora = parsearFechaHora(entrevista.getFechaHoraCita());
            String fechaLegible = fechaHora.format(LEGIBLE_FORMAT);
            String html = construirHtmlCorreoCorporativo(
                    nombreCandidato,
                    cargo,
                    evaluador,
                    fechaLegible,
                    duracion,
                    modalidad,
                    enlace,
                    notasCandidato,
                    gcalUrl
            );

            Map<String, Object> payload = Map.of(
                    "from", fromEmail,
                    "to", List.of(destinatario),
                    "subject", "Citación a Entrevista Psicolaboral AquaChile — " + cargo,
                    "html", html
            );

            String requestBody = objectMapper.writeValueAsString(payload);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.resend.com/emails"))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(20))
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode node = objectMapper.readTree(response.body());
                String resendId = node.path("id").asText("ok");
                log.info("Correo de cita enviado exitosamente vía Resend (ID: {}) a {}", resendId, destinatario);
                return new ResultadoEnvioCita(
                        true,
                        "Correo de citación enviado exitosamente vía Resend a " + destinatario,
                        gcalUrl
                );
            } else {
                log.warn("Resend API respondió HTTP {}: {}", response.statusCode(), response.body());
                return new ResultadoEnvioCita(
                        false,
                        "Cita guardada con Google Calendar. Resend respondió HTTP " + response.statusCode() + " (verifica dominio o correo de prueba en Resend).",
                        gcalUrl
                );
            }
        } catch (Exception e) {
            log.error("Error al enviar correo con Resend: {}", e.getMessage());
            return new ResultadoEnvioCita(
                    false,
                    "Cita guardada en Google Calendar. No se pudo conectar con Resend: " + e.getMessage(),
                    gcalUrl
            );
        }
    }

    private String construirHtmlCorreoCorporativo(
            String nombreCandidato,
            String cargo,
            String evaluador,
            String fechaLegible,
            int duracion,
            String modalidad,
            String enlace,
            String notas,
            String gcalUrl) {

        String bloqueEnlace = (enlace != null && !enlace.isBlank())
                ? "<p style='margin:6px 0;'><strong>Enlace / Ubicación:</strong> <a href='" + enlace + "' style='color:#0d9488;'>" + enlace + "</a></p>"
                : "";

        String bloqueNotas = (notas != null && !notas.isBlank())
                ? "<div style='background:#f8fafc;border-left:4px solid #0d9488;padding:12px;margin-top:14px;font-size:13px;color:#334155;'>" +
                  "<strong>Indicaciones para tu entrevista:</strong><br/>" + notas + "</div>"
                : "";

        return "<div style='font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#1e293b;'>" +
                "<div style='background:#0b1329;color:#ffffff;padding:24px;'>" +
                "<div style='font-size:12px;color:#5eead4;font-weight:bold;text-transform:uppercase;letter-spacing:1px;'>AquaChile • Gestión de Personas</div>" +
                "<h1 style='margin:6px 0 0;font-size:20px;'>Citación a Evaluación Psicolaboral</h1>" +
                "</div>" +
                "<div style='padding:24px;background:#ffffff;line-height:1.6;font-size:14px;'>" +
                "<p>Hola <strong>" + nombreCandidato + "</strong>,</p>" +
                "<p>Te informamos que tu entrevista psicolaboral para el proceso de selección del cargo <strong>" + cargo + "</strong> en <strong>AquaChile</strong> ha sido programada:</p>" +
                "<div style='background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;padding:16px;margin:18px 0;'>" +
                "<p style='margin:6px 0;'><strong>📅 Fecha y Hora:</strong> " + fechaLegible + " (" + duracion + " min)</p>" +
                "<p style='margin:6px 0;'><strong>👩‍⚕️ Evaluador(a) RRHH:</strong> " + evaluador + "</p>" +
                "<p style='margin:6px 0;'><strong>💻 Modalidad:</strong> " + modalidad + "</p>" +
                bloqueEnlace +
                "</div>" +
                bloqueNotas +
                "<div style='text-align:center;margin:26px 0 12px;'>" +
                "<a href='" + gcalUrl + "' target='_blank' style='background:#0d9488;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;display:inline-block;font-size:14px;'>" +
                "📅 Añadir Cita a mi Google Calendar" +
                "</a>" +
                "</div>" +
                "<p style='font-size:12px;color:#64748b;margin-top:24px;border-top:1px solid #f1f5f9;padding-top:12px;'>" +
                "Este correo fue enviado automáticamente por el Sistema de Evaluación Psicolaboral de AquaChile." +
                "</p>" +
                "</div>" +
                "</div>";
    }

    private LocalDateTime parsearFechaHora(String iso) {
        if (iso == null || iso.isBlank()) {
            return LocalDateTime.now().plusDays(1).withHour(10).withMinute(0).withSecond(0).withNano(0);
        }
        try {
            String clean = iso.trim();
            if (clean.length() == 16) {
                clean = clean + ":00";
            }
            return LocalDateTime.parse(clean.substring(0, 19));
        } catch (Exception e) {
            return LocalDateTime.now().plusDays(1).withHour(10).withMinute(0).withSecond(0).withNano(0);
        }
    }

    private String encode(String val) {
        return URLEncoder.encode(val != null ? val : "", StandardCharsets.UTF_8);
    }
}
