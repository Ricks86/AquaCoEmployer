package com.example.demo.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CrearRespuestaRequest {
    private String textoPregunta;
    private String transcripcionFragmento;
    private Double puntaje; // Escala de 0.0 a 1.0
    private String observaciones;
}
