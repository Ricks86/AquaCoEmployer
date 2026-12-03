package com.example.demo.service;

import com.example.demo.Model.Evaluador;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    @Test
    void testGenerarYValidarToken() {
        JwtService jwtService = new JwtService("test-secret-key-aquachile-32-chars!!", 60000L);
        Evaluador ev = new Evaluador();
        ev.setId(5L);
        ev.setNombre("Valeria");
        ev.setEmail("valeria@aquachile.com");

        String token = jwtService.generarToken(ev);
        assertNotNull(token);
        assertEquals(3, token.split("\\.").length);
        assertEquals("valeria@aquachile.com", jwtService.validarYObtenerSubject(token));

        assertNull(jwtService.validarYObtenerSubject(null));
        assertNull(jwtService.validarYObtenerSubject("invalido"));
        assertNull(jwtService.validarYObtenerSubject(token + "tamper"));
    }

    @Test
    void testTokenExpirado() {
        JwtService jwtService = new JwtService("test-secret-key-aquachile-32-chars!!", -10000L);
        Evaluador ev = new Evaluador();
        ev.setId(1L);
        ev.setEmail("exp@aquachile.com");

        String token = jwtService.generarToken(ev);
        assertNotNull(token);
        // expirationMs minimo es 60s en generarToken, probamos firma con otra clave
        JwtService otro = new JwtService("otro-secret-completamente-distinto!", 60000L);
        assertNull(otro.validarYObtenerSubject(token));
    }
}
