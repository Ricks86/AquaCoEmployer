package com.example.demo.config;

import com.example.demo.Model.Evaluador;
import com.example.demo.service.JwtService;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class JwtAuthFilterTest {

    @Test
    void testRutasPublicasYTokenValidoEInvalido() throws Exception {
        JwtService jwtService = new JwtService("test-secret-key-aquachile-32-chars!!", 60000L);
        JwtAuthFilter filter = new JwtAuthFilter(jwtService, true);
        FilterChain chain = mock(FilterChain.class);

        // Ruta pública auth
        MockHttpServletRequest reqAuth = new MockHttpServletRequest("POST", "/api/auth/login");
        reqAuth.setServletPath("/api/auth/login");
        MockHttpServletResponse respAuth = new MockHttpServletResponse();
        filter.doFilter(reqAuth, respAuth, chain);
        verify(chain, times(1)).doFilter(reqAuth, respAuth);

        // Ruta protegida sin token cuando enforce=true -> 401
        MockHttpServletRequest reqNoTok = new MockHttpServletRequest("GET", "/api/solicitudes");
        reqNoTok.setServletPath("/api/solicitudes");
        MockHttpServletResponse respNoTok = new MockHttpServletResponse();
        filter.doFilter(reqNoTok, respNoTok, chain);
        assertEquals(401, respNoTok.getStatus());

        // Ruta protegida con token inválido -> 401
        MockHttpServletRequest reqBad = new MockHttpServletRequest("GET", "/api/solicitudes");
        reqBad.setServletPath("/api/solicitudes");
        reqBad.addHeader("Authorization", "Bearer invalido.token.aqui");
        MockHttpServletResponse respBad = new MockHttpServletResponse();
        filter.doFilter(reqBad, respBad, chain);
        assertEquals(401, respBad.getStatus());

        // Ruta protegida con token válido -> pasa
        Evaluador ev = new Evaluador();
        ev.setId(1L);
        ev.setEmail("valeria@aquachile.com");
        String token = jwtService.generarToken(ev);

        MockHttpServletRequest reqOk = new MockHttpServletRequest("GET", "/api/solicitudes");
        reqOk.setServletPath("/api/solicitudes");
        reqOk.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse respOk = new MockHttpServletResponse();
        filter.doFilter(reqOk, respOk, chain);
        assertEquals(200, respOk.getStatus());
        assertEquals("valeria@aquachile.com", reqOk.getAttribute("jwtSubject"));
    }
}
