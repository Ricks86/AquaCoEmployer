package com.example.demo.controller;

import com.example.demo.Model.Evaluador;
import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.RegistroRequest;
import com.example.demo.dto.UsuarioDTO;
import com.example.demo.repositories.EvaluadorRepository;
import com.example.demo.service.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final EvaluadorRepository evaluadorRepository;
    private final JwtService jwtService;

    @PostMapping("/registro")
    public ResponseEntity<?> registrar(@RequestBody RegistroRequest req) {
        if (req.getNombre() == null || req.getNombre().isBlank()
                || req.getEmail() == null || req.getEmail().isBlank()
                || req.getPassword() == null || req.getPassword().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Todos los campos obligatorios deben ser completados."));
        }

        String emailNormalizado = req.getEmail().trim().toLowerCase();
        if (!esCorreoCorporativoOPermitido(emailNormalizado)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Solo se permiten correos corporativos @aquachile.cl (o cuentas de prueba autorizadas)."));
        }

        Optional<Evaluador> existentePorEmail = evaluadorRepository.findByEmailIgnoreCase(emailNormalizado);
        if (existentePorEmail.isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Ya existe una cuenta registrada con este correo electrónico."));
        }

        String nombreLimpio = req.getNombre().trim();
        String cargoLimpio = (req.getCargo() != null && !req.getCargo().isBlank())
                ? req.getCargo().trim()
                : "Psicólogo Laboral";

        Evaluador evaluador = evaluadorRepository.findByNombreIgnoreCase(nombreLimpio)
                .filter(ev -> ev.getEmail() == null || ev.getEmail().isBlank())
                .orElseGet(Evaluador::new);

        evaluador.setNombre(nombreLimpio);
        evaluador.setEmail(emailNormalizado);
        evaluador.setCargo(cargoLimpio);
        evaluador.setRol(normalizarRol(req.getRol()));
        evaluador.setPassword(req.getPassword());

        Evaluador guardado = evaluadorRepository.save(evaluador);
        log.info("Nuevo evaluador RRHH registrado: {} ({})", guardado.getNombre(), guardado.getEmail());

        return ResponseEntity.ok(toDTO(guardado));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        if (req.getEmail() == null || req.getEmail().isBlank()
                || req.getPassword() == null || req.getPassword().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Ingresa tu correo electrónico y contraseña."));
        }

        String emailNormalizado = req.getEmail().trim().toLowerCase();

        Optional<Evaluador> evaluadorOpt = evaluadorRepository.findByEmailIgnoreCase(emailNormalizado);
        if (evaluadorOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Correo electrónico o contraseña incorrectos."));
        }

        Evaluador evaluador = evaluadorOpt.get();
        if (evaluador.getPassword() == null || !evaluador.getPassword().equals(req.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Correo electrónico o contraseña incorrectos."));
        }

        log.info("Inicio de sesión exitoso para RRHH: {}", evaluador.getEmail());
        return ResponseEntity.ok(toDTO(evaluador));
    }

    private UsuarioDTO toDTO(Evaluador ev) {
        return UsuarioDTO.builder()
                .id(ev.getId())
                .nombre(ev.getNombre())
                .email(ev.getEmail())
                .cargo(ev.getCargo() != null && !ev.getCargo().isBlank() ? ev.getCargo() : "Recursos Humanos")
                .rol(normalizarRol(ev.getRol()))
                .token(jwtService.generarToken(ev))
                .build();
    }

    private boolean esCorreoCorporativoOPermitido(String email) {
        return email.endsWith("@aquachile.cl")
                || email.endsWith("@aquachile.com")
                || email.endsWith("@ejemplo.com");
    }

    private String normalizarRol(String rolRaw) {
        if (rolRaw == null || rolRaw.isBlank()) {
            return "EVALUADOR";
        }
        String r = rolRaw.trim().toUpperCase();
        if ("ANALISTA".equals(r) || "EVALUADOR".equals(r) || "JEFATURA".equals(r)) {
            return r;
        }
        return "EVALUADOR";
    }
}
