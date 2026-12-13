package com.example.demo.Model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ENTREVISTAS")
@Data
@NoArgsConstructor
public class Entrevista {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDateTime fecha;

    private String fechaEvaluacion;

    private String fechaHoraCita;

    private Integer duracionMinutos;

    private String modalidadCita;

    @Column(length = 500)
    private String enlaceMeetUbicacion;

    @Column(length = 1200)
    private String googleCalendarUrl;

    @Column(length = 120)
    private String googleEventId;

    private Boolean correoNotificado;

    @ManyToOne
    @JoinColumn(name = "postulante_id", nullable = false)
    private Postulante postulante;

    @ManyToOne
    @JoinColumn(name = "evaluador_id", nullable = false)
    private Evaluador evaluador;

    @Column(length = 2000)
    private String comentarios;

    private Boolean criterioCompetencias;
    private Boolean criterioZulliger;
    private Boolean criterioReferencias;
    private Boolean criterioFitCultural;

    private String estado;

    @OneToMany(mappedBy = "entrevista", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RespuestaEntrevista> respuestas = new ArrayList<>();

    @Lob
    @Column(name = "transcripcion_completa")
    private String transcripcionCompleta;

    @Column(name = "puntaje_promedio")
    private Double puntajePromedio;

    /**
     * Recalcula automáticamente el puntaje promedio ponderado de las respuestas registradas.
     * Escala resultante: 0.0 a 1.0 (redondeado a 2 decimales).
     */
    public void recalcularPuntajePromedio() {
        if (respuestas == null || respuestas.isEmpty()) {
            this.puntajePromedio = 0.0;
            return;
        }

        double suma = 0.0;
        int count = 0;
        for (RespuestaEntrevista r : respuestas) {
            if (r.getPuntaje() != null) {
                suma += r.getPuntaje();
                count++;
            }
        }

        if (count > 0) {
            this.puntajePromedio = Math.round((suma / count) * 100.0) / 100.0;
        } else {
            this.puntajePromedio = 0.0;
        }
    }
}
