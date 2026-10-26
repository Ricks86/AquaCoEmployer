package com.example.demo.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RespuestaEntrevistaDTO {
    private UUID id;
    private Long entrevistaId;
    private String textoPregunta;
    private String transcripcionFragmento;
    private Double puntaje;
    private String observaciones;
}
