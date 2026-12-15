import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { HelpCircle, X, ChevronLeft, ChevronRight, MousePointerClick } from 'lucide-react';

/**
 * Guías interactivas contextuales según la ruta activa.
 * Cada paso apunta a un selector CSS en pantalla; si existe en el DOM,
 * se resalta con spotlight y se muestra un cuadro explicativo sin ejecutar el botón.
 */
const TOURS_POR_RUTA = [
  {
    match: (path) => path === '/' || path === '/dashboard',
    tituloPagina: 'Dashboard Ejecutivo',
    pasos: [
      {
        selector: '[data-tour="dash-filtros"]',
        titulo: 'Filtros Ejecutivos',
        descripcion:
          'Filtra en tiempo real por área laboral, evaluador asignado o estado del proceso. Útil para que Jefatura supervise cuellos de botella.',
      },
      {
        selector: '[data-tour="dash-kpis"]',
        titulo: 'Tarjetas de Métricas (KPIs)',
        descripcion:
          'Resumen numérico de postulantes recibidos, procesos pendientes por agendar, en evaluación y finalizados según los filtros aplicados.',
      },
      {
        selector: '[data-tour="dash-carga"]',
        titulo: 'Carga por Evaluador y Atrasos',
        descripcion:
          'Muestra cuántas evaluaciones activas/cerradas tiene cada psicólogo y alerta automáticamente si hay solicitudes abiertas por más de 5 días.',
      },
      {
        selector: '[data-tour="header-portal"]',
        titulo: 'Acceso al Portal Público',
        descripcion:
          'Abre la vista externa donde los candidatos exploran las vacantes publicadas y envían su currículum en PDF.',
      },
    ],
  },
  {
    match: (path) => path.startsWith('/ofertas'),
    tituloPagina: 'Gestión de Ofertas Laborales',
    pasos: [
      {
        selector: '[data-tour="ofertas-nueva"]',
        titulo: 'Botón + Nueva Oferta',
        descripcion:
          'Permite a Jefatura redactar una nueva vacante indicando título, área, ubicación, modalidad, requisitos, funciones, beneficios y renta.',
      },
      {
        selector: '[data-tour="ofertas-lista"]',
        titulo: 'Catálogo de Convocatorias',
        descripcion:
          'Aquí ves cada oferta en estado BORRADOR, PUBLICADA o CERRADA. Jefatura puede editar, publicar hacia el portal o cerrar indicando un motivo.',
      },
    ],
  },
  {
    match: (path) => path.startsWith('/postulantes'),
    tituloPagina: 'Postulantes Recibidos y Ranking IA',
    pasos: [
      {
        selector: '[data-tour="post-gemini-key"]',
        titulo: 'Configurar Gemini API Key',
        descripcion:
          'Permite ingresar o actualizar la llave de Google Gemini 2.5 Flash para evaluar currículums directamente desde el navegador o backend.',
      },
      {
        selector: '[data-tour="post-reevaluar"]',
        titulo: 'Re-evaluar Ranking con Gemini IA',
        descripcion:
          'Analiza en lote los CVs en PDF almacenados en Oracle DB y asigna un puntaje del 1 al 100 con justificación técnica.',
      },
      {
        selector: 'button[class*="CARP-"], table tbody tr td:nth-child(4)',
        titulo: 'CV y Carpeta Privada (CARP-2026-XXXX)',
        descripcion:
          'Desde aquí descargas el CV en PDF o abres la Carpeta Privada Única que agrupa CV, informe psicolaboral, transcripción y log de correos.',
      },
    ],
  },
  {
    match: (path) => path === '/solicitudes',
    tituloPagina: 'Listado de Solicitudes',
    pasos: [
      {
        selector: '[data-tour="sol-vista"]',
        titulo: 'Alternar Vista Tabla / Kanban',
        descripcion:
          'Cambia entre el listado tabular clásico y el tablero Kanban por etapas (Por Agendar, Agendado, En Evaluación y Finalizado).',
      },
      {
        selector: 'table, .grid.grid-cols-1.md\\:grid-cols-2.xl\\:grid-cols-4',
        titulo: 'Seguimiento de Procesos',
        descripcion:
          'Muestra cada solicitud con su responsable y estado actual. Los Evaluadores pueden mover tarjetas o abrir la ficha de evaluación.',
      },
    ],
  },
  {
    match: (path) => path.startsWith('/agenda'),
    tituloPagina: 'Agenda Google Calendar',
    pasos: [
      {
        selector: 'form',
        titulo: 'Programar o Reprogramar Cita',
        descripcion:
          'Selecciona candidato, fecha, hora, duración y modalidad (Meet/Teams/Presencial). Al confirmar, guarda el ID de evento y envía correo vía Resend.',
      },
    ],
  },
  {
    match: (path) => path.startsWith('/solicitudes/') || path.startsWith('/evaluacion'),
    tituloPagina: 'Detalle de Evaluación Psicolaboral',
    pasos: [
      {
        selector: 'form',
        titulo: 'Dictamen y Criterios Psicolaborales',
        descripcion:
          'El Evaluador marca los 4 criterios (Competencias, Zulliger, Referencias, Fit Cultural), registra observaciones y emite el dictamen final.',
      },
    ],
  },
  {
    match: (path) => path.startsWith('/guia-entrevista'),
    tituloPagina: 'Guía de Entrevista en Vivo',
    pasos: [
      {
        selector: '[data-tour="guia-candidato"]',
        titulo: '1. Selector de Candidato',
        descripcion:
          'Elige al postulante que vas a entrevistar antes de iniciar la sesión. Al cambiarlo, se cargan las preguntas específicas de su cargo.',
      },
      {
        selector: '[data-tour="guia-meet"]',
        titulo: '2. Captura de Audio Meet + Micrófono',
        descripcion:
          'Activa esta casilla si realizas la entrevista por Google Meet para mezclar tu micrófono con la voz del candidato en una sola pista.',
      },
      {
        selector: '[data-tour="guia-iniciar"]',
        titulo: '3. Iniciar / Finalizar Entrevista',
        descripcion:
          'Abre la sesión de grabación y habilita los botones "Hacer pregunta" del banco lateral. Al finalizar, guarda toda la transcripción.',
      },
      {
        selector: '[data-tour="guia-cv"]',
        titulo: '4. Ver CV durante la Entrevista',
        descripcion:
          'Abre el currículum PDF del candidato en otra pestaña sin interrumpir ni cerrar la entrevista en curso.',
      },
      {
        selector: '[data-tour="guia-banco"]',
        titulo: '5. Banco de Preguntas y Criterio Clínico',
        descripcion:
          'Filtra preguntas por cargo o transversales. Al pulsar "Hacer pregunta" comienzas a grabar esa respuesta y abajo ves la respuesta esperada.',
      },
      {
        selector: '[data-tour="guia-transcripcion"]',
        titulo: '6. Transcripción Diarizada Editable',
        descripcion:
          'Muestra en tiempo real lo hablado por [Evaluador] y [Candidato]. Puedes editar el texto manualmente y descargarlo en .txt.',
      },
      {
        selector: '[data-tour="guia-subir"]',
        titulo: '7. Calificación IA y Subir a Oracle DB',
        descripcion:
          'Tras detener la pregunta, Gemini sugiere un puntaje (0.00 a 1.00) y síntesis editable; este botón guarda la evaluación y cierra la pregunta.',
      },
    ],
  },
  {
    match: (path) => path.startsWith('/postular') || path.startsWith('/portal'),
    tituloPagina: 'Portal Público de Postulación',
    pasos: [
      {
        selector: 'input[aria-label="Buscar ofertas laborales"]',
        titulo: 'Buscador y Filtros de Ofertas',
        descripcion:
          'Los candidatos pueden buscar vacantes vigentes por cargo, ciudad o área y revisar los requisitos antes de postular.',
      },
      {
        selector: 'form',
        titulo: 'Formulario de Postulación y CV',
        descripcion:
          'Al enviar sus datos y adjuntar el CV en PDF, se crea su Carpeta Privada (CARP-2026-XXXX) y se envían notificaciones por correo.',
      },
    ],
  },
];

