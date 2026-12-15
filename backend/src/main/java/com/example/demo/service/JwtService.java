package com.example.demo.service;

import com.example.demo.Model.Evaluador;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Map;

/**
 * Servicio ligero para emisión y verificación de tokens JWT (HS256)
 * sin dependencias externas adicionales.
 */
@Service
public class JwtService {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final String secret;
    private final long expirationMs;

    public JwtService(
            @Value("${jwt.secret:aquachile-sac-jwt-secret-key-2026-min-32-chars}") String secret,
            @Value("${jwt.expiration-ms:86400000}") long expirationMs) {
        this.secret = secret;
        this.expirationMs = expirationMs;
    }

    public String generarToken(Evaluador evaluador) {
        try {
            long nowSec = System.currentTimeMillis() / 1000L;
            long expSec = nowSec + Math.max(60L, expirationMs / 1000L);

            String headerJson = objectMapper.writeValueAsString(Map.of(
                    "alg", "HS256",
                    "typ", "JWT"
            ));
            String rolNormalizado = (evaluador.getRol() != null && !evaluador.getRol().isBlank())
                    ? evaluador.getRol().trim().toUpperCase()
                    : "EVALUADOR";
            String payloadJson = objectMapper.writeValueAsString(Map.of(
                    "sub", evaluador.getEmail() != null ? evaluador.getEmail() : String.valueOf(evaluador.getId()),
                    "uid", evaluador.getId() != null ? evaluador.getId() : 0L,
                    "nombre", evaluador.getNombre() != null ? evaluador.getNombre() : "Evaluador",
                    "rol", rolNormalizado,
                    "iat", nowSec,
                    "exp", expSec
            ));

            String headerB64 = base64Url(headerJson.getBytes(StandardCharsets.UTF_8));
            String payloadB64 = base64Url(payloadJson.getBytes(StandardCharsets.UTF_8));
            String signingInput = headerB64 + "." + payloadB64;
            String signatureB64 = firmarHmacSha256(signingInput);

            return signingInput + "." + signatureB64;
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo generar el token JWT", e);
        }
    }

    public String validarYObtenerSubject(String token) {
        JsonNode payload = validarYObtenerClaims(token);
        if (payload == null) {
            return null;
        }
        String sub = payload.path("sub").asText("");
        return sub.isBlank() ? null : sub;
    }

    public JsonNode validarYObtenerClaims(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        try {
            String[] partes = token.trim().split("\\.");
            if (partes.length != 3) {
                return null;
            }
            String signingInput = partes[0] + "." + partes[1];
            String firmaEsperada = firmarHmacSha256(signingInput);
            if (!MessageDigest.isEqual(
                    firmaEsperada.getBytes(StandardCharsets.UTF_8),
                    partes[2].getBytes(StandardCharsets.UTF_8))) {
                return null;
            }

            byte[] payloadBytes = Base64.getUrlDecoder().decode(partes[1]);
            JsonNode payload = objectMapper.readTree(payloadBytes);
            long exp = payload.path("exp").asLong(0L);
            long nowSec = System.currentTimeMillis() / 1000L;
            if (exp <= nowSec) {
                return null;
            }
            return payload;
        } catch (Exception e) {
            return null;
        }
    }

    private String firmarHmacSha256(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        SecretKeySpec keySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        mac.init(keySpec);
        return base64Url(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }

    private String base64Url(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
