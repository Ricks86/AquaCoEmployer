import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic,
  Square,
  Sparkles,
  FileText,
  Filter,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  User,
  Sliders,
  Download,
  Send,
  Loader2,
  Play,
  RotateCcw,
  Volume2,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import preguntasBanco from '../data/bancoPreguntas.json';
import {
  iniciarCapturaAudio,
  detenerCapturaAudio,
  getStreamActivo,
} from '../services/audioMixerService';
import {
  analizarAudioPregunta,
  guardarTranscripcionCompleta,
} from '../services/entrevistaService';

/**
 * VISTA: GuiaEntrevistaView.jsx (Sprint 5 - Parte B)
 *
 * Módulo ergonómico de asistencia al evaluador en paralelo a Google Meet:
 * 1. Ciclo de Vida: Iniciar/Finalizar entrevista con captura y mezcla de audio (Mic + Meet).
 * 2. Grabación y Diarización por Pregunta: MediaRecorder + Gemini IA multimodal.
 * 3. Bucle de Refuerzo Inteligente (< 60%): Sugerencia automática de profundización y reanálisis concatenado.
 */
const GuiaEntrevistaView = () => {
  const navigate = useNavigate();
  const {
    postulantes,
    solicitudes,
    postulanteActivoId,
    setPostulanteActivoId,
    handleDescargarCv,
    handleSubirRespuestaEntrevista,
    handleGuardarTranscripcionCompleta,
  } = useApp();

  // Postulante seleccionado para la sesión actual
  const postulanteSeleccionado = useMemo(() => {
    return (
      postulantes.find((p) => String(p.id) === String(postulanteActivoId)) ||
      postulantes[0] ||
      null
    );
  }, [postulantes, postulanteActivoId]);

  // Solicitud / Entrevista asociada al postulante
  const solicitudAsociada = useMemo(() => {
    if (!postulanteSeleccionado) return null;
    return (
      solicitudes.find(
        (s) => String(s.postulanteId) === String(postulanteSeleccionado.id)
      ) || null
    );
  }, [solicitudes, postulanteSeleccionado]);

  // ID de entrevista formateado (ej. "SOL-1" o número)
  const idEntrevista = solicitudAsociada ? solicitudAsociada.id : 'SOL-1';

  // --- ESTADOS DE CICLO DE VIDA DE LA ENTREVISTA ---
  const [entrevistaIniciada, setEntrevistaIniciada] = useState(false);
  const [capturarMeet, setCapturarMeet] = useState(true);
  const [iniciandoAudio, setIniciandoAudio] = useState(false);
  const [modalFinEntrevista, setModalFinEntrevista] = useState(false);

  // --- ESTADOS DE TRANSCRIPCIÓN Y PREGUNTAS ---
  const [transcripcion, setTranscripcion] = useState(
    `--- SESIÓN DE ENTREVISTA PSICOLABORAL AQUACHILE ---\nFecha: ${new Date().toLocaleDateString(
      'es-CL'
    )}\nEvaluador: Psic. Valeria Lagos\nPostulante: ${
      postulanteSeleccionado ? postulanteSeleccionado.nombre : 'Sin seleccionar'
    }\nCargo: ${
      postulanteSeleccionado ? postulanteSeleccionado.cargo : 'Por definir'
    }\n\n[Esperando inicio de la entrevista...]\n`
  );

  const [preguntaSeleccionada, setPreguntaSeleccionada] = useState(null);
  const [preguntaRefuerzoActiva, setPreguntaRefuerzoActiva] = useState(null);
  const [sugerenciaRefuerzo, setSugerenciaRefuerzo] = useState(null);
  const [contextoAcumulado, setContextoAcumulado] = useState('');

  const [puntajeSlider, setPuntajeSlider] = useState(0.8);
  const [observaciones, setObservaciones] = useState('');
  const [filtroPreguntas, setFiltroPreguntas] = useState('todos'); // 'todos', 'cargo', 'general'
  const [mensajeExito, setMensajeExito] = useState('');

  // --- ESTADOS DE AUDIO Y GEMINI IA ---
  const [grabandoPregunta, setGrabandoPregunta] = useState(false);
  const [analizandoAudio, setAnalizandoAudio] = useState(false);
  const [errorAudio, setErrorAudio] = useState('');

  // Referencias mutables para grabación con MediaRecorder
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Limpieza de tracks de audio al desmontar el componente
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignorado
        }
      }
      detenerCapturaAudio();
    };
  }, []);

  // Filtrado de preguntas del banco JSON
  const preguntasFiltradas = useMemo(() => {
    if (!postulanteSeleccionado) return preguntasBanco;

    if (filtroPreguntas === 'general') {
      return preguntasBanco.filter((p) => p.esGeneral);
    }
    if (filtroPreguntas === 'cargo') {
      const cargoNombre = postulanteSeleccionado.cargo || '';
      return preguntasBanco.filter(
        (p) =>
          !p.esGeneral &&
          p.nombreCargo.toLowerCase().includes(cargoNombre.toLowerCase())
      );
    }
    const cargoNombre = postulanteSeleccionado.cargo || '';
    return preguntasBanco.filter(
      (p) =>
        p.esGeneral ||
        p.nombreCargo.toLowerCase().includes(cargoNombre.toLowerCase())
    );
  }, [filtroPreguntas, postulanteSeleccionado]);

  // ==============================================================
  // 1. MANEJO DEL CICLO DE VIDA (INICIAR / FINALIZAR ENTREVISTA)
  // ==============================================================

  /**
   * Inicia la captura del mezclador de audio (Micrófono + Pestaña Meet opcional)
   * y habilita la sesión formal de entrevista.
   */
  const handleIniciarEntrevista = async () => {
    setErrorAudio('');
    setIniciandoAudio(true);

    try {
      await iniciarCapturaAudio(capturarMeet);
      setEntrevistaIniciada(true);

      const horaInicio = new Date().toLocaleTimeString('es-CL', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const inicioTexto = `\n=========================================\n=== SESIÓN INICIADA: ${horaInicio} hrs ===\n=========================================\n`;
      setTranscripcion((prev) => `${prev}${inicioTexto}`);
      setMensajeExito('¡Sesión de entrevista iniciada! Micrófono y mezclador activos.');
      setTimeout(() => setMensajeExito(''), 3500);
    } catch (err) {
      console.error('[GuiaEntrevista] Error al iniciar captura:', err);
      setErrorAudio(err.message || 'Error al iniciar captura de audio.');
    } finally {
      setIniciandoAudio(false);
    }
  };

  /**
   * Finaliza la entrevista: detiene el audio, guarda la transcripción consolidada en Oracle
   * y ofrece navegar a la vista de informe detallado.
   */
  const handleFinalizarEntrevista = async () => {
    // Si había una grabación en curso, la detenemos
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignorado
      }
      setGrabandoPregunta(false);
    }

    // Detenemos el mezclador de audio
    detenerCapturaAudio();

    const horaFin = new Date().toLocaleTimeString('es-CL', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const finTexto = `\n=========================================\n=== SESIÓN FINALIZADA: ${horaFin} hrs ===\n=========================================\n`;
    const transcripcionConsolidada = `${transcripcion}${finTexto}`;
    setTranscripcion(transcripcionConsolidada);

    // Persistir transcripción completa en backend Oracle
    try {
      await guardarTranscripcionCompleta(idEntrevista, transcripcionConsolidada);
      handleGuardarTranscripcionCompleta(idEntrevista, transcripcionConsolidada);
    } catch (err) {
      console.warn('Error al guardar transcripción en backend:', err);
    }

    setEntrevistaIniciada(false);
    setPreguntaSeleccionada(null);
    setPreguntaRefuerzoActiva(null);
    setSugerenciaRefuerzo(null);
    setModalFinEntrevista(true);
  };

  // ==============================================================
  // 2. GRABACIÓN DE AUDIO POR PREGUNTA Y ANÁLISIS CON GEMINI IA
  // ==============================================================

  /**
   * Inicia el MediaRecorder sobre el MediaStream activo.
   */
  const iniciarGrabacionPregunta = (preguntaTexto, esRefuerzo = false) => {
    setErrorAudio('');
    const stream = getStreamActivo();

    if (!stream) {
      setErrorAudio('No hay un stream de audio activo. Inicia la entrevista primero.');
      return false;
    }

    try {
      let options = { mimeType: 'audio/webm' };
      if (typeof MediaRecorder.isTypeSupported === 'function') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          options = { mimeType: 'audio/webm;codecs=opus' };
        } else if (MediaRecorder.isTypeSupported('audio/webm')) {
          options = { mimeType: 'audio/webm' };
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          options = { mimeType: 'audio/mp4' };
        } else {
          options = {};
        }
      }

      const recorder = new MediaRecorder(stream, options);
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.start(250); // Emitir chunks cada 250ms
      mediaRecorderRef.current = recorder;
      setGrabandoPregunta(true);

      const etiqueta = esRefuerzo ? 'PREGUNTA DE REFUERZO' : 'PREGUNTA';
      const marca = `\n--- [${etiqueta}: "${preguntaTexto}"] ---\n`;
      setTranscripcion((prev) => `${prev}${marca}`);

      return true;
    } catch (err) {
      console.error('[GuiaEntrevista] Error al iniciar MediaRecorder:', err);
      setErrorAudio('No se pudo iniciar la grabación de audio: ' + err.message);
      return false;
    }
  };

  /**
   * Acción: Pulsar "Hacer pregunta" en el banco
   */
  const handleHacerPregunta = (preguntaObj) => {
    if (!entrevistaIniciada) {
      alert('Debes hacer clic en "Iniciar Entrevista" antes de formular preguntas.');
      return;
    }

    setPreguntaSeleccionada(preguntaObj);
    setPreguntaRefuerzoActiva(null);
    setSugerenciaRefuerzo(null);
    setContextoAcumulado('');
    setPuntajeSlider(0.8);
    setObservaciones('');
    setMensajeExito('');

    // Iniciar MediaRecorder sobre la pregunta
    iniciarGrabacionPregunta(preguntaObj.pregunta, false);
  };

  /**
   * Acción: Detener y Analizar con Gemini IA
   */
  const handleDetenerYAnalizarConIa = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
      return;
    }

    const recorder = mediaRecorderRef.current;

    recorder.onstop = async () => {
      setGrabandoPregunta(false);
      setAnalizandoAudio(true);
      setErrorAudio('');

      try {
        if (!audioChunksRef.current || audioChunksRef.current.length === 0) {
          setErrorAudio('No se detectó audio grabado. Asegúrate de hablar por el micrófono antes de detener.');
          setAnalizandoAudio(false);
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });

        if (audioBlob.size === 0) {
          setErrorAudio('El fragmento grabado está vacío. Intenta hablar durante la grabación antes de detenerla.');
          setAnalizandoAudio(false);
          return;
        }

        const preguntaTextoActual = preguntaRefuerzoActiva
          ? `${preguntaSeleccionada?.pregunta || ''} [Refuerzo: ${preguntaRefuerzoActiva}]`
          : preguntaSeleccionada?.pregunta || '';

        const respuestaEsperadaTexto = preguntaSeleccionada?.respuestaEsperada || '';

        // Llamada al endpoint POST /api/entrevistas/analizar-audio
        const resultadoIa = await analizarAudioPregunta({
          audioBlob,
          textoPregunta: preguntaTextoActual,
          respuestaEsperada: respuestaEsperadaTexto,
          contextoPrevio: contextoAcumulado,
        });

        console.log('[GuiaEntrevista] Resultado Gemini IA:', resultadoIa);

        // 1. Añadir transcripción diarizada al <textarea>
        if (resultadoIa.transcripcionDiarizada) {
          setTranscripcion((prev) => `${prev}${resultadoIa.transcripcionDiarizada}\n`);
          setContextoAcumulado(
            (prev) => (prev ? `${prev}\n` : '') + resultadoIa.transcripcionDiarizada
          );
        }

        // 2. Ajustar automáticamente slider y precargar evaluación breve
        if (typeof resultadoIa.puntajeSugerido === 'number') {
          setPuntajeSlider(resultadoIa.puntajeSugerido);
        }

        if (resultadoIa.evaluacionBreve) {
          setObservaciones((prev) => {
            if (!prev || prev.trim() === '') return resultadoIa.evaluacionBreve;
            return `${prev}\n[Evaluación IA]: ${resultadoIa.evaluacionBreve}`;
          });
        }

        // 3. Evaluar Módulo de Refuerzo (< 60%)
        if (
          resultadoIa.puntajeSugerido < 0.6 &&
          resultadoIa.preguntaRefuerzo &&
          resultadoIa.preguntaRefuerzo.trim() !== ''
        ) {
          setSugerenciaRefuerzo(resultadoIa.preguntaRefuerzo.trim());
        } else {
          setSugerenciaRefuerzo(null);
        }
      } catch (err) {
        console.error('[GuiaEntrevista] Error al analizar audio con IA:', err);
        setErrorAudio('Fallo al analizar audio: ' + err.message);
      } finally {
        setAnalizandoAudio(false);
      }
    };

    try {
      if (recorder.state === 'recording') {
        recorder.requestData();
      }
    } catch (e) {
      console.warn('[GuiaEntrevista] requestData antes de stop:', e);
    }
    recorder.stop();
  };

  // ==============================================================
  // 3. BUCLE CONDICIONAL DE REFUERZO (< 60%)
  // ==============================================================

  /**
   * Acción: Aceptar y reforzar pregunta sugerida por Gemini IA
   */
  const handleAceptarRefuerzo = () => {
    if (!sugerenciaRefuerzo) return;

    const textoRefuerzo = sugerenciaRefuerzo;
    setPreguntaRefuerzoActiva(textoRefuerzo);
    setSugerenciaRefuerzo(null); // Ocultar tarjeta de sugerencia

    // Iniciar segunda grabación para el refuerzo
    iniciarGrabacionPregunta(textoRefuerzo, true);
  };

  /**
   * Acción: Descartar la pregunta de refuerzo
   */
  const handleDescartarRefuerzo = () => {
    setSugerenciaRefuerzo(null);
  };

  // ==============================================================
  // 4. SUBIDA Y PERSISTENCIA DE LA PREGUNTA EVALUADA
  // ==============================================================

  /**
   * Acción: Terminar y subir pregunta a la DB
   * Guarda el bloque consolidado (pregunta original + refuerzo si hubo, transcripción y puntaje final).
   */
  const handleTerminarYSubir = async () => {
    if (!preguntaSeleccionada) {
      alert('Por favor selecciona una pregunta antes de enviar la evaluación.');
      return;
    }

    // Extraer fragmento entre la marca de inicio de la pregunta y el final
    let fragmento = '';
    const marcaBusqueda = `--- [PREGUNTA: "${preguntaSeleccionada.pregunta}"] ---`;
    const pos = transcripcion.lastIndexOf(marcaBusqueda);

    if (pos !== -1) {
      fragmento = transcripcion.substring(pos).trim();
    } else {
      fragmento = observaciones || 'Fragmento evaluado con asistencia de Gemini IA.';
    }

    const marcaFin = `\n--- [FIN PREGUNTA EVALUADA (${Math.round(puntajeSlider * 100)}%)] ---\n`;
    const transcripcionActualizada = `${transcripcion}${marcaFin}`;
    setTranscripcion(transcripcionActualizada);

    const textoPreguntaConsolidado = preguntaRefuerzoActiva
      ? `${preguntaSeleccionada.pregunta} [Refuerzo: ${preguntaRefuerzoActiva}]`
      : preguntaSeleccionada.pregunta;

    await handleSubirRespuestaEntrevista({
      entrevistaId: idEntrevista,
      textoPregunta: textoPreguntaConsolidado,
      transcripcionFragmento: fragmento,
      puntaje: Number(puntajeSlider),
      observaciones: observaciones || 'Evaluación registrada con asistencia de IA.',
      postulanteId: postulanteSeleccionado ? postulanteSeleccionado.id : null,
    });

    // Sincronizar transcripción completa en backend
    try {
      await guardarTranscripcionCompleta(idEntrevista, transcripcionActualizada);
      handleGuardarTranscripcionCompleta(idEntrevista, transcripcionActualizada);
    } catch {
      // Ignorado si la red no responde inmediatamente
    }

    // Feedback visual y limpieza del panel para la siguiente pregunta
    setMensajeExito(
      `¡Pregunta evaluada (${Math.round(puntajeSlider * 100)}%) y guardada exitosamente en Oracle DB!`
    );
    setPreguntaSeleccionada(null);
    setPreguntaRefuerzoActiva(null);
    setSugerenciaRefuerzo(null);
    setContextoAcumulado('');
    setObservaciones('');
    setPuntajeSlider(0.8);

    setTimeout(() => {
      setMensajeExito('');
    }, 4500);
  };

  /**
   * Descarga la transcripción en archivo de texto plano .txt
   */
  const handleDescargarTxt = () => {
    const nombreLimpio = postulanteSeleccionado
      ? postulanteSeleccionado.nombre.replace(/\s+/g, '_')
      : 'Candidato';
    const blob = new Blob([transcripcion], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Transcripcion_${nombreLimpio}_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* ============================================================== */}
      {/* 1. BARRA SUPERIOR: CICLO DE VIDA Y CONTROL DE AUDIO             */}
      {/* ============================================================== */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 flex flex-wrap items-center justify-between gap-4">
        {/* Identidad del candidato */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
            <User className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider flex items-center gap-2">
              <span>Nombre Entrevistado</span>
              {entrevistaIniciada && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Sesión en curso
                </span>
              )}
            </div>
            <div className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span>{postulanteSeleccionado ? postulanteSeleccionado.nombre : 'Ninguno'}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium border border-slate-200">
                {postulanteSeleccionado ? postulanteSeleccionado.cargo : 'Sin cargo'}
              </span>
            </div>
          </div>
        </div>

        {/* Controles de Inicio / Fin de Sesión y Mezclador */}
        <div className="flex items-center flex-wrap gap-3">
          {/* Checkbox mezclador de pestaña Meet */}
          <label data-tour="guia-meet" className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
            <input
              type="checkbox"
              checked={capturarMeet}
              onChange={(e) => setCapturarMeet(e.target.checked)}
              disabled={entrevistaIniciada}
              className="w-3.5 h-3.5 text-teal-600 rounded focus:ring-teal-500 cursor-pointer"
            />
            <span className="flex items-center gap-1">
              <Volume2 className="w-3.5 h-3.5 text-slate-500" />
              Capturar audio de pestaña Meet
            </span>
          </label>

          {/* Botón Iniciar / Finalizar Entrevista */}
          {!entrevistaIniciada ? (
            <button
              data-tour="guia-iniciar"
              onClick={handleIniciarEntrevista}
              disabled={iniciandoAudio || !postulanteSeleccionado}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              {iniciandoAudio ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Conectando audio...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Iniciar Entrevista</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleFinalizarEntrevista}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Finalizar Entrevista</span>
            </button>
          )}

          {postulanteSeleccionado && (
            <button
              data-tour="guia-cv"
              onClick={() => handleDescargarCv(postulanteSeleccionado.id)}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer"
              title="Descargar o ver CV del candidato"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Ver CV</span>
            </button>
          )}

          {/* Selector de candidato (solo cuando la entrevista no ha iniciado) */}
          <select
            data-tour="guia-candidato"
            value={postulanteActivoId || ''}
            onChange={(e) => setPostulanteActivoId(e.target.value)}
            disabled={entrevistaIniciada}
            className="text-xs border border-slate-300 rounded-lg px-2.5 py-2 bg-white text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-slate-100 disabled:text-slate-400"
          >
            {postulantes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} ({p.cargo})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Alertas de error o éxito */}
      {errorAudio && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-3 rounded-lg flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold">{errorAudio}</span>
          </div>
          <button
            onClick={() => setErrorAudio('')}
            className="text-rose-500 hover:text-rose-700 font-bold ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {mensajeExito && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-3 rounded-lg flex items-center gap-2 shadow-xs transition-all">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{mensajeExito}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. GRID PRINCIPAL (TRANSCRIPCIÓN + EVALUACIÓN VS BANCO PREG.)   */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ------------------------------------------------------------ */}
        {/* COLUMNA IZQUIERDA (lg:col-span-7)                             */}
        {/* ------------------------------------------------------------ */}
        <div className="lg:col-span-7 space-y-6 flex flex-col">
          {/* TARJETA 1 (Superior): Transcripción de la entrevista */}
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-col flex-1">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Mic
                  className={`w-4 h-4 ${
                    grabandoPregunta
                      ? 'text-rose-600 animate-bounce'
                      : entrevistaIniciada
                      ? 'text-teal-600'
                      : 'text-slate-400'
                  }`}
                />
                <h3 data-tour="guia-transcripcion" className="text-sm font-bold text-slate-800">
                  Transcripción Diarizada en Tiempo Real
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {grabandoPregunta && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold flex items-center gap-1 border border-rose-200 animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-rose-600"></span>
                    Grabando fragmento...
                  </span>
                )}
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                  Editable por evaluador
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 mb-2">
              Gemini diariza y separa las intervenciones como{' '}
              <strong className="text-slate-700">[Evaluador]:</strong> y{' '}
              <strong className="text-slate-700">[Candidato]:</strong>. Puedes corregir el texto directamente.
            </p>

            <textarea
              value={transcripcion}
              onChange={(e) => setTranscripcion(e.target.value)}
              rows={11}
              className="w-full flex-1 p-3 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50 text-slate-800 resize-y leading-relaxed shadow-inner"
              placeholder="El audio de la sesión se transcribirá automáticamente aquí..."
            />

            <div className="mt-3 flex justify-end">
              <button
                onClick={handleDescargarTxt}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar transcripción (.txt)</span>
              </button>
            </div>
          </div>

          {/* TARJETA 2 (Inferior): Panel de Evaluación y Grabación Activa */}
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 flex items-center gap-1.5">
                  <span>Pregunta Activa</span>
                  {preguntaRefuerzoActiva && (
                    <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold text-[9px] border border-amber-300">
                      REFUERZO ACTIVO
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-slate-800 mt-0.5 leading-snug">
                  {preguntaSeleccionada ? (
                    <>
                      <span>{preguntaSeleccionada.pregunta}</span>
                      {preguntaRefuerzoActiva && (
                        <span className="block text-amber-900 mt-1 text-xs font-semibold bg-amber-50/80 p-1.5 rounded border border-amber-200">
                          ↳ Refuerzo: "{preguntaRefuerzoActiva}"
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-slate-400 italic font-normal">
                      Ninguna pregunta activa. Selecciona una en el banco lateral para iniciar la grabación.
                    </span>
                  )}
                </h4>
              </div>

              {/* Botón Grabación / Análisis IA */}
              {grabandoPregunta ? (
                <button
                  onClick={handleDetenerYAnalizarConIa}
                  disabled={analizandoAudio}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors shrink-0 cursor-pointer animate-pulse"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Detener y Analizar con IA</span>
                </button>
              ) : analizandoAudio ? (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg shrink-0">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                  <span>Gemini IA analizando audio...</span>
                </div>
              ) : (
                <button
                  data-tour="guia-subir"
                  onClick={handleTerminarYSubir}
                  disabled={!preguntaSeleccionada || grabandoPregunta}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors shrink-0 shadow-xs ${
                    preguntaSeleccionada && !grabandoPregunta
                      ? 'bg-teal-600 hover:bg-teal-700 text-white cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Terminar y subir pregunta a la DB</span>
                </button>
              )}
            </div>

            {/* TARJETA DESTACADA EN ÁMBAR: SUGERENCIA DE PREGUNTA DE REFUERZO (< 60%) */}
            {sugerenciaRefuerzo && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2.5 transition-all shadow-xs">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
                      Respuesta incompleta o insuficiente (&lt; 60%) — Sugerencia de Refuerzo IA:
                    </div>
                    <p className="text-xs text-amber-950 font-medium italic mt-0.5 leading-relaxed">
                      "{sugerenciaRefuerzo}"
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1 border-t border-amber-200/60 justify-end">
                  <button
                    onClick={handleDescartarRefuerzo}
                    className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white border border-slate-300 rounded-md cursor-pointer transition-colors"
                  >
                    Descartar
                  </button>
                  <button
                    onClick={handleAceptarRefuerzo}
                    className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-md shadow-xs cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Aceptar y reforzar pregunta</span>
                  </button>
                </div>
              </div>
            )}

            {/* Slider de puntaje clínico */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-teal-600" />
                  Calificación sugerida por IA (editable):
                </span>
                <span
                  className={`text-sm font-bold px-2 py-0.5 rounded ${
                    puntajeSlider >= 0.8
                      ? 'bg-emerald-100 text-emerald-800'
                      : puntajeSlider >= 0.6
                      ? 'bg-teal-100 text-teal-800'
                      : puntajeSlider >= 0.5
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {Math.round(puntajeSlider * 100)}% ({puntajeSlider.toFixed(2)})
                </span>
              </div>

              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={puntajeSlider}
                onChange={(e) => setPuntajeSlider(parseFloat(e.target.value))}
                disabled={!preguntaSeleccionada || analizandoAudio}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>0% (Insuficiente)</span>
                <span>50% (Aceptable)</span>
                <span>80% (Esperado)</span>
                <span>100% (Sobresaliente)</span>
              </div>
            </div>

            {/* Textarea de observaciones clínicas */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span>Observaciones clínicas del evaluador:</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  Precargado con síntesis de Gemini IA
                </span>
              </label>
              <textarea
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                disabled={!preguntaSeleccionada || analizandoAudio}
                rows={3}
                className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-800 placeholder-slate-400 bg-white shadow-xs"
                placeholder={
                  preguntaSeleccionada
                    ? 'Escribe notas adicionales o edita la síntesis provista por Gemini IA...'
                    : 'Selecciona una pregunta para habilitar notas...'
                }
              />
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* COLUMNA DERECHA (lg:col-span-5, Banco de Preguntas)           */}
        {/* ------------------------------------------------------------ */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          <div data-tour="guia-banco" className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-col flex-1">
            {/* Cabecera con filtros */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-800">Banco de Preguntas</h3>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {preguntasFiltradas.length} disponibles
              </span>
            </div>

            {/* Selector de filtros */}
            <div className="mt-3 flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setFiltroPreguntas('todos')}
                  className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    filtroPreguntas === 'todos'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Todas
                </button>
                <button
                  onClick={() => setFiltroPreguntas('cargo')}
                  className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    filtroPreguntas === 'cargo'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Por cargo ({postulanteSeleccionado ? postulanteSeleccionado.cargo : 'Cargo'})
                </button>
                <button
                  onClick={() => setFiltroPreguntas('general')}
                  className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    filtroPreguntas === 'general'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Generales / Transversales
                </button>
              </div>
            </div>

            {/* Lista desplazable de preguntas */}
            <div className="mt-4 flex-1 space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {preguntasFiltradas.map((item) => {
                const esActiva = preguntaSeleccionada?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-lg border text-xs transition-all ${
                      esActiva
                        ? 'bg-teal-50/80 border-teal-400 shadow-xs ring-1 ring-teal-400'
                        : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          item.esGeneral
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {item.esGeneral ? 'General' : item.nombreCargo}
                      </span>

                      <button
                        onClick={() => handleHacerPregunta(item)}
                        disabled={!entrevistaIniciada || grabandoPregunta || analizandoAudio}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded transition-colors shadow-xs ${
                          entrevistaIniciada && !grabandoPregunta && !analizandoAudio
                            ? 'text-teal-700 bg-white border border-teal-300 hover:bg-teal-600 hover:text-white cursor-pointer'
                            : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed'
                        }`}
                        title={
                          !entrevistaIniciada
                            ? 'Inicia la entrevista primero'
                            : grabandoPregunta
                            ? 'Hay una pregunta en grabación activa'
                            : 'Formular pregunta y comenzar grabación'
                        }
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Hacer pregunta</span>
                      </button>
                    </div>

                    <p className="text-slate-800 font-medium leading-relaxed">
                      {item.pregunta}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Esquina inferior: Criterio Clínico / Respuesta Esperada */}
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg mt-4 shadow-xs">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-teal-600" />
                Respuesta Esperada / Criterio Clínico:
              </div>
              {preguntaSeleccionada ? (
                <p className="text-xs text-slate-700 leading-relaxed font-normal">
                  {preguntaSeleccionada.respuestaEsperada}
                </p>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  Selecciona una pregunta para ver las competencias e indicadores esperados que el psicólogo debe evaluar.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. MODAL DE CONFIRMACIÓN AL FINALIZAR ENTREVISTA                */}
      {/* ============================================================== */}
      {modalFinEntrevista && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                ¡Entrevista Finalizada con Éxito!
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                El audio fue detenido y la transcripción completa se guardó en la base de datos de Oracle.
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Postulante:</span>
                <span className="font-semibold">{postulanteSeleccionado?.nombre}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Solicitud / Entrevista:</span>
                <span className="font-semibold">{idEntrevista}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setModalFinEntrevista(false)}
                className="flex-1 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Permanecer aquí
              </button>
              <button
                onClick={() => {
                  setModalFinEntrevista(false);
                  navigate(`/detalle-entrevista/${idEntrevista}`);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                <span>Ver Informe</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuiaEntrevistaView;
