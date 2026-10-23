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
public class PreguntaBancoDTO {
    private UUID id;
    private Long cargoId;
    private String cargoNombre;
    private Boolean esGeneral;
    private String textoPregunta;
    private String respuestaEsperada;
}
