package com.example.demo.Model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "OFERTAS")
@Data
@NoArgsConstructor
public class Oferta {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String titulo;

    @ManyToOne
    @JoinColumn(name = "familia_id", nullable = false)
    private Familia familia;

    @Column(nullable = false, length = 200)
    private String ubicacion;

    @Column(nullable = false, length = 100)
    private String modalidad;

    @Column(name = "FECHA_PUBLICACION", length = 30)
    private String fechaPublicacion;

    @Column(name = "FECHA_CIERRE", length = 30)
    private String fechaCierre;

    private Integer vacantes = 1;

    @Column(length = 1500)
    private String requisitos;

    @Column(length = 1500)
    private String funciones;

    @Column(length = 1000)
    private String beneficios;

    @Column(name = "RANGO_SALARIAL", length = 150)
    private String rangoSalarial;

    @Column(nullable = false, length = 30)
    private String estado = "BORRADOR";

    @Column(name = "MOTIVO_CIERRE", length = 300)
    private String motivoCierre;
}
