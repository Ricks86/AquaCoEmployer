package com.example.demo.config;

import com.example.demo.Model.*;
import com.example.demo.repositories.*;
import com.example.demo.service.PdfDemoGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final FamiliaRepository familiaRepository;
    private final CargoRepository cargoRepository;
    private final EvaluadorRepository evaluadorRepository;
    private final PostulanteRepository postulanteRepository;
    private final EntrevistaRepository entrevistaRepository;
    private final PreguntaBancoRepository preguntaBancoRepository;
    private final OfertaRepository ofertaRepository;

    @Override
    @Transactional
    public void run(String... args) {
        log.info("Verificando inicialización de datos en Oracle Database...");

        // 1. Familias
        Familia famTi = getOrCreateFamilia("Tecnología/TI");
        Familia famOps = getOrCreateFamilia("Operaciones y Logística");
        Familia famRrhh = getOrCreateFamilia("Recursos Humanos");
        Familia famFin = getOrCreateFamilia("Finanzas y Contabilidad");
        Familia famVentas = getOrCreateFamilia("Ventas y Marketing");

        // 2. Cargos
        Cargo cargoDev = getOrCreateCargo("Desarrollador Full Stack Senior", famTi);
        Cargo cargoSup = getOrCreateCargo("Supervisor de Centro de Cultivo", famOps);
        Cargo cargoClima = getOrCreateCargo("Analista de Clima y Cultura", famRrhh);
        Cargo cargoAudit = getOrCreateCargo("Auditor Interno de Costos", famFin);
        Cargo cargoKam = getOrCreateCargo("Key Account Manager Salmón Fresh", famVentas);

        // 3. Evaluadores y Roles Corporativos (@aquachile.cl)
        Evaluador evaluador = evaluadorRepository.findByNombreIgnoreCase("Psic. Valeria Lagos")
                .orElseGet(() -> {
                    Evaluador ev = new Evaluador();
                    ev.setNombre("Psic. Valeria Lagos");
                    ev.setEmail("valeria.lagos@aquachile.com");
                    ev.setCargo("Psicóloga Laboral");
                    ev.setRol("EVALUADOR");
                    ev.setPassword("aquachile123");
                    return evaluadorRepository.save(ev);
                });

        if (evaluador.getEmail() == null || evaluador.getPassword() == null || evaluador.getRol() == null) {
            evaluador.setEmail("valeria.lagos@aquachile.com");
            evaluador.setCargo("Psicóloga Laboral");
            evaluador.setRol("EVALUADOR");
            evaluador.setPassword("aquachile123");
            evaluador = evaluadorRepository.save(evaluador);
        }

        ensureCuentaRol("Analista Selección AquaChile", "analista@aquachile.cl", "Analista de Selección", "ANALISTA");
        ensureCuentaRol("Psic. Valeria Lagos (CL)", "valeria.lagos@aquachile.cl", "Psicóloga Laboral", "EVALUADOR");
        ensureCuentaRol("Jefatura Personas AquaChile", "jefatura@aquachile.cl", "Jefatura de Selección (Solo Lectura)", "JEFATURA");

        // 4. Postulantes iniciales si la tabla está vacía
        if (postulanteRepository.count() == 0) {
            log.info("Sembrando postulantes iniciales en la base de datos Oracle...");

            Postulante p1 = createPostulante("Camila Morales Sepúlveda", "camila.morales@ejemplo.com", "+56 9 8452 1190", cargoDev, "2025-05-01", "CV_Camila_Morales_2025.pdf", 0, "No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.");
            Postulante p2 = createPostulante("Rodrigo Alarcón Silva", "rodrigo.alarcon@ejemplo.com", "+56 9 7611 3499", cargoSup, "2025-05-03", "CV_Rodrigo_Alarcon.pdf", 0, "No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.");
            Postulante p3 = createPostulante("Fernanda Tapia Herrera", "fernanda.tapia@ejemplo.com", "+56 9 9123 4567", cargoClima, "2025-04-26", "CV_Fernanda_Tapia.pdf", 0, "No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.");
            Postulante p4 = createPostulante("Ignacio Valenzuela Soto", "ignacio.v@ejemplo.com", "+56 9 6554 9901", cargoAudit, "2025-05-04", "CV_Ignacio_Valenzuela.pdf", 0, "No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.");
            Postulante p5 = createPostulante("Lorena Castillo Vega", "lorena.castillo@ejemplo.com", "+56 9 8812 7744", cargoKam, "2025-05-08", "CV_Lorena_Castillo.pdf", 0, "No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.");

            // 5. Entrevistas / Solicitudes iniciales
            createEntrevista(p1, evaluador, "En evaluación", "2025-05-02", "2025-05-06",
                    "Postulante demuestra sólidos rasgos de pensamiento abstracto, autonomía técnica y alta orientación a resolución de problemas. Buena compatibilidad con metodologías ágiles.",
                    true, true, true, false);

            createEntrevista(p2, evaluador, "Por agendar", "2025-05-04", null,
                    "", false, false, false, false);

            createEntrevista(p3, evaluador, "Finalizado", "2025-04-28", "2025-04-30",
                    "Candidata idónea. Excelente dominio de herramientas de medición de clima organizacional.",
                    true, true, true, true);

            createEntrevista(p4, evaluador, "En evaluación", "2025-05-05", null,
                    "", false, false, false, false);

            log.info("Datos sembrados exitosamente en Oracle Cloud Autonomous Database.");
        } else {
            log.info("La base de datos ya contiene postulantes. Verificando CVs de prueba faltantes...");
            rellenarCvsDePruebaFaltantes();
        }

        // 5b. Ofertas laborales si la tabla está vacía
        if (ofertaRepository.count() == 0) {
            log.info("Sembrando ofertas laborales iniciales en Oracle DB...");
            createOferta("Desarrollador Full Stack Senior", famTi, "Puerto Montt / Híbrido", "Híbrida",
                    "2026-11-20", "2026-12-31", 2,
                    "Ingeniería en Informática o afín, 4+ años en React, Java Spring Boot y SQL/Oracle.",
                    "Diseñar y mantener plataformas internas de gestión operativa y selección.",
                    "Seguro complementario de salud, bono anual por desempeño, teletrabajo híbrido.",
                    "$2.400.000 - $2.900.000 CLP", "PUBLICADA");
            createOferta("Supervisor de Centro de Cultivo", famOps, "Región de Aysén (Puerto Cisnes)", "Presencial (Turnos 14x14)",
                    "2026-11-22", "2026-12-28", 1,
                    "Ingeniería en Acuicultura o Pesquera, licencia de patrón de nave menor, 3+ años en centros mar.",
                    "Supervisar operación de jaulas, bioseguridad, alimentación y liderazgo de turnos.",
                    "Traslados y alojamiento en centro, bono de zona extrema, seguro de vida.",
                    "$2.100.000 - $2.600.000 CLP", "PUBLICADA");
            createOferta("Analista de Clima y Cultura", famRrhh, "Puerto Varas", "Presencial / Mixta",
                    "2026-11-25", "2026-12-30", 1,
                    "Psicólogo/a Organizacional con experiencia en encuestas de clima, Zulliger y entrevistas por competencias.",
                    "Gestionar evaluaciones psicolaborales y programas de bienestar en plantas.",
                    "Horario flexible, bono de colación y movilización, capacitación continua.",
                    "$1.600.000 - $1.950.000 CLP", "PUBLICADA");
            createOferta("Auditor Interno de Costos", famFin, "Puerto Montt", "Presencial",
                    "2026-12-01", "2027-01-15", 1,
                    "Contador Auditor con manejo de SAP FI/CO y control de costos productivos.",
                    "Auditar centros de costo productivos y elaborar reportes de desviaciones.",
                    "Seguro complementario, aguinaldos corporativos, bono por metas.",
                    "$1.850.000 - $2.250.000 CLP", "BORRADOR");
        }

        // 6. Banco de preguntas psicolaborales y técnicas si la tabla está vacía
        if (preguntaBancoRepository.count() == 0) {
            log.info("Sembrando preguntas iniciales en PREGUNTAS_BANCO...");

            // Preguntas transversales / generales
            createPreguntaBanco(null, true,
                    "Cuéntame sobre alguna situación desafiante en la que tuviste que alcanzar un objetivo trabajando en equipo o bajo presión.",
                    "El candidato debe demostrar autogestión emocional, comunicación asertiva, escucha activa y orientación al logro grupal sin atribuir culpas a terceros.");

            createPreguntaBanco(null, true,
                    "¿Cómo organizas tus prioridades cuando surgen múltiples tareas urgentes e imprevistas al mismo tiempo?",
                    "Capacidad de jerarquizar (urgente vs importante), transparencia para informar a jefatura sobre cuellos de botella y uso de herramientas de planificación.");

            createPreguntaBanco(null, true,
                    "¿Qué aspectos de la cultura y valores de AquaChile (sostenibilidad, cuidado de las personas y excelencia) resuenan más con tu perfil profesional?",
                    "Demostración de interés genuino por la acuicultura sostenible, compromiso con la seguridad operacional y sentido ético de responsabilidad.");

            // Preguntas técnicas por cargo
            createPreguntaBanco(cargoDev, false,
                    "¿Cómo estructuras la arquitectura de una aplicación desacoplada entre backend (Spring Boot) y frontend (React), asegurando la consistencia transaccional?",
                    "Manejo de DTOs, controladores REST con códigos HTTP adecuados, inyección de dependencias, transaccionalidad @Transactional y validación de tipos.");

            createPreguntaBanco(cargoSup, false,
                    "¿Qué procedimiento aplicas ante una alerta crítica de descenso en los niveles de oxígeno en las jaulas de cultivo durante un turno nocturno?",
                    "Reacción inmediata según protocolo de emergencia, activación de inyección de oxígeno auxiliar, verificación física en terreno y reporte jerárquico documentado.");

            createPreguntaBanco(cargoClima, false,
                    "¿Qué estrategias propones para mejorar el clima laboral y engagement en faenas de operación continua con turnos rotativos?",
                    "Diseño de canales de retroalimentación bidireccional, reconocimiento al desempeño, actividades de bienestar adaptadas a la rotación y seguimiento de indicadores.");

            log.info("Preguntas del banco sembradas exitosamente.");
        }
    }

    private void createPreguntaBanco(Cargo cargo, boolean esGeneral, String textoPregunta, String respuestaEsperada) {
        PreguntaBanco p = PreguntaBanco.builder()
                .cargo(cargo)
                .esGeneral(esGeneral)
                .textoPregunta(textoPregunta)
                .respuestaEsperada(respuestaEsperada)
                .build();
        preguntaBancoRepository.save(p);
    }

    private Familia getOrCreateFamilia(String nombre) {
        return familiaRepository.findByNombreIgnoreCase(nombre)
                .orElseGet(() -> {
                    Familia f = new Familia();
                    f.setNombre(nombre);
                    return familiaRepository.save(f);
                });
    }

    private Cargo getOrCreateCargo(String nombre, Familia familia) {
        return cargoRepository.findByNombreIgnoreCase(nombre)
                .orElseGet(() -> {
                    Cargo c = new Cargo();
                    c.setNombre(nombre);
                    c.setFamilia(familia);
                    return cargoRepository.save(c);
                });
    }

    private Postulante createPostulante(String nombre, String email, String tel, Cargo cargo, String fecha, String cv, Integer puntajeIa, String resumenIa) {
        Postulante p = new Postulante();
        p.setNombre(nombre);
        p.setEmail(email);
        p.setTel(tel);
        p.setCargo(cargo);
        p.setFecha(fecha);
        p.setCv(cv);
        String familiaNombre = cargo.getFamilia() != null ? cargo.getFamilia().getNombre() : "General";
        p.setCvContenido(PdfDemoGenerator.generarCvDemo(nombre, cargo.getNombre(), familiaNombre, null));
        p.setPuntajeIa(puntajeIa);
        p.setResumenIa(resumenIa);
        p.setEstado(Estado.PENDIENTE);
        return postulanteRepository.save(p);
    }

    private void rellenarCvsDePruebaFaltantes() {
        for (Postulante p : postulanteRepository.findAll()) {
            boolean esSharePoint = "CV en SharePoint".equalsIgnoreCase(p.getCv());
            boolean sinBytes = p.getCvContenido() == null || p.getCvContenido().length == 0;
            boolean generadoConTextoBasura = p.getResumenIa() != null
                    && (p.getResumenIa().contains("texto sin sentido")
                    || p.getResumenIa().contains("asdasd"));

            if (!esSharePoint && (sinBytes || generadoConTextoBasura)) {
                if (p.getCv() == null || p.getCv().isBlank() || !p.getCv().toLowerCase().endsWith(".pdf")) {
                    p.setCv("CV_" + p.getNombre().replaceAll("\\s+", "_") + ".pdf");
                }
                String cargoNombre = p.getCargo() != null ? p.getCargo().getNombre() : "Cargo General";
                String familiaNombre = (p.getCargo() != null && p.getCargo().getFamilia() != null)
                        ? p.getCargo().getFamilia().getNombre()
                        : "AquaChile";
                p.setCvContenido(PdfDemoGenerator.generarCvDemo(
                        p.getNombre(),
                        cargoNombre,
                        familiaNombre,
                        null
                ));
                p.setPuntajeIa(0);
                p.setResumenIa("CV de prueba cargado en Oracle DB. Listo para evaluar con Gemini IA.");
                postulanteRepository.save(p);
                log.info("CV PDF de prueba generado en Oracle DB para postulante ID {} ({})", p.getId(), p.getNombre());
            }
            if (p.getCodigoCarpeta() == null || p.getCodigoCarpeta().isBlank()) {
                p.setCodigoCarpeta(String.format("CARP-2026-%04d", p.getId()));
                postulanteRepository.save(p);
            }
        }
    }

    private void ensureCuentaRol(String nombre, String email, String cargo, String rol) {
        evaluadorRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            Evaluador ev = new Evaluador();
            ev.setNombre(nombre);
            ev.setEmail(email);
            ev.setCargo(cargo);
            ev.setRol(rol);
            ev.setPassword("aquachile123");
            return evaluadorRepository.save(ev);
        });
    }

    private void createOferta(String titulo, Familia familia, String ubicacion, String modalidad,
                              String fechaPub, String fechaCierre, int vacantes,
                              String requisitos, String funciones, String beneficios,
                              String rango, String estado) {
        Oferta o = new Oferta();
        o.setTitulo(titulo);
        o.setFamilia(familia);
        o.setUbicacion(ubicacion);
        o.setModalidad(modalidad);
        o.setFechaPublicacion(fechaPub);
        o.setFechaCierre(fechaCierre);
        o.setVacantes(vacantes);
        o.setRequisitos(requisitos);
        o.setFunciones(funciones);
        o.setBeneficios(beneficios);
        o.setRangoSalarial(rango);
        o.setEstado(estado);
        ofertaRepository.save(o);
    }

    private void createEntrevista(Postulante postulante, Evaluador evaluador, String estado, String fecha, String fechaEval, String comentarios, boolean c1, boolean c2, boolean c3, boolean c4) {
        Entrevista e = new Entrevista();
        e.setPostulante(postulante);
        e.setEvaluador(evaluador);
        e.setFecha(LocalDateTime.now());
        e.setFechaEvaluacion(fechaEval);
        e.setEstado(estado);
        e.setComentarios(comentarios);
        e.setCriterioCompetencias(c1);
        e.setCriterioZulliger(c2);
        e.setCriterioReferencias(c3);
        e.setCriterioFitCultural(c4);
        entrevistaRepository.save(e);
    }
}