const PASO_FALLBACK = {
  titulo: 'Guía de esta Vista',
  descripcion:
    'Explora los controles principales de esta pantalla. Haz clic en el área oscura o en Siguiente para recorrer el tutorial.',
};

const TutorialModal = ({ abierto, onCerrar }) => {
  const location = useLocation();
  const [pasoActual, setPasoActual] = useState(0);
  const [rect, setRect] = useState(null);

  const tourActivo = useMemo(() => {
    const encontrado = TOURS_POR_RUTA.find((t) => t.match(location.pathname));
    return encontrado || { tituloPagina: 'AquaCoEmployer', pasos: [PASO_FALLBACK] };
  }, [location.pathname]);

  const pasosDisponibles = useMemo(() => {
    if (!abierto) return [PASO_FALLBACK];
    const visibles = tourActivo.pasos.filter((p) => !p.selector || document.querySelector(p.selector));
    return visibles.length > 0 ? visibles : tourActivo.pasos;
  }, [abierto, tourActivo]);

  useEffect(() => {
    if (abierto) {
      setPasoActual(0);
    }
  }, [abierto, location.pathname]);

  const paso = pasosDisponibles[Math.min(pasoActual, pasosDisponibles.length - 1)] || PASO_FALLBACK;

  useEffect(() => {
    if (!abierto) {
      setRect(null);
      return;
    }

    const actualizarRect = () => {
      if (!paso.selector) {
        setRect(null);
        return;
      }
      const el = document.querySelector(paso.selector);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) {
        setRect(null);
        return;
      }
      setRect({
        top: Math.max(8, r.top - 6),
        left: Math.max(8, r.left - 6),
        width: r.width + 12,
        height: r.height + 12,
      });
    };

    const el = paso.selector ? document.querySelector(paso.selector) : null;
    el?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    actualizarRect();

    window.addEventListener('resize', actualizarRect);
    window.addEventListener('scroll', actualizarRect, true);
    return () => {
      window.removeEventListener('resize', actualizarRect);
      window.removeEventListener('scroll', actualizarRect, true);
    };
  }, [abierto, paso]);

  if (!abierto) return null;

  const esUltimo = pasoActual >= pasosDisponibles.length - 1;

  const avanzarOFinalizar = () => {
    if (esUltimo) {
      onCerrar();
    } else {
      setPasoActual((p) => Math.min(pasosDisponibles.length - 1, p + 1));
    }
  };

  // Posiciona el cuadro explicativo debajo del spotlight (o arriba si no hay espacio abajo)
  const tooltipStyle = (() => {
    if (!rect || typeof window === 'undefined') {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }
    const espacioAbajo = window.innerHeight - (rect.top + rect.height);
    const mostrarArriba = espacioAbajo < 210 && rect.top > 210;
    const top = mostrarArriba
      ? Math.max(12, rect.top - 195)
      : Math.min(window.innerHeight - 200, rect.top + rect.height + 12);
    const left = Math.min(Math.max(12, rect.left), Math.max(12, window.innerWidth - 360));
    return { top: `${top}px`, left: `${left}px` };
  })();

  return (
    <div
      className="fixed inset-0 z-50 cursor-pointer"
      onClick={avanzarOFinalizar}
      role="dialog"
      aria-modal="true"
      aria-label={`Tutorial interactivo de ${tourActivo.tituloPagina}`}
    >
      {/* Capa oscurecida: si hay elemento destacado, crea recorte spotlight con box-shadow */}
      {rect ? (
        <div
          className="fixed pointer-events-none rounded-xl border-2 border-teal-400 transition-all duration-200"
          style={{
            top: `${rect.top}px`,
            left: `${rect.left}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
            boxShadow: '0 0 0 9999px rgba(11, 19, 41, 0.72)',
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-slate-950/70 pointer-events-none" />
      )}

      {/* Cuadro explicativo flotante (detiene propagación para usar sus botones sin avanzar doble) */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={tooltipStyle}
        className="fixed z-[60] w-[345px] max-w-[92vw] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-xs cursor-default"
      >
        <div className="bg-[#0b1329] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-teal-300 shrink-0" />
            <div>
              <div className="font-extrabold text-xs leading-tight">{tourActivo.tituloPagina}</div>
              <div className="text-[10px] text-teal-300">
                Paso {pasoActual + 1} de {pasosDisponibles.length}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar tutorial"
            className="p-1 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          <h3 className="font-extrabold text-sm text-slate-900">{paso.titulo}</h3>
          <p className="text-slate-600 leading-relaxed">{paso.descripcion}</p>
          <div className="flex items-center gap-1.5 text-[10px] text-teal-700 bg-teal-50 border border-teal-100 rounded-md px-2.5 py-1.5">
            <MousePointerClick className="w-3.5 h-3.5 shrink-0" />
            <span>Haz clic fuera de este cuadro para avanzar sin activar el botón.</span>
          </div>
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            disabled={pasoActual === 0}
            onClick={() => setPasoActual((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 bg-white rounded-md text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Anterior</span>
          </button>
          <button
            type="button"
            onClick={avanzarOFinalizar}
            className="inline-flex items-center gap-1 px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-md cursor-pointer"
          >
            <span>{esUltimo ? 'Finalizar' : 'Siguiente'}</span>
            {!esUltimo && <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TutorialModal;
