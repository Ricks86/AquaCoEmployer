package com.example.demo.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OfertaDTO {
    private Long id;
    private String titulo;
    private String familia;
    private String ubicacion;
    private String modalidad;
    private String fechaPublicacion;
    private String fechaCierre;
    private Integer vacantes;
    private String requisitos;
    private String funciones;
    private String beneficios;
    private String rangoSalarial;
    private String estado;
    private String motivoCierre;
}
