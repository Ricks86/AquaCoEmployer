package com.example.demo.controller;

import com.example.demo.Model.Familia;
import com.example.demo.Model.Oferta;
import com.example.demo.dto.OfertaDTO;
import com.example.demo.dto.OfertaRequest;
import com.example.demo.repositories.FamiliaRepository;
import com.example.demo.repositories.OfertaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/ofertas")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class OfertaController {

    private static final Set<String> ESTADOS_VALIDOS = Set.of("BORRADOR", "PUBLICADA", "CERRADA");

    private final OfertaRepository ofertaRepository;
    private final FamiliaRepository familiaRepository;

    @GetMapping("/publicas")
    public ResponseEntity<List<OfertaDTO>> getOfertasPublicas() {
        List<OfertaDTO> dtos = ofertaRepository.findByEstadoIgnoreCaseOrderByIdDesc("PUBLICADA").stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @GetMapping
    public ResponseEntity<List<OfertaDTO>> getAllOfertas() {
        List<OfertaDTO> dtos = ofertaRepository.findAllByOrderByIdDesc().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    @PostMapping
    public ResponseEntity<OfertaDTO> createOferta(@RequestBody OfertaRequest req) {
        validarRequest(req);
        Oferta oferta = new Oferta();
        aplicarCampos(oferta, req);
        Oferta guardada = ofertaRepository.save(oferta);
        log.info("Oferta creada ID {} ({}) en estado {}", guardada.getId(), guardada.getTitulo(), guardada.getEstado());
        return ResponseEntity.status(HttpStatus.CREATED).body(toDTO(guardada));
    }

    @PutMapping("/{id}")
    public ResponseEntity<OfertaDTO> updateOferta(@PathVariable Long id, @RequestBody OfertaRequest req) {
        validarRequest(req);
        Oferta oferta = ofertaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Oferta no encontrada: " + id));
        aplicarCampos(oferta, req);
        return ResponseEntity.ok(toDTO(ofertaRepository.save(oferta)));
    }

    @PutMapping("/{id}/estado")
    public ResponseEntity<OfertaDTO> cambiarEstado(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Oferta oferta = ofertaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Oferta no encontrada: " + id));
        String nuevoEstado = normalizarEstado(body != null ? body.get("estado") : null);
        oferta.setEstado(nuevoEstado);
        if ("PUBLICADA".equals(nuevoEstado) && (oferta.getFechaPublicacion() == null || oferta.getFechaPublicacion().isBlank())) {
            oferta.setFechaPublicacion(LocalDate.now().toString());
        }
        if ("CERRADA".equals(nuevoEstado) && body != null && body.get("motivoCierre") != null) {
            oferta.setMotivoCierre(body.get("motivoCierre").trim());
        }
        return ResponseEntity.ok(toDTO(ofertaRepository.save(oferta)));
    }

    private void validarRequest(OfertaRequest req) {
        if (req == null
                || req.getTitulo() == null || req.getTitulo().isBlank()
                || req.getFamilia() == null || req.getFamilia().isBlank()
                || req.getUbicacion() == null || req.getUbicacion().isBlank()
                || req.getModalidad() == null || req.getModalidad().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Título, familia, ubicación y modalidad son obligatorios."
            );
        }
        if (req.getVacantes() != null && req.getVacantes() < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El número de vacantes debe ser al menos 1.");
        }
    }

    private void aplicarCampos(Oferta oferta, OfertaRequest req) {
        String famNombre = req.getFamilia().trim();
        Familia familia = familiaRepository.findByNombreIgnoreCase(famNombre)
                .orElseGet(() -> {
                    Familia nueva = new Familia();
                    nueva.setNombre(famNombre);
                    return familiaRepository.save(nueva);
                });

        oferta.setTitulo(req.getTitulo().trim());
        oferta.setFamilia(familia);
        oferta.setUbicacion(req.getUbicacion().trim());
        oferta.setModalidad(req.getModalidad().trim());
        oferta.setFechaPublicacion(
                req.getFechaPublicacion() != null && !req.getFechaPublicacion().isBlank()
                        ? req.getFechaPublicacion().trim()
                        : LocalDate.now().toString()
        );
        oferta.setFechaCierre(req.getFechaCierre() != null ? req.getFechaCierre().trim() : "");
        oferta.setVacantes(req.getVacantes() != null ? req.getVacantes() : 1);
        oferta.setRequisitos(req.getRequisitos() != null ? req.getRequisitos().trim() : "");
        oferta.setFunciones(req.getFunciones() != null ? req.getFunciones().trim() : "");
        oferta.setBeneficios(req.getBeneficios() != null ? req.getBeneficios().trim() : "");
        oferta.setRangoSalarial(req.getRangoSalarial() != null ? req.getRangoSalarial().trim() : "Acorde al mercado");
        oferta.setEstado(normalizarEstado(req.getEstado()));
        oferta.setMotivoCierre(req.getMotivoCierre() != null ? req.getMotivoCierre().trim() : null);
    }

    private String normalizarEstado(String estado) {
        if (estado == null || estado.isBlank()) {
            return "BORRADOR";
        }
        String upper = estado.trim().toUpperCase();
        if (!ESTADOS_VALIDOS.contains(upper)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado de oferta inválido: " + estado);
        }
        return upper;
    }

    private OfertaDTO toDTO(Oferta o) {
        return OfertaDTO.builder()
                .id(o.getId())
                .titulo(o.getTitulo())
                .familia(o.getFamilia() != null ? o.getFamilia().getNombre() : "")
                .ubicacion(o.getUbicacion())
                .modalidad(o.getModalidad())
                .fechaPublicacion(o.getFechaPublicacion())
                .fechaCierre(o.getFechaCierre())
                .vacantes(o.getVacantes())
                .requisitos(o.getRequisitos())
                .funciones(o.getFunciones())
                .beneficios(o.getBeneficios())
                .rangoSalarial(o.getRangoSalarial())
                .estado(o.getEstado())
                .motivoCierre(o.getMotivoCierre())
                .build();
    }
}
