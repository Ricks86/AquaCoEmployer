package com.example.demo.controller;

import com.example.demo.Model.Cargo;
import com.example.demo.Model.Estado;
import com.example.demo.Model.Familia;
import com.example.demo.Model.Postulante;
import com.example.demo.dto.PostulanteDTO;
import com.example.demo.repositories.CargoRepository;
import com.example.demo.repositories.FamiliaRepository;
import com.example.demo.repositories.PostulanteRepository;
import com.example.demo.service.GeminiCvService;
import com.example.demo.service.ResendEmailService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PostulanteControllerTest {

    @Mock
    private PostulanteRepository postulanteRepository;

    @Mock
    private CargoRepository cargoRepository;

    @Mock
    private FamiliaRepository familiaRepository;

    @Mock
    private GeminiCvService geminiCvService;

    @Mock
    private ResendEmailService resendEmailService;

    @InjectMocks
    private PostulanteController postulanteController;

    private Postulante postulante;
    private Cargo cargo;
    private Familia familia;

    @BeforeEach
    void setUp() {
        familia = new Familia();
        familia.setId(1L);
        familia.setNombre("Operaciones");

        cargo = new Cargo();
        cargo.setId(2L);
        cargo.setNombre("Supervisor de Centro");
        cargo.setFamilia(familia);

        postulante = new Postulante();
        postulante.setId(100L);
        postulante.setNombre("Diego Valenzuela");
        postulante.setEmail("diego@aquachile.cl");
        postulante.setTel("+56987654321");
        postulante.setCargo(cargo);
        postulante.setEstado(Estado.PENDIENTE);
        postulante.setCv("CV_Diego_Valenzuela.pdf");
    }

    @Test
    @DisplayName("GET /api/postulantes: Retorna lista de postulantes ordenados")
    void testGetAllPostulantes() {
        when(postulanteRepository.findAllByOrderByIdDesc()).thenReturn(List.of(postulante));

        ResponseEntity<List<PostulanteDTO>> response = postulanteController.getAllPostulantes();

        assertNotNull(response.getBody());
        assertEquals(1, response.getBody().size());
        assertEquals("Diego Valenzuela", response.getBody().get(0).getNombre());
        assertEquals("Supervisor de Centro", response.getBody().get(0).getCargo());
        assertEquals("Operaciones", response.getBody().get(0).getFamilia());
        verify(postulanteRepository, times(1)).findAllByOrderByIdDesc();
    }

    @Test
    @DisplayName("POST /api/postulantes: Crea y persiste postulante resolviendo familia y cargo")
    void testCreatePostulante() {
        when(familiaRepository.findByNombreIgnoreCase("Operaciones")).thenReturn(Optional.of(familia));
        when(cargoRepository.findByNombreIgnoreCase("Supervisor de Centro")).thenReturn(Optional.of(cargo));
        when(postulanteRepository.save(any(Postulante.class))).thenReturn(postulante);
        when(geminiCvService.evaluarCandidato(any(Postulante.class), any(), any(), any()))
                .thenReturn(new GeminiCvService.ResultadoAnalisisIa(85, "Buen candidato"));
        when(resendEmailService.notificarPostulacionRecibida(any(Postulante.class), any()))
                .thenReturn(new ResendEmailService.ResultadoEnvioCita(true, "Enviado", null));

        ResponseEntity<?> response = postulanteController.createPostulante(
                "Diego Valenzuela",
                "diego@aquachile.cl",
                "+56987654321",
                "Supervisor de Centro",
                "Operaciones",
                "Experiencia en centros mar",
                null,
                null,
                null
        );

        assertNotNull(response.getBody());
        assertTrue(response.getBody() instanceof PostulanteDTO);
        assertEquals("Diego Valenzuela", ((PostulanteDTO) response.getBody()).getNombre());
        verify(familiaRepository, times(1)).findByNombreIgnoreCase("Operaciones");
        verify(cargoRepository, times(1)).findByNombreIgnoreCase("Supervisor de Centro");
        verify(postulanteRepository, times(1)).save(any(Postulante.class));
    }
}
