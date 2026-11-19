package com.example.demo.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalisisAudioResponseDTO {
    private String transcripcionDiarizada;
    private Double puntajeSugerido;
    private String evaluacionBreve;
    private String preguntaRefuerzo;
}
