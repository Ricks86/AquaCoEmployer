package com.example.demo.controller;

import com.example.demo.Model.Evaluador;
import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.RegistroRequest;
import com.example.demo.dto.UsuarioDTO;
import com.example.demo.repositories.EvaluadorRepository;
import com.example.demo.service.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private EvaluadorRepository evaluadorRepository;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthController authController;

    private Evaluador evaluador;

    @BeforeEach
    void setUp() {
        evaluador = new Evaluador();
        evaluador.setId(1L);
        evaluador.setNombre("Psic. Valeria Lagos");
        evaluador.setEmail("valeria.lagos@aquachile.com");
        evaluador.setCargo("Psicóloga Laboral");
        evaluador.setPassword("aquachile123");
    }

    @Test
    void testRegistroValidacionesYExito() {
        RegistroRequest invalido = new RegistroRequest();
        assertEquals(HttpStatus.BAD_REQUEST, authController.registrar(invalido).getStatusCode());

        RegistroRequest dominioExterno = new RegistroRequest();
        dominioExterno.setNombre("Externo");
        dominioExterno.setEmail("externo@gmail.com");
        dominioExterno.setPassword("clave123");
        assertEquals(HttpStatus.BAD_REQUEST, authController.registrar(dominioExterno).getStatusCode());

        RegistroRequest req = new RegistroRequest();
        req.setNombre("Nueva Psic");
        req.setEmail("nueva@aquachile.com");
        req.setPassword("clave123");

        when(evaluadorRepository.findByEmailIgnoreCase("nueva@aquachile.com")).thenReturn(Optional.of(evaluador));
        assertEquals(HttpStatus.CONFLICT, authController.registrar(req).getStatusCode());

        when(evaluadorRepository.findByEmailIgnoreCase("nueva@aquachile.com")).thenReturn(Optional.empty());
        when(evaluadorRepository.findByNombreIgnoreCase("Nueva Psic")).thenReturn(Optional.empty());
        when(evaluadorRepository.save(any(Evaluador.class))).thenReturn(evaluador);
        when(jwtService.generarToken(any(Evaluador.class))).thenReturn("jwt-token-123");

        ResponseEntity<?> ok = authController.registrar(req);
        assertEquals(HttpStatus.OK, ok.getStatusCode());
        UsuarioDTO dto = (UsuarioDTO) ok.getBody();
        assertNotNull(dto);
        assertEquals("jwt-token-123", dto.getToken());
    }

    @Test
    void testLoginValidacionesYExito() {
        LoginRequest vacio = new LoginRequest();
        assertEquals(HttpStatus.BAD_REQUEST, authController.login(vacio).getStatusCode());

        LoginRequest req = new LoginRequest();
        req.setEmail("valeria.lagos@aquachile.com");
        req.setPassword("wrong");

        when(evaluadorRepository.findByEmailIgnoreCase("valeria.lagos@aquachile.com")).thenReturn(Optional.empty());
        assertEquals(HttpStatus.UNAUTHORIZED, authController.login(req).getStatusCode());

        when(evaluadorRepository.findByEmailIgnoreCase("valeria.lagos@aquachile.com")).thenReturn(Optional.of(evaluador));
        assertEquals(HttpStatus.UNAUTHORIZED, authController.login(req).getStatusCode());

        req.setPassword("aquachile123");
        when(jwtService.generarToken(evaluador)).thenReturn("jwt-ok");
        ResponseEntity<?> ok = authController.login(req);
        assertEquals(HttpStatus.OK, ok.getStatusCode());
        UsuarioDTO dto = (UsuarioDTO) ok.getBody();
        assertNotNull(dto);
        assertEquals("jwt-ok", dto.getToken());
    }
}
