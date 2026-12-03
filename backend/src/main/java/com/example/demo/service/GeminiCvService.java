package com.example.demo.service;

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
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class GeminiCvService {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15))
            .build();

    @Value("${gemini.api-key:}")
    private String configuredApiKey;

    @Value("${gemini.model:gemini-2.5-flash}")
    private String geminiModel;

    public record ResultadoAnalisisIa(int puntaje, String resumen) {}

    public record ValidacionCv(boolean valido, String mimeType, String motivoError) {}

    /**
     * Verifica estrictamente que el archivo CV exista en disco, no esté vacío y tenga una cabecera
     * binaria auténtica de PDF (%PDF-), DOCX (PK) o DOC (OLE2).
     */
    public ValidacionCv validarArchivoCv(String nombreArchivo, byte[] cvBytes) {
        if (nombreArchivo == null || nombreArchivo.isBlank() || cvBytes == null || cvBytes.length == 0) {
            return new ValidacionCv(false, null,
                    "No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.");
        }

        if (cvBytes.length < 64) {
            return new ValidacionCv(false, null,
                    "No se pudo evaluar: el archivo CV está vacío, incompleto o corrupto.");
        }

        String lowerName = nombreArchivo.toLowerCase();

        if (lowerName.endsWith(".pdf")) {
            String header = new String(cvBytes, 0, Math.min(cvBytes.length, 8), StandardCharsets.ISO_8859_1);
            if (!header.startsWith("%PDF-")) {
                return new ValidacionCv(false, null,
                        "CV corrupto: el archivo tiene extensión .pdf pero su estructura binaria es inválida o está dañada.");
            }
            String tail = new String(
                    cvBytes,
                    Math.max(0, cvBytes.length - 1024),
                    Math.min(cvBytes.length, 1024),
                    StandardCharsets.ISO_8859_1
            );
            if (!tail.contains("%%EOF")) {
                return new ValidacionCv(false, null,
                        "CV corrupto: el documento PDF está truncado o dañado (falta marcador de cierre %%EOF).");
            }
            return new ValidacionCv(true, "application/pdf", null);
        }

        if (lowerName.endsWith(".docx")) {
            if (cvBytes[0] == 0x50 && cvBytes[1] == 0x4B && cvBytes[2] == 0x03 && cvBytes[3] == 0x04) {
                return new ValidacionCv(
                        true,
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                        null
                );
            }
            return new ValidacionCv(false, null,
                    "CV corrupto: el archivo .docx no tiene una estructura válida o está dañado.");
        }

        if (lowerName.endsWith(".doc")) {
            if ((cvBytes[0] & 0xFF) == 0xD0 && (cvBytes[1] & 0xFF) == 0xCF
                    && (cvBytes[2] & 0xFF) == 0x11 && (cvBytes[3] & 0xFF) == 0xE0) {
                return new ValidacionCv(true, "application/msword", null);
            }
            return new ValidacionCv(false, null,
                    "CV corrupto: el archivo .doc no tiene una estructura válida o está dañado.");
        }

        return new ValidacionCv(false, null,
                "Formato de CV no soportado o archivo inválido. Suba un documento PDF válido.");
    }

    /**
     * Extrae texto legible directamente de los operadores de texto del PDF como respaldo adicional.
     */
    private String extraerTextoDeBytesPdf(byte[] cvBytes) {
        if (cvBytes == null || cvBytes.length == 0) return "";
        String raw = new String(cvBytes, StandardCharsets.ISO_8859_1);
        StringBuilder sb = new StringBuilder();
        Matcher m = Pattern.compile("\\(([^()\\\\]*(?:\\\\.[^()\\\\]*)*)\\)\\s*Tj").matcher(raw);
        while (m.find()) {
            String fragmento = m.group(1)
                    .replace("\\(", "(")
                    .replace("\\)", ")")
                    .replace("\\\\", "\\");
            sb.append(fragmento).append("\n");
        }
        return sb.toString().trim();
    }

    /**
     * Construye la lista priorizada de modelos Gemini estándar (rápidos y aptos para texto/PDF),
     * evitando anteponer modelos experimentales/especializados (robotics, tts, image, etc.).
     */
    private List<String> obtenerModelosPrioritarios() {
        List<String> candidatos = new ArrayList<>();
        if (geminiModel != null && !geminiModel.isBlank()) {
            candidatos.add(geminiModel.trim());
        }
        for (String fallback : List.of(
                "gemini-2.5-flash",
                "gemini-2.0-flash",
                "gemini-flash-latest",
                "gemini-1.5-flash",
                "gemini-1.5-pro")) {
            if (!candidatos.contains(fallback)) {
                candidatos.add(fallback);
            }
        }
        return candidatos;
    }

    private List<String> descubrirModelosAlternativos(String apiKey, List<String> existentes) {
        List<String> extra = new ArrayList<>();
        try {
            String encodedKey = URLEncoder.encode(apiKey, StandardCharsets.UTF_8);
            String listUrl = "https://generativelanguage.googleapis.com/v1beta/models?key=" + encodedKey;
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(listUrl))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(resp.body());
                for (JsonNode modelNode : root.path("models")) {
                    boolean soportaGenerate = false;
                    for (JsonNode method : modelNode.path("supportedGenerationMethods")) {
                        if ("generateContent".equals(method.asText())) {
                            soportaGenerate = true;
                            break;
                        }
                    }
                    if (!soportaGenerate) continue;

                    String fullName = modelNode.path("name").asText("");
                    String shortName = fullName.startsWith("models/") ? fullName.substring(7) : fullName;
                    String lower = shortName.toLowerCase();
                    if (!shortName.isEmpty()
                            && lower.startsWith("gemini-")
                            && !lower.contains("vision")
                            && !lower.contains("embedding")
                            && !lower.contains("robotics")
                            && !lower.contains("tts")
                            && !lower.contains("image")
                            && !lower.contains("audio")
                            && !lower.contains("live")
                            && !lower.contains("computer-use")
                            && !lower.contains("deep-research")
                            && !existentes.contains(shortName)) {
                        extra.add(shortName);
                    }
                }
                extra.sort((a, b) -> {
                    boolean aFlash = a.contains("flash");
                    boolean bFlash = b.contains("flash");
                    if (aFlash != bFlash) return aFlash ? -1 : 1;
                    return a.compareTo(b);
                });
            }
        } catch (Exception e) {
            log.debug("No se pudo listar modelos dinámicamente: {}", e.getMessage());
        }
        return extra;
    }

    public ResultadoAnalisisIa evaluarCandidato(Postulante postulante, byte[] cvBytes, String mimeType, String apiKeyHeader) {
        ValidacionCv validacion = validarArchivoCv(postulante.getCv(), cvBytes);
        if (!validacion.valido()) {
            log.warn("CV inválido o inexistente para {}: {}", postulante.getNombre(), validacion.motivoError());
            return new ResultadoAnalisisIa(0, validacion.motivoError());
        }

        String apiKey = (apiKeyHeader != null && !apiKeyHeader.isBlank())
                ? apiKeyHeader.trim()
                : (configuredApiKey != null ? configuredApiKey.trim() : "");

        if (apiKey.isEmpty()) {
            return new ResultadoAnalisisIa(0,
                    "Pendiente de análisis: configura tu Gemini API Key para evaluar el documento CV.");
        }

        String cargoNombre = postulante.getCargo() != null ? postulante.getCargo().getNombre() : "General";
        String familiaNombre = (postulante.getCargo() != null && postulante.getCargo().getFamilia() != null)
                ? postulante.getCargo().getFamilia().getNombre()
                : "General";

        try {
            return consultarGeminiApiConFallbackModelos(
                    postulante, cargoNombre, familiaNombre, cvBytes, validacion.mimeType(), apiKey
            );
        } catch (Exception e) {
            log.error("Error al consultar Gemini API para {}: {}", postulante.getNombre(), e.getMessage());
            return new ResultadoAnalisisIa(0,
                    "No se pudo completar el análisis del CV con Gemini IA: " + e.getMessage());
        }
    }

    private ResultadoAnalisisIa consultarGeminiApiConFallbackModelos(
            Postulante postulante,
            String cargoNombre,
            String familiaNombre,
            byte[] cvBytes,
            String mimeType,
            String apiKey) throws Exception {

        String textoExtraidoPdf = extraerTextoDeBytesPdf(cvBytes);

        String prompt = String.format(
                "Eres un Psicólogo Laboral Senior de Recursos Humanos en AquaChile. " +
                "Analiza EXCLUSIVAMENTE el documento de Currículum Vitae para evaluar al candidato del 1 al 100 según su idoneidad real para el cargo '%s' (Área/Familia: '%s').\n" +
                "%s" +
                "REGLA ESTRICTA DE INTEGRIDAD:\n" +
                "- Si el archivo adjunto está en blanco, ilegible, dañado, contiene texto sin sentido o NO es un currículum vitae real, debes devolver obligatoriamente puntaje 0 y explicar el motivo.\n" +
                "- NO inventes ni supongas experiencia que no esté explícitamente escrita en el currículum.\n\n" +
                "Responde ÚNICAMENTE con un objeto JSON válido con esta estructura exacta (sin bloques markdown):\n" +
                "{\"puntaje\": 80, \"resumen\": \"Fortalezas reales encontradas en el CV y nivel de ajuste al cargo en máximo 260 caracteres.\"}",
                cargoNombre,
                familiaNombre,
                !textoExtraidoPdf.isBlank() ? ("\nCONTENIDO EXTRAÍDO DEL DOCUMENTO CV:\n" + textoExtraidoPdf + "\n\n") : ""
        );

        String base64Doc = Base64.getEncoder().encodeToString(cvBytes);
        List<Map<String, Object>> partsConAdjunto = List.of(
                Map.of("text", prompt),
                Map.of("inline_data", Map.of("mime_type", mimeType, "data", base64Doc))
        );

        List<String> modelos = obtenerModelosPrioritarios();
        String encodedKey = URLEncoder.encode(apiKey, StandardCharsets.UTF_8);
        Exception ultimoError = null;

        for (String modelo : modelos) {
            try {
                return enviarPeticionModelo(modelo, encodedKey, partsConAdjunto);
            } catch (Exception e) {
                ultimoError = e;
                if (!textoExtraidoPdf.isBlank()) {
                    try {
                        List<Map<String, Object>> partsSoloTexto = List.of(Map.of("text", prompt));
                        return enviarPeticionModelo(modelo, encodedKey, partsSoloTexto);
                    } catch (Exception e2) {
                        ultimoError = e2;
                    }
                }
            }
        }

        // Solo si todos los modelos estándar fallaron, consultamos /v1beta/models
        for (String modeloExtra : descubrirModelosAlternativos(apiKey, modelos)) {
            try {
                return enviarPeticionModelo(modeloExtra, encodedKey, partsConAdjunto);
            } catch (Exception e) {
                ultimoError = e;
            }
        }

        throw ultimoError != null ? ultimoError : new IllegalStateException("No se encontró un modelo Gemini disponible para la API Key proporcionada.");
    }

    private ResultadoAnalisisIa enviarPeticionModelo(String modelo, String encodedKey, List<Map<String, Object>> parts) throws Exception {
        Map<String, Object> bodyMap = Map.of(
                "contents", List.of(Map.of("parts", parts)),
                "generationConfig", Map.of(
                        "temperature", 0.1
                )
        );

        String requestBody = objectMapper.writeValueAsString(bodyMap);
        String url = String.format(
                "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s",
                modelo,
                encodedKey
        );

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Content-Type", "application/json")
                .timeout(Duration.ofSeconds(30))
                .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Modelo " + modelo + " respondió con HTTP " + response.statusCode());
        }

        JsonNode root = objectMapper.readTree(response.body());
        String rawText = root.path("candidates")
                .path(0)
                .path("content")
                .path("parts")
                .path(0)
                .path("text")
                .asText("")
                .trim();

        // Limpiar posibles bloques ```json ... ```
        String jsonLimpio = rawText
                .replaceAll("^```json\\s*", "")
                .replaceAll("^```\\s*", "")
                .replaceAll("\\s*```$", "")
                .trim();

        JsonNode resultadoJson = objectMapper.readTree(jsonLimpio);
        int puntaje = Math.clamp(resultadoJson.path("puntaje").asInt(0), 0, 100);
        String resumen = resultadoJson.path("resumen").asText("Sin resumen disponible.");

        log.info("CV evaluado exitosamente con modelo Gemini '{}': puntaje {}/100", modelo, puntaje);
        return new ResultadoAnalisisIa(puntaje, resumen);
    }
}
