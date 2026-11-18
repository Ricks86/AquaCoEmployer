package com.example.demo.controller;

import com.example.demo.Model.Cargo;
import com.example.demo.Model.PreguntaBanco;
import com.example.demo.dto.PreguntaBancoDTO;
import com.example.demo.repositories.PreguntaBancoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PreguntaBancoControllerTest {

    @Mock
    private PreguntaBancoRepository preguntaBancoRepository;

    @InjectMocks
    private PreguntaBancoController preguntaBancoController;

    private PreguntaBanco preguntaGeneral;
    private PreguntaBanco preguntaCargo;

    @BeforeEach
    void setUp() {
        preguntaGeneral = PreguntaBanco.builder()
                .id(UUID.randomUUID())
                .esGeneral(true)
                .textoPregunta("¿Cómo resuelves un conflicto en tu equipo de trabajo?")
                .respuestaEsperada("Busca el diálogo directo, escucha activa y acuerdos constructivos.")
                .build();

        Cargo cargo = new Cargo();
        cargo.setId(5L);
        cargo.setNombre("Supervisor de Centro");

        preguntaCargo = PreguntaBanco.builder()
                .id(UUID.randomUUID())
                .cargo(cargo)
                .esGeneral(false)
                .textoPregunta("¿Qué protocolo aplicas ante una caída crítica de oxígeno?")
                .respuestaEsperada("Activar aireación de emergencia, notificar al jefe de centro y verificar tableros.")
                .build();
    }

    @Test
    @DisplayName("GET /api/preguntas: Retorna todas las preguntas registradas")
    void testGetAllPreguntas() {
        when(preguntaBancoRepository.findAll()).thenReturn(List.of(preguntaGeneral, preguntaCargo));

        ResponseEntity<List<PreguntaBancoDTO>> response = preguntaBancoController.getAllPreguntas();

        assertNotNull(response.getBody());
        assertEquals(2, response.getBody().size());
        verify(preguntaBancoRepository, times(1)).findAll();
    }

    @Test
    @DisplayName("GET /api/preguntas/cargo/{cargoId}: Retorna preguntas del cargo y transversales")
    void testGetPreguntasPorCargo() {
        when(preguntaBancoRepository.findByCargoIdOrEsGeneralTrue(5L)).thenReturn(List.of(preguntaCargo, preguntaGeneral));

        ResponseEntity<List<PreguntaBancoDTO>> response = preguntaBancoController.getPreguntasPorCargo(5L);

        assertNotNull(response.getBody());
        assertEquals(2, response.getBody().size());
        verify(preguntaBancoRepository, times(1)).findByCargoIdOrEsGeneralTrue(5L);
    }

    @Test
    @DisplayName("GET /api/preguntas/generales: Retorna exclusivamente preguntas transversales")
    void testGetPreguntasGenerales() {
        when(preguntaBancoRepository.findByEsGeneralTrue()).thenReturn(List.of(preguntaGeneral));

        ResponseEntity<List<PreguntaBancoDTO>> response = preguntaBancoController.getPreguntasGenerales();

        assertNotNull(response.getBody());
        assertEquals(1, response.getBody().size());
        assertTrue(response.getBody().get(0).getEsGeneral());
        verify(preguntaBancoRepository, times(1)).findByEsGeneralTrue();
    }
}
