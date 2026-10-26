package com.example.demo.Model;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "PREGUNTAS_BANCO")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PreguntaBanco {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cargo_id", nullable = true)
    private Cargo cargo;

    @Builder.Default
    @Column(name = "es_general")
    private Boolean esGeneral = false;

    @Lob
    @Column(name = "texto_pregunta")
    private String textoPregunta;

    @Lob
    @Column(name = "respuesta_esperada")
    private String respuestaEsperada;
}
