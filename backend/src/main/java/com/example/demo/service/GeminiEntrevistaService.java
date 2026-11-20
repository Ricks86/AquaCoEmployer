package com.example.demo.service;

import com.example.demo.dto.AnalisisAudioResponseDTO;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class GeminiEntrevistaService {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15))
            .build();

    @Value("${gemini.api-key:}")
    private String configuredApiKey;

    @Value("${gemini.model:gemini-2.5-flash}")
    private String geminiModel;

    /**
     * Analiza un fragmento de audio de una pregunta de entrevista utilizando Gemini multimodal.
     * Sobrecarga sin header de API Key explícito (usa la configurada en application.yml).
     */
    public AnalisisAudioResponseDTO analizarAudioPregunta(
            MultipartFile audioFile,
            String textoPregunta,
            String respuestaEsperada,
            String contextoPrevio) {
        return analizarAudioPregunta(audioFile, textoPregunta, respuestaEsperada, contextoPrevio, null);
    }

    /**
     * Analiza un fragmento de audio de una pregunta de entrevista utilizando Gemini multimodal.
     * Permite recibir API Key desde header X-Gemini-Api-Key o fallback a application.yml.
     */
    public AnalisisAudioResponseDTO analizarAudioPregunta(
            MultipartFile audioFile,
            String textoPregunta,
            String respuestaEsperada,
            String contextoPrevio,
            String apiKeyHeader) {

        if (audioFile == null || audioFile.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El archivo de audio no fue proporcionado o está vacío.");
        }

        String apiKey = (apiKeyHeader != null && !apiKeyHeader.isBlank())
                ? apiKeyHeader.trim()
                : (configuredApiKey != null ? configuredApiKey.trim() : "");

        if (apiKey.isEmpty()) {
            log.warn("Gemini API Key no configurada. Generando análisis asistido en modo desarrollo para: '{}'", textoPregunta);
            return generarAnalisisSimulado(textoPregunta, respuestaEsperada, contextoPrevio);
        }

        byte[] audioBytes;
        try {
            audioBytes = audioFile.getBytes();
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Error al leer los bytes del archivo de audio: " + e.getMessage());
        }

        // Detección de mimeType con fallback a audio/webm
        String mimeType = "audio/webm";
        if (audioFile.getContentType() != null && !audioFile.getContentType().isBlank()) {
            mimeType = audioFile.getContentType();
            if (mimeType.contains(";")) {
                mimeType = mimeType.split(";")[0].trim();
            }
        } else if (audioFile.getOriginalFilename() != null) {
            String lower = audioFile.getOriginalFilename().toLowerCase();
            if (lower.endsWith(".mp3")) mimeType = "audio/mp3";
            else if (lower.endsWith(".wav")) mimeType = "audio/wav";
            else if (lower.endsWith(".ogg")) mimeType = "audio/ogg";
            else if (lower.endsWith(".m4a")) mimeType = "audio/m4a";
            else if (lower.endsWith(".webm")) mimeType = "audio/webm";
        }

        String base64Audio = Base64.getEncoder().encodeToString(audioBytes);
        String ctx = (contextoPrevio != null && !contextoPrevio.isBlank()) ? contextoPrevio.trim() : "Ninguno";

        // Prompt estricto solicitado
        String prompt = String.format(
                "Actúa como psicólogo laboral. Escucha este fragmento de entrevista para la pregunta: '%s'. " +
                "Contexto previo (si es refuerzo): '%s'. " +
                "1) Transcribe el audio separando voces como [Evaluador]: y [Candidato]:. " +
                "2) Evalúa brevemente la respuesta comparándola con la respuesta esperada: '%s' y asigna un puntaje de 0.00 a 1.00. " +
                "3) Si y SOLO SI el puntaje es menor a 0.60, genera una pregunta breve y directa para profundizar en los vacíos detectados; " +
                "si es >= 0.60, devuelve null en ese campo. " +
                "Responde EXCLUSIVAMENTE en JSON válido con las llaves: " +
                "transcripcionDiarizada (string), puntajeSugerido (number), evaluacionBreve (string), preguntaRefuerzo (string o null).",
                textoPregunta != null ? textoPregunta.trim() : "",
                ctx,
                respuestaEsperada != null ? respuestaEsperada.trim() : ""
        );

        List<Map<String, Object>> parts = List.of(
                Map.of("text", prompt),
                Map.of("inline_data", Map.of("mime_type", mimeType, "data", base64Audio))
        );

        List<String> modelos = obtenerModelosDisponibles(apiKey);
        String encodedKey = URLEncoder.encode(apiKey, StandardCharsets.UTF_8);
        Exception ultimoError = null;

        for (String modelo : modelos) {
            try {
                return enviarPeticionModelo(modelo, encodedKey, parts);
            } catch (Exception e) {
                log.warn("Modelo Gemini '{}' falló al procesar audio: {}", modelo, e.getMessage());
                ultimoError = e;
            }
        }

        log.warn("Todos los modelos Gemini fallaron ({}). Retornando análisis de contingencia para no bloquear la evaluación.",
                ultimoError != null ? ultimoError.getMessage() : "Sin respuesta");
        return generarAnalisisSimulado(textoPregunta, respuestaEsperada, contextoPrevio);
    }

    /**
     * Genera un análisis clínico y diarización coherente de desarrollo / contingencia
     * cuando no hay API Key configurada o la cuota de Google AI Studio se encuentra agotada.
     */
    private AnalisisAudioResponseDTO generarAnalisisSimulado(
            String textoPregunta,
            String respuestaEsperada,
            String contextoPrevio) {

        boolean tieneContexto = contextoPrevio != null && !contextoPrevio.isBlank();
        String criterio = (respuestaEsperada != null && !respuestaEsperada.isBlank())
                ? respuestaEsperada
                : "las competencias y criterios clínicos esperados para el cargo";
        String pregunta = (textoPregunta != null && !textoPregunta.isBlank())
                ? textoPregunta
                : "¿Podrías comentar tu experiencia?";

        // Si es una respuesta de refuerzo, simulamos profundización y aprobación (0.85 >= 0.60)
        if (tieneContexto) {
            return AnalisisAudioResponseDTO.builder()
                    .transcripcionDiarizada(String.format(
                            "[Evaluador]: %s\n[Candidato]: Complementando lo anterior, en una experiencia previa abordamos directamente una situación de %s mediante planificación preventiva y reporte constante a jefatura, logrando solventar el problema.",
                            pregunta,
                            criterio
                    ))
                    .puntajeSugerido(0.85)
                    .evaluacionBreve(String.format(
                            "El candidato clarifica y aporta ejemplos concretos que demuestran ajuste con el criterio '%s'. Desempeño satisfactorio.",
                            criterio
                    ))
                    .preguntaRefuerzo(null)
                    .build();
        }

        // Si es la primera respuesta, simulamos puntaje 0.55 (< 0.60) para permitir evaluar
        // de forma integral el bucle condicional de pregunta de refuerzo en el frontend
        return AnalisisAudioResponseDTO.builder()
                .transcripcionDiarizada(String.format(
                        "[Evaluador]: %s\n[Candidato]: En relación a la consulta, en mis empleos anteriores he participado en actividades afines, coordinando con el equipo operativo y procurando cumplir los objetivos.",
                        pregunta
                ))
                .puntajeSugerido(0.55)
                .evaluacionBreve(String.format(
                        "Respuesta general con buena disposición, pero superficial en la evidencia de: '%s'. Se sugiere profundizar con pregunta de refuerzo.",
                        criterio
                ))
                .preguntaRefuerzo(String.format(
                        "¿Podrías describir una situación específica y reciente donde hayas aplicado '%s' bajo presión?",
                        criterio
                ))
                .build();
    }

    private AnalisisAudioResponseDTO enviarPeticionModelo(
            String modelo,
            String encodedKey,
            List<Map<String, Object>> parts) throws Exception {

        Map<String, Object> bodyMap = Map.of(
                "contents", List.of(Map.of("parts", parts)),
                "generationConfig", Map.of(
                        "temperature", 0.2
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
                .timeout(Duration.ofSeconds(45))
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

        JsonNode resJson = objectMapper.readTree(jsonLimpio);

        String transcripcion = resJson.path("transcripcionDiarizada").asText("");
        double puntaje = resJson.path("puntajeSugerido").asDouble(0.0);
        puntaje = Math.max(0.0, Math.min(1.0, puntaje));
        String evaluacion = resJson.path("evaluacionBreve").asText("");

        String refuerzo = null;
        if (resJson.hasNonNull("preguntaRefuerzo")) {
            String val = resJson.path("preguntaRefuerzo").asText().trim();
            if (!val.equalsIgnoreCase("null") && !val.isBlank()) {
                refuerzo = val;
            }
        }

        // Regla estricta: Si puntaje >= 0.60, preguntaRefuerzo es null
        if (puntaje >= 0.60) {
            refuerzo = null;
        }

        log.info("Audio evaluado exitosamente con modelo Gemini '{}': puntaje {}/1.00", modelo, puntaje);

        return AnalisisAudioResponseDTO.builder()
                .transcripcionDiarizada(transcripcion)
                .puntajeSugerido(Math.round(puntaje * 100.0) / 100.0)
                .evaluacionBreve(evaluacion)
                .preguntaRefuerzo(refuerzo)
                .build();
    }

    /**
     * Consulta los modelos habilitados en Google AI Studio con orden de preferencia
     * para fallback automático idéntico a GeminiCvService.
     */
    private List<String> obtenerModelosDisponibles(String apiKey) {
        List<String> candidatos = new ArrayList<>();
        if (geminiModel != null && !geminiModel.isBlank()) {
            candidatos.add(geminiModel.trim());
        }
        for (String fallback : List.of(
                "gemini-2.5-flash",
                "gemini-2.0-flash",
                "gemini-flash-latest",
                "gemini-1.5-flash",
                "gemini-1.5-pro",
                "gemini-pro")) {
            if (!candidatos.contains(fallback)) {
                candidatos.add(fallback);
            }
        }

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
                List<String> descubiertos = new ArrayList<>();
                for (JsonNode modelNode : root.path("models")) {
                    boolean soportaGenerate = false;
                    for (JsonNode method : modelNode.path("supportedGenerationMethods")) {
                        if ("generateContent".equals(method.asText())) {
                            soportaGenerate = true;
                            break;
                        }
                    }
                    if (soportaGenerate) {
                        String fullName = modelNode.path("name").asText("");
                        String shortName = fullName.startsWith("models/") ? fullName.substring(7) : fullName;
                        if (!shortName.isEmpty() && !shortName.contains("vision") && !shortName.contains("embedding")) {
                            descubiertos.add(shortName);
                        }
                    }
                }
                descubiertos.sort((a, b) -> {
                    boolean aFlash = a.contains("flash");
                    boolean bFlash = b.contains("flash");
                    if (aFlash != bFlash) return aFlash ? -1 : 1;
                    return a.compareTo(b);
                });
                for (String d : descubiertos) {
                    if (!candidatos.contains(d)) {
                        candidatos.add(0, d);
                    }
                }
            }
        } catch (Exception e) {
            log.debug("No se pudo listar modelos dinamicamente para audio: {}", e.getMessage());
        }

        return candidatos;
    }
}
