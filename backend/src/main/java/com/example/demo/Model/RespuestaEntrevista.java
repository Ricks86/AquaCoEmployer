package com.example.demo.Model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "RESPUESTAS_ENTREVISTA")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RespuestaEntrevista {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "entrevista_id", nullable = false)
    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Entrevista entrevista;

    @Column(name = "texto_pregunta", length = 2000)
    private String textoPregunta;

    @Lob
    @Column(name = "transcripcion_fragmento")
    private String transcripcionFragmento;

    @Column(name = "puntaje")
    private Double puntaje; // Escala de 0.0 a 1.0

    @Lob
    @Column(name = "observaciones")
    private String observaciones;
}
