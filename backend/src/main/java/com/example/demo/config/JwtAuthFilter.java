package com.example.demo.config;

import com.example.demo.service.JwtService;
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
            @Value("${jwt.enforce:false}") boolean enforceJwt) {
        this.jwtService = jwtService;
        this.enforceJwt = enforceJwt;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String path = request.getServletPath();
        if (!path.startsWith("/api/") || HttpMethod.OPTIONS.matches(request.getMethod()) || esRutaPublica(request)) {
            filterChain.doFilter(request, response);
            return;
        }

        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            String subject = jwtService.validarYObtenerSubject(token);
            if (subject == null) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Token JWT inválido o expirado");
                return;
            }
            request.setAttribute("jwtSubject", subject);
            filterChain.doFilter(request, response);
            return;
        }

        if (enforceJwt) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Se requiere autenticación Bearer JWT");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private boolean esRutaPublica(HttpServletRequest request) {
        String path = request.getServletPath();
        if (path.startsWith("/api/auth/")) {
            return true;
        }
        if ("/api/postulantes/desde-forms".equals(path)) {
            return true;
        }
        return "/api/postulantes".equals(path) && HttpMethod.POST.matches(request.getMethod());
    }
}
