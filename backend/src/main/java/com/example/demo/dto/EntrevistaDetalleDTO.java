package com.example.demo.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EntrevistaDetalleDTO {
    private Long id;
    private String idFormateado;
    private Long postulanteId;
    private String postulanteNombre;
    private String cargo;
    private String evaluador;
    private LocalDateTime fecha;
    private String fechaEvaluacion;
    private String estado;
    private Double puntajePromedio;
    private String transcripcionCompleta;
    private String comentarios;
    private Boolean criterioCompetencias;
    private Boolean criterioZulliger;
    private Boolean criterioReferencias;
    private Boolean criterioFitCultural;
    private List<RespuestaEntrevistaDTO> respuestas;
}
