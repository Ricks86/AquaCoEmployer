package com.example.demo.controller;

import com.example.demo.Model.Cargo;
import com.example.demo.Model.PreguntaBanco;
import com.example.demo.dto.PreguntaBancoDTO;
import com.example.demo.repositories.CargoRepository;
import com.example.demo.repositories.PreguntaBancoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/preguntas")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class PreguntaBancoController {

    private final PreguntaBancoRepository preguntaBancoRepository;
    private final CargoRepository cargoRepository;

    /**
     * GET /api/preguntas
     * Retorna todas las preguntas registradas en el banco.
     */
    @GetMapping
    public ResponseEntity<List<PreguntaBancoDTO>> getAllPreguntas() {
        List<PreguntaBanco> preguntas = preguntaBancoRepository.findAll();
        return ResponseEntity.ok(preguntas.stream().map(this::toDTO).collect(Collectors.toList()));
    }

    /**
     * GET /api/preguntas/cargo/{cargoId}
     * Retorna las preguntas específicas para un cargo más las preguntas transversales/generales.
     */
    @GetMapping("/cargo/{cargoId}")
    public ResponseEntity<List<PreguntaBancoDTO>> getPreguntasPorCargo(@PathVariable Long cargoId) {
        log.info("Obteniendo preguntas para cargo ID: {}", cargoId);
        List<PreguntaBanco> preguntas = preguntaBancoRepository.findByCargoIdOrEsGeneralTrue(cargoId);
        return ResponseEntity.ok(preguntas.stream().map(this::toDTO).collect(Collectors.toList()));
    }

    /**
     * GET /api/preguntas/generales
     * Retorna exclusivamente las preguntas transversales generales.
     */
    @GetMapping("/generales")
    public ResponseEntity<List<PreguntaBancoDTO>> getPreguntasGenerales() {
        List<PreguntaBanco> preguntas = preguntaBancoRepository.findByEsGeneralTrue();
        return ResponseEntity.ok(preguntas.stream().map(this::toDTO).collect(Collectors.toList()));
    }

    private PreguntaBancoDTO toDTO(PreguntaBanco p) {
        return PreguntaBancoDTO.builder()
                .id(p.getId())
                .cargoId(p.getCargo() != null ? p.getCargo().getId() : null)
                .cargoNombre(p.getCargo() != null ? p.getCargo().getNombre() : "General / Transversal")
                .esGeneral(p.getEsGeneral() != null ? p.getEsGeneral() : false)
                .textoPregunta(p.getTextoPregunta())
                .respuestaEsperada(p.getRespuestaEsperada())
                .build();
    }
}
