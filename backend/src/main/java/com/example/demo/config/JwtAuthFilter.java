package com.example.demo.config;

import com.example.demo.service.JwtService;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Filtro HTTP que valida tokens Bearer JWT en peticiones /api/**.
 * Rechaza con 401 cualquier token Bearer inválido/expirado y permite
 * configurar exigencia estricta mediante jwt.enforce=true.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final boolean enforceJwt;

    public JwtAuthFilter(
            JwtService jwtService,
            @Value("${jwt.enforce:true}") boolean enforceJwt) {
        this.jwtService = jwtService;
        this.enforceJwt = enforceJwt;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String path = request.getServletPath();
        if (path.startsWith("/api/")) {
            agregarHeadersCors(request, response);
        }
        if (!path.startsWith("/api/")) {
            filterChain.doFilter(request, response);
            return;
        }
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            response.setStatus(HttpServletResponse.SC_OK);
            return;
        }
        if (esRutaPublica(request)) {
            filterChain.doFilter(request, response);
            return;
        }

        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            JsonNode claims = jwtService.validarYObtenerClaims(token);
            String subject = claims != null ? claims.path("sub").asText("") : "";
            if (claims == null || subject.isBlank()) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Token JWT inválido o expirado");
                return;
            }
            String rol = claims.path("rol").asText("EVALUADOR").toUpperCase();
            if ("JEFATURA".equals(rol) && esEscrituraRestringidaAJefatura(request)) {
                response.sendError(HttpServletResponse.SC_FORBIDDEN,
                        "El rol JEFATURA es de solo lectura y no puede ejecutar acciones de escritura");
                return;
            }
            request.setAttribute("jwtSubject", subject);
            request.setAttribute("jwtRol", rol);
            filterChain.doFilter(request, response);
            return;
        }

        if (enforceJwt) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Se requiere autenticación Bearer JWT");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private void agregarHeadersCors(HttpServletRequest request, HttpServletResponse response) {
        String origin = request.getHeader("Origin");
        response.setHeader("Access-Control-Allow-Origin", (origin != null && !origin.isBlank()) ? origin : "*");
        response.setHeader("Vary", "Origin");
        response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers",
                "Authorization, Content-Type, X-Gemini-Api-Key, X-Resend-Api-Key, X-PowerAutomate-Token");
        response.setHeader("Access-Control-Max-Age", "3600");
    }

    private boolean esEscrituraRestringidaAJefatura(HttpServletRequest request) {
        String method = request.getMethod();
        boolean esMutacion = HttpMethod.POST.matches(method)
                || HttpMethod.PUT.matches(method)
                || HttpMethod.DELETE.matches(method)
                || HttpMethod.PATCH.matches(method);
        if (!esMutacion) {
            return false;
        }
        String path = request.getServletPath();
        return path.startsWith("/api/solicitudes")
                || path.startsWith("/api/entrevistas")
                || (path.startsWith("/api/postulantes/") && path.contains("/analizar"));
    }

    private boolean esRutaPublica(HttpServletRequest request) {
        String path = request.getServletPath();
        if (path.startsWith("/api/auth/")) {
            return true;
        }
        if ("/api/postulantes/desde-forms".equals(path) || "/api/ofertas/publicas".equals(path)) {
            return true;
        }
        return "/api/postulantes".equals(path) && HttpMethod.POST.matches(request.getMethod());
    }
}
