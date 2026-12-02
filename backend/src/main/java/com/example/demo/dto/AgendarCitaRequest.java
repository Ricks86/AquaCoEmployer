package com.example.demo.dto;

import lombok.Data;

@Data
public class AgendarCitaRequest {
    private String fechaHoraCita;
    private Integer duracionMinutos;
    private String modalidadCita;
    private String enlaceMeetUbicacion;
    private String notasCandidato;
    private String emailDestinatario;
}
