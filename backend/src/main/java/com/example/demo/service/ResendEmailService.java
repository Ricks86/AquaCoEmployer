package com.example.demo.service;

import com.example.demo.Model.Entrevista;
import com.example.demo.Model.Postulante;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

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

    @Value("${resend.analyst-email:analista@aquachile.cl}")
    private String analystEmail;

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

        return enviarCorreoHtml(
                resendApiKeyHeader,
                destinatario,
                "Citación a Entrevista Psicolaboral AquaChile — " + cargo,
                html,
                gcalUrl,
                "Cita agendada con Google Calendar. Configura tu RESEND_API_KEY para despachar el correo automático.",
                "Cita agendada en Google Calendar, pero el candidato no posee correo electrónico registrado.",
                "Correo de citación enviado exitosamente vía Resend a " + destinatario
        );
    }

    /**
     * Envía confirmación automática al candidato cuando registra su postulación en /postular.
     */
    public ResultadoEnvioCita notificarPostulacionRecibida(Postulante postulante, String resendApiKeyHeader) {
        if (postulante == null) {
            return new ResultadoEnvioCita(false, "Postulante nulo.", null);
        }
        String nombre = postulante.getNombre() != null ? postulante.getNombre() : "Candidato/a";
        String cargo = postulante.getCargo() != null ? postulante.getCargo().getNombre() : "Proceso de Selección";
        String destinatario = postulante.getEmail() != null ? postulante.getEmail().trim() : "";

        String cuerpo = "<p>Hola <strong>" + escapeHtml(nombre) + "</strong>,</p>" +
                "<p>Confirmamos que recibimos tu currículum y antecedentes para el cargo <strong>" + escapeHtml(cargo) + "</strong> en <strong>AquaChile</strong>.</p>" +
                "<div style='background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;padding:16px;margin:18px 0;'>" +
                "<p style='margin:4px 0;'><strong>Estado actual:</strong> En revisión curricular</p>" +
                "<p style='margin:4px 0;'><strong>Próximo paso:</strong> Si tu perfil avanza a la siguiente fase, te contactaremos para agendar tu entrevista psicolaboral.</p>" +
                "</div>" +
                "<p>¡Mucho éxito en el proceso!<br/><strong>Equipo de Selección AquaChile</strong></p>";

        String html = envolverHtmlCorporativo("Postulación Recibida", cuerpo);
        return enviarCorreoHtml(
                resendApiKeyHeader,
                destinatario,
                "¡Hemos recibido tu postulación a AquaChile! — " + cargo,
                html,
                null,
                "Postulación guardada. Configura RESEND_API_KEY para notificar por correo al candidato.",
                "Postulación guardada sin correo electrónico del candidato.",
                "Confirmación de postulación enviada vía Resend a " + destinatario
        );
    }

    /**
     * Notifica al Analista de Selección cuando ingresa una nueva postulación al portal.
     */
    public ResultadoEnvioCita notificarNuevaPostulacionAnalista(Postulante postulante, String resendApiKeyHeader) {
        if (postulante == null) {
            return new ResultadoEnvioCita(false, "Postulante nulo.", null);
        }
        String destinatario = analystEmail != null ? analystEmail.trim() : "";
        String nombre = postulante.getNombre() != null ? postulante.getNombre() : "Candidato/a";
        String cargo = postulante.getCargo() != null ? postulante.getCargo().getNombre() : "Sin cargo";
        String carpeta = postulante.getCodigoCarpeta() != null ? postulante.getCodigoCarpeta() : "Pendiente";
        String oferta = postulante.getOferta() != null ? postulante.getOferta().getTitulo() : "Postulación espontánea";
        String puntaje = postulante.getPuntajeIa() != null ? postulante.getPuntajeIa() + "/100" : "Sin evaluar";

        String cuerpo = "<p>Estimado/a Analista de Selección,</p>" +
                "<p>Se ha registrado una nueva postulación en el portal <strong>AquaCoEmployer</strong>:</p>" +
                "<div style='background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;padding:16px;margin:18px 0;'>" +
                "<p style='margin:4px 0;'><strong>Carpeta Privada:</strong> " + escapeHtml(carpeta) + "</p>" +
                "<p style='margin:4px 0;'><strong>Postulante:</strong> " + escapeHtml(nombre) + " (" + escapeHtml(postulante.getEmail() != null ? postulante.getEmail() : "sin correo") + ")</p>" +
                "<p style='margin:4px 0;'><strong>Cargo / Oferta:</strong> " + escapeHtml(cargo) + " — " + escapeHtml(oferta) + "</p>" +
                "<p style='margin:4px 0;'><strong>Pre-evaluación IA:</strong> " + escapeHtml(puntaje) + "</p>" +
                "</div>" +
                "<p>Ingresa al sistema interno para revisar su CV y carpeta privada.</p>";

        String html = envolverHtmlCorporativo("Nueva Postulación Recibida — " + carpeta, cuerpo);
        return enviarCorreoHtml(
                resendApiKeyHeader,
                destinatario,
                "[AquaChile] Nueva postulación (" + carpeta + ") — " + nombre,
                html,
                null,
                "Postulación registrada. Configura RESEND_API_KEY para notificar al analista.",
                "Sin correo de analista configurado (resend.analyst-email).",
                "Aviso al analista enviado vía Resend a " + destinatario
        );
    }

    /**
     * Envía el dictamen final al candidato cuando el estado pasa a "Aprobado" o "Rechazado".
     */
    public ResultadoEnvioCita notificarDictamenFinal(Entrevista entrevista, String resendApiKeyHeader) {
        if (entrevista == null) {
            return new ResultadoEnvioCita(false, "Entrevista nula.", null);
        }
        String estado = entrevista.getEstado() != null ? entrevista.getEstado().trim() : "";
        boolean esAprobado = "aprobado".equalsIgnoreCase(estado);
        boolean esRechazado = "rechazado".equalsIgnoreCase(estado);
        if (!esAprobado && !esRechazado) {
            return new ResultadoEnvioCita(false, "El estado '" + estado + "' no requiere correo de dictamen final.", null);
        }

        Postulante p = entrevista.getPostulante();
        String nombre = p != null && p.getNombre() != null ? p.getNombre() : "Candidato/a";
        String cargo = (p != null && p.getCargo() != null) ? p.getCargo().getNombre() : "Cargo AquaChile";
        String destinatario = (p != null && p.getEmail() != null) ? p.getEmail().trim() : "";
        String comentarios = entrevista.getComentarios();

        String badgeBg = esAprobado ? "#ecfdf5" : "#fff1f2";
        String badgeBorder = esAprobado ? "#a7f3d0" : "#fecdd3";
        String badgeColor = esAprobado ? "#059669" : "#e11d48";
        String titulo = esAprobado
                ? "¡Felicitaciones! Has sido calificado como APTO"
                : "Actualización sobre tu proceso de selección";

        String bloqueComentarios = (comentarios != null && !comentarios.isBlank())
                ? "<div style='background:#f8fafc;border-left:4px solid #94a3b8;padding:12px;margin:14px 0;font-size:13px;color:#334155;'>" +
                  "<strong>Observaciones del evaluador:</strong><br/>" + escapeHtml(comentarios).replace("\n", "<br/>") + "</div>"
                : "";

        String cierre = esAprobado
                ? "<p>El equipo de Recursos Humanos se pondrá en contacto contigo en los próximos días hábiles para coordinar exámenes ocupacionales y documentación de ingreso.</p>"
                : "<p>Agradecemos sinceramente tu tiempo y disposición durante el proceso. Mantendremos tus antecedentes en nuestra base de talentos para futuras oportunidades.</p>";

        String cuerpo = "<p>Estimado/a <strong>" + escapeHtml(nombre) + "</strong>,</p>" +
                "<p>Te informamos que ha concluido tu evaluación psicolaboral para el cargo <strong>" + escapeHtml(cargo) + "</strong> en <strong>AquaChile</strong>:</p>" +
                "<div style='background:" + badgeBg + ";border:1px solid " + badgeBorder + ";border-radius:8px;padding:16px;margin:18px 0;'>" +
                "<div style='font-size:11px;font-weight:bold;text-transform:uppercase;color:" + badgeColor + ";'>Dictamen Final</div>" +
                "<div style='font-size:18px;font-weight:bold;color:" + badgeColor + ";margin-top:4px;'>" + escapeHtml(estado) + "</div>" +
                "</div>" +
                bloqueComentarios +
                cierre +
                "<p>Atentamente,<br/><strong>Equipo de Atracción y Selección — AquaChile</strong></p>";

        String html = envolverHtmlCorporativo(titulo, cuerpo);
        return enviarCorreoHtml(
                resendApiKeyHeader,
                destinatario,
                "Resultado de Evaluación Psicolaboral (" + estado + ") — AquaChile",
                html,
                null,
                "Evaluación guardada. Configura RESEND_API_KEY para notificar el dictamen al candidato.",
                "Evaluación guardada, pero el candidato no posee correo electrónico registrado.",
                "Dictamen (" + estado + ") enviado exitosamente vía Resend a " + destinatario
        );
    }

    private ResultadoEnvioCita enviarCorreoHtml(
            String resendApiKeyHeader,
            String destinatario,
            String subject,
            String html,
            String gcalUrl,
            String msgSinKey,
            String msgSinDestinatario,
            String msgExito) {

        String apiKey = (resendApiKeyHeader != null && !resendApiKeyHeader.isBlank())
                ? resendApiKeyHeader.trim()
                : (configuredResendApiKey != null ? configuredResendApiKey.trim() : "");

        if (apiKey.isEmpty()) {
            return new ResultadoEnvioCita(false, msgSinKey, gcalUrl);
        }

        if (destinatario == null || destinatario.isBlank()) {
            return new ResultadoEnvioCita(false, msgSinDestinatario, gcalUrl);
        }

        try {
            Map<String, Object> payload = Map.of(
                    "from", fromEmail,
                    "to", List.of(destinatario.trim()),
                    "subject", subject,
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
                log.info("Correo enviado exitosamente vía Resend (ID: {}) a {}", resendId, destinatario);
                return new ResultadoEnvioCita(true, msgExito, gcalUrl);
            } else {
                log.warn("Resend API respondió HTTP {}: {}", response.statusCode(), response.body());
                return new ResultadoEnvioCita(
                        false,
                        "Operación guardada. Resend respondió HTTP " + response.statusCode() + " (verifica dominio o correo de prueba).",
                        gcalUrl
                );
            }
        } catch (Exception e) {
            log.error("Error al enviar correo con Resend: {}", e.getMessage());
            return new ResultadoEnvioCita(
                    false,
                    "Operación guardada. No se pudo conectar con Resend: " + e.getMessage(),
                    gcalUrl
            );
        }
    }

    private String envolverHtmlCorporativo(String tituloEncabezado, String cuerpoHtml) {
        return "<div style='font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#1e293b;'>" +
                "<div style='background:#0b1329;color:#ffffff;padding:24px;'>" +
                "<div style='font-size:12px;color:#5eead4;font-weight:bold;text-transform:uppercase;letter-spacing:1px;'>AquaChile • Gestión de Personas</div>" +
                "<h1 style='margin:6px 0 0;font-size:20px;'>" + escapeHtml(tituloEncabezado) + "</h1>" +
                "</div>" +
                "<div style='padding:24px;background:#ffffff;line-height:1.6;font-size:14px;'>" +
                cuerpoHtml +
                "<p style='font-size:12px;color:#64748b;margin-top:24px;border-top:1px solid #f1f5f9;padding-top:12px;'>" +
                "Este correo fue enviado automáticamente por el Sistema de Evaluación Psicolaboral de AquaChile." +
                "</p>" +
                "</div>" +
                "</div>";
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

        String safeNombre = escapeHtml(nombreCandidato);
        String safeCargo = escapeHtml(cargo);
        String safeEvaluador = escapeHtml(evaluador);
        String safeFecha = escapeHtml(fechaLegible);
        String safeModalidad = escapeHtml(modalidad);
        String safeGcalUrl = escapeHtml(gcalUrl);

        String bloqueEnlace = "";
        if (enlace != null && !enlace.isBlank()) {
            String trimmedEnlace = enlace.trim();
            String safeEnlace = escapeHtml(trimmedEnlace);
            boolean esUrlHttp = trimmedEnlace.startsWith("https://") || trimmedEnlace.startsWith("http://");
            bloqueEnlace = esUrlHttp
                    ? "<p style='margin:6px 0;'><strong>Enlace / Ubicación:</strong> <a href='" + safeEnlace + "' style='color:#0d9488;'>" + safeEnlace + "</a></p>"
                    : "<p style='margin:6px 0;'><strong>Enlace / Ubicación:</strong> " + safeEnlace + "</p>";
        }

        String bloqueNotas = (notas != null && !notas.isBlank())
                ? "<div style='background:#f8fafc;border-left:4px solid #0d9488;padding:12px;margin-top:14px;font-size:13px;color:#334155;'>" +
                  "<strong>Indicaciones para tu entrevista:</strong><br/>" + escapeHtml(notas).replace("\n", "<br/>") + "</div>"
                : "";

        return "<div style='font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#1e293b;'>" +
                "<div style='background:#0b1329;color:#ffffff;padding:24px;'>" +
                "<div style='font-size:12px;color:#5eead4;font-weight:bold;text-transform:uppercase;letter-spacing:1px;'>AquaChile • Gestión de Personas</div>" +
                "<h1 style='margin:6px 0 0;font-size:20px;'>Citación a Evaluación Psicolaboral</h1>" +
                "</div>" +
                "<div style='padding:24px;background:#ffffff;line-height:1.6;font-size:14px;'>" +
                "<p>Hola <strong>" + safeNombre + "</strong>,</p>" +
                "<p>Te informamos que tu entrevista psicolaboral para el proceso de selección del cargo <strong>" + safeCargo + "</strong> en <strong>AquaChile</strong> ha sido programada:</p>" +
                "<div style='background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;padding:16px;margin:18px 0;'>" +
                "<p style='margin:6px 0;'><strong>📅 Fecha y Hora:</strong> " + safeFecha + " (" + duracion + " min)</p>" +
                "<p style='margin:6px 0;'><strong>👩‍⚕️ Evaluador(a) RRHH:</strong> " + safeEvaluador + "</p>" +
                "<p style='margin:6px 0;'><strong>💻 Modalidad:</strong> " + safeModalidad + "</p>" +
                bloqueEnlace +
                "</div>" +
                bloqueNotas +
                "<div style='text-align:center;margin:26px 0 12px;'>" +
                "<a href='" + safeGcalUrl + "' target='_blank' style='background:#0d9488;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;display:inline-block;font-size:14px;'>" +
                "📅 Añadir Cita a mi Google Calendar" +
                "</a>" +
                "</div>" +
                "<p style='font-size:12px;color:#64748b;margin-top:24px;border-top:1px solid #f1f5f9;padding-top:12px;'>" +
                "Este correo fue enviado automáticamente por el Sistema de Evaluación Psicolaboral de AquaChile." +
                "</p>" +
                "</div>" +
                "</div>";
    }

    private String escapeHtml(String val) {
        return val != null ? HtmlUtils.htmlEscape(val) : "";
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
