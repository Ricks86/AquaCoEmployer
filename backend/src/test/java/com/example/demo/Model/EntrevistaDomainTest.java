package com.example.demo.Model;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class EntrevistaDomainTest {

    @Test
    @DisplayName("Debe calcular 0.0 cuando no hay respuestas")
    void testRecalcularPuntajePromedioVacio() {
        Entrevista e = new Entrevista();
        e.setRespuestas(new ArrayList<>());
        e.recalcularPuntajePromedio();

        assertEquals(0.0, e.getPuntajePromedio());
    }

    @Test
    @DisplayName("Debe calcular el promedio exacto de múltiples respuestas")
    void testRecalcularPuntajePromedioMultiplesRespuestas() {
        Entrevista e = new Entrevista();
        List<RespuestaEntrevista> respuestas = new ArrayList<>();

        respuestas.add(RespuestaEntrevista.builder().puntaje(0.8).build());
        respuestas.add(RespuestaEntrevista.builder().puntaje(0.6).build());
        respuestas.add(RespuestaEntrevista.builder().puntaje(0.9).build());

        e.setRespuestas(respuestas);
        e.recalcularPuntajePromedio();

        // (0.8 + 0.6 + 0.9) / 3 = 2.3 / 3 = 0.7666... -> 0.77
        assertEquals(0.77, e.getPuntajePromedio());
    }

    @Test
    @DisplayName("Debe ignorar respuestas con puntaje nulo al promediar")
    void testRecalcularPuntajeConPuntajeNulo() {
        Entrevista e = new Entrevista();
        List<RespuestaEntrevista> respuestas = new ArrayList<>();

        respuestas.add(RespuestaEntrevista.builder().puntaje(1.0).build());
        respuestas.add(RespuestaEntrevista.builder().puntaje(null).build());
        respuestas.add(RespuestaEntrevista.builder().puntaje(0.5).build());

        e.setRespuestas(respuestas);
        e.recalcularPuntajePromedio();

        // (1.0 + 0.5) / 2 = 0.75
        assertEquals(0.75, e.getPuntajePromedio());
    }
}
