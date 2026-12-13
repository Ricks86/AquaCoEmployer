package com.example.demo.controller;

import com.example.demo.Model.Familia;
import com.example.demo.Model.Oferta;
import com.example.demo.dto.OfertaDTO;
import com.example.demo.dto.OfertaRequest;
import com.example.demo.repositories.FamiliaRepository;
import com.example.demo.repositories.OfertaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OfertaControllerTest {

    @Mock
    private OfertaRepository ofertaRepository;

    @Mock
    private FamiliaRepository familiaRepository;

    @InjectMocks
    private OfertaController ofertaController;

    private Familia familia;
    private Oferta oferta;

    @BeforeEach
    void setUp() {
        familia = new Familia();
        familia.setId(1L);
        familia.setNombre("Tecnología/TI");

        oferta = new Oferta();
        oferta.setId(10L);
        oferta.setTitulo("Desarrollador Full Stack");
        oferta.setFamilia(familia);
        oferta.setUbicacion("Puerto Montt");
        oferta.setModalidad("Híbrido");
        oferta.setVacantes(2);
        oferta.setEstado("PUBLICADA");
    }

    @Test
    void testGetAllYPublicas() {
        when(ofertaRepository.findAllByOrderByIdDesc()).thenReturn(List.of(oferta));
        when(ofertaRepository.findByEstadoIgnoreCaseOrderByIdDesc("PUBLICADA")).thenReturn(List.of(oferta));

        ResponseEntity<List<OfertaDTO>> todas = ofertaController.getAllOfertas();
        ResponseEntity<List<OfertaDTO>> publicas = ofertaController.getOfertasPublicas();

        assertEquals(1, todas.getBody().size());
        assertEquals(1, publicas.getBody().size());
        assertEquals("Desarrollador Full Stack", publicas.getBody().get(0).getTitulo());
    }

    @Test
    void testCrearYActualizarOferta() {
        OfertaRequest invalida = new OfertaRequest();
        ResponseStatusException badEx = assertThrows(ResponseStatusException.class,
                () -> ofertaController.createOferta(invalida));
        assertEquals(HttpStatus.BAD_REQUEST, badEx.getStatusCode());

        OfertaRequest req = new OfertaRequest();
        req.setTitulo("Supervisor Centro");
        req.setFamilia("Operaciones y Logística");
        req.setUbicacion("Chiloé");
        req.setModalidad("Presencial");
        req.setVacantes(1);
        req.setEstado("BORRADOR");

        when(familiaRepository.findByNombreIgnoreCase("Operaciones y Logística")).thenReturn(Optional.empty());
        when(familiaRepository.save(any(Familia.class))).thenReturn(familia);
        when(ofertaRepository.save(any(Oferta.class))).thenAnswer(inv -> {
            Oferta o = inv.getArgument(0);
            o.setId(20L);
            return o;
        });

        ResponseEntity<OfertaDTO> creada = ofertaController.createOferta(req);
        assertEquals(HttpStatus.CREATED, creada.getStatusCode());

        when(ofertaRepository.findById(10L)).thenReturn(Optional.of(oferta));
        when(ofertaRepository.findById(99L)).thenReturn(Optional.empty());
        assertEquals(HttpStatus.OK, ofertaController.updateOferta(10L, req).getStatusCode());
        assertThrows(ResponseStatusException.class, () -> ofertaController.updateOferta(99L, req));
    }

    @Test
    void testCambiarEstadoOferta() {
        when(ofertaRepository.findById(10L)).thenReturn(Optional.of(oferta));
        when(ofertaRepository.findById(99L)).thenReturn(Optional.empty());
        when(ofertaRepository.save(any(Oferta.class))).thenAnswer(inv -> inv.getArgument(0));

        ResponseEntity<OfertaDTO> cerrada = ofertaController.cambiarEstado(
                10L, Map.of("estado", "CERRADA", "motivoCierre", "Vacante cubierta")
        );
        assertEquals(HttpStatus.OK, cerrada.getStatusCode());
        assertEquals("CERRADA", cerrada.getBody().getEstado());
        assertThrows(ResponseStatusException.class,
                () -> ofertaController.cambiarEstado(99L, Map.of("estado", "CERRADA")));
    }
}
