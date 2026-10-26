import React, { useState, useMemo } from 'react';
import {
  Mic,
  Download,
  Send,
  FileText,
  Filter,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  AlertCircle,
  User,
  Sliders,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import preguntasBanco from '../data/bancoPreguntas.json';

/**
 * Pool de respuestas simuladas verosímiles para enriquecer la experiencia
 * de dictado y transcripción en vivo durante la entrevista.
 */
const RESPUESTAS_SIMULADAS = [
  'En mi experiencia anterior, suelo comenzar analizando los puntos críticos y definiendo prioridades con el equipo. Creo que la comunicación transparente y oportuna es la clave para evitar malos entendidos cuando estamos bajo alta exigencia.',
  'Considero que la seguridad y el apego a los estándares son innegociables. Frente a contingencias operativas, mi primera acción es resguardar a las personas y los recursos, para luego aplicar los protocolos de contingencia técnica establecidos.',
  'He trabajado con metodologías ágiles y arquitecturas por capas. Me aseguro siempre de que el código sea testeable, modular y cuente con documentación clara para que cualquier compañero pueda darle mantenimiento sin fricción.',
  'Frente a discrepancias de criterio, procuro fundamentar mi postura con datos cuantitativos y escuchar activamente la visión del colega. Al final del día, lo importante es alcanzar el objetivo corporativo con el mayor consenso posible.',
  'Organizo mi jornada jerarquizando lo urgente de lo estratégico. Si surge un bloqueo imprevisto, aviso de inmediato a mi jefatura para ajustar expectativas de entrega y reasignar esfuerzos.',
];

/**
 * VISTA: GuiaEntrevistaView.jsx (Sprint 3 - Parte B)
 * Layout corporativo de 4 bloques para asistir al evaluador en paralelo a Google Meet.
 */
const GuiaEntrevistaView = () => {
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

  // Estados locales para el módulo de entrevista
  const [transcripcion, setTranscripcion] = useState(
    `--- SESIÓN DE ENTREVISTA PSICOLABORAL AQUACHILE ---\nFecha: ${new Date().toLocaleDateString(
      'es-CL'
    )}\nEvaluador: Psic. Valeria Lagos\nPostulante: ${
      postulanteSeleccionado ? postulanteSeleccionado.nombre : 'Sin seleccionar'
    }\nCargo: ${
      postulanteSeleccionado ? postulanteSeleccionado.cargo : 'Por definir'
    }\n\n[Esperando inicio de preguntas...]\n`
  );

  const [preguntaSeleccionada, setPreguntaSeleccionada] = useState(null);
  const [puntajeSlider, setPuntajeSlider] = useState(0.8);
  const [observaciones, setObservaciones] = useState('');
  const [filtroPreguntas, setFiltroPreguntas] = useState('todos'); // 'todos', 'cargo', 'general'
  const [mensajeExito, setMensajeExito] = useState('');
  const [fragmentoInicioIndex, setFragmentoInicioIndex] = useState(null);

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
    // 'todos': preguntas específicas del cargo + generales
    const cargoNombre = postulanteSeleccionado.cargo || '';
    return preguntasBanco.filter(
      (p) =>
        p.esGeneral ||
        p.nombreCargo.toLowerCase().includes(cargoNombre.toLowerCase())
    );
  }, [filtroPreguntas, postulanteSeleccionado]);

  /**
   * Acción: Hacer Pregunta
   * Asigna la pregunta activa e inserta en la transcripción la marca de inicio y texto simulado.
   */
  const handleHacerPregunta = (preguntaObj) => {
    setPreguntaSeleccionada(preguntaObj);
    setPuntajeSlider(0.8);
    setObservaciones('');
    setMensajeExito('');

    // Selección aleatoria de párrafo de respuesta simulada
    const respuestaSimulada =
      RESPUESTAS_SIMULADAS[
        Math.floor(Math.random() * RESPUESTAS_SIMULADAS.length)
      ];

    const marcaInicio = `\n--- [INICIO GRABACIÓN TRANSCRIPCIÓN - PREGUNTA: "${preguntaObj.pregunta}"] ---\n`;
    const nuevoTextoTranscripcion = `${transcripcion}${marcaInicio}${respuestaSimulada}\n`;

    setFragmentoInicioIndex(transcripcion.length + marcaInicio.length);
    setTranscripcion(nuevoTextoTranscripcion);
  };

  /**
   * Acción: Terminar y subir pregunta a la DB
   * Extrae el fragmento, cierra la marca en la transcripción y persiste la respuesta.
   */
  const handleTerminarYSubir = async () => {
    if (!preguntaSeleccionada) {
      alert('Por favor selecciona una pregunta antes de enviar la evaluación.');
      return;
    }

    // Extraemos el fragmento grabado entre la marca de inicio y el final
    let fragmento = '';
    const marcaBusqueda = `--- [INICIO GRABACIÓN TRANSCRIPCIÓN - PREGUNTA: "${preguntaSeleccionada.pregunta}"] ---`;
    const pos = transcripcion.lastIndexOf(marcaBusqueda);

    if (pos !== -1) {
      fragmento = transcripcion
        .substring(pos + marcaBusqueda.length)
        .trim();
    } else {
      fragmento = observaciones || 'Fragmento evaluado por psicólogo.';
    }

    const marcaFin = `\n--- [FIN PREGUNTA] ---\n`;
    const transcripcionActualizada = `${transcripcion}${marcaFin}`;
    setTranscripcion(transcripcionActualizada);

    const idEntrevista = solicitudAsociada ? solicitudAsociada.id : 'SOL-1';

    await handleSubirRespuestaEntrevista({
      entrevistaId: idEntrevista,
      textoPregunta: preguntaSeleccionada.pregunta,
      transcripcionFragmento: fragmento,
      puntaje: Number(puntajeSlider),
      observaciones: observaciones || 'Sin observaciones adicionales.',
      postulanteId: postulanteSeleccionado ? postulanteSeleccionado.id : null,
    });

    // Guardar la transcripción acumulada
    handleGuardarTranscripcionCompleta(idEntrevista, transcripcionActualizada);

    // Feedback visual y limpieza del panel inferior
    setMensajeExito(`¡Pregunta evaluada (${Math.round(puntajeSlider * 100)}%) y guardada en Oracle DB!`);
    setPreguntaSeleccionada(null);
    setObservaciones('');
    setPuntajeSlider(0.8);
    setFragmentoInicioIndex(null);

    setTimeout(() => {
      setMensajeExito('');
    }, 4500);
  };

  /**
   * Acción: Descargar transcripción en archivo de texto plano .txt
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
      {/* 1. BARRA SUPERIOR DE INFORMACIÓN Y SELECCIÓN DE ENTREVISTADO   */}
      {/* ============================================================== */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
            <User className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
              Nombre Entrevistado
            </div>
            <div className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span>{postulanteSeleccionado ? postulanteSeleccionado.nombre : 'Ninguno'}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium border border-slate-200">
                {postulanteSeleccionado ? postulanteSeleccionado.cargo : 'Sin cargo'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {postulanteSeleccionado && (
            <button
              onClick={() => handleDescargarCv(postulanteSeleccionado.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors"
              title="Descargar o ver CV del candidato"
            >
              <FileText className="w-4 h-4" />
              <span>Ver CV</span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">
              Elegir entrevistado:
            </label>
            <select
              value={postulanteActivoId || ''}
              onChange={(e) => setPostulanteActivoId(e.target.value)}
              className="text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-xs"
            >
              {postulantes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} ({p.cargo})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Banner de retroalimentación de guardado */}
      {mensajeExito && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-3 rounded-lg flex items-center gap-2 shadow-xs transition-all">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{mensajeExito}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. GRID PRINCIPAL (2 COLUMNAS EN PANTALLAS GRANDES)            */}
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
                <Mic className="w-4 h-4 text-teal-600 animate-pulse" />
                <h3 className="text-sm font-bold text-slate-800">
                  Transcripción de la Entrevista (Tiempo Real)
                </h3>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                Editable por evaluador
              </span>
            </div>

            <p className="text-xs text-slate-500 mb-2">
              El texto dictado por Meet o generado por simulación se acumula aquí. Puedes editar directamente cualquier tramo.
            </p>

            <textarea
              value={transcripcion}
              onChange={(e) => setTranscripcion(e.target.value)}
              rows={12}
              className="w-full flex-1 p-3 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50 text-slate-800 resize-y leading-relaxed shadow-inner"
              placeholder="El audio de la entrevista se transcribirá aquí..."
            />

            <div className="mt-3 flex justify-end">
              <button
                onClick={handleDescargarTxt}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar transcripción (.txt)</span>
              </button>
            </div>
          </div>

          {/* TARJETA 2 (Inferior): Evaluar pregunta activa */}
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                  Pregunta Activa en Evaluación
                </div>
                <h4 className="text-sm font-bold text-slate-800 mt-0.5 leading-snug">
                  {preguntaSeleccionada ? (
                    preguntaSeleccionada.pregunta
                  ) : (
                    <span className="text-slate-400 italic font-normal">
                      Ninguna pregunta activa. Haz clic en "Hacer pregunta" en el banco derecho para comenzar.
                    </span>
                  )}
                </h4>
              </div>

              <button
                onClick={handleTerminarYSubir}
                disabled={!preguntaSeleccionada}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors shrink-0 shadow-xs ${
                  preguntaSeleccionada
                    ? 'bg-teal-600 hover:bg-teal-700 text-white cursor-pointer'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Terminar y subir pregunta a la DB</span>
              </button>
            </div>

            {/* Slider de puntaje clínico */}
            <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-teal-600" />
                  Calificación de la respuesta:
                </span>
                <span
                  className={`text-sm font-bold px-2 py-0.5 rounded ${
                    puntajeSlider >= 0.8
                      ? 'bg-emerald-100 text-emerald-800'
                      : puntajeSlider >= 0.6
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
                disabled={!preguntaSeleccionada}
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
            <div className="mt-4 space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Observaciones clínicas del evaluador:
              </label>
              <textarea
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                disabled={!preguntaSeleccionada}
                rows={3}
                className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-800 placeholder-slate-400 bg-white shadow-xs"
                placeholder={
                  preguntaSeleccionada
                    ? 'Escribe aquí notas sobre lenguaje no verbal, consistencia, manejo del estrés o competencias observadas...'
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
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-col flex-1">
            {/* Cabecera con filtros */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-800">
                  Banco de Preguntas
                </h3>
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
                  className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-colors ${
                    filtroPreguntas === 'todos'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Todas
                </button>
                <button
                  onClick={() => setFiltroPreguntas('cargo')}
                  className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-colors ${
                    filtroPreguntas === 'cargo'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Por cargo ({postulanteSeleccionado ? postulanteSeleccionado.cargo : 'Cargo'})
                </button>
                <button
                  onClick={() => setFiltroPreguntas('general')}
                  className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition-colors ${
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
                        ? 'bg-teal-50/80 border-teal-400 shadow-xs'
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
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-teal-700 bg-white border border-teal-300 rounded hover:bg-teal-600 hover:text-white transition-colors cursor-pointer shadow-xs"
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

            {/* Esquina inferior: Respuesta esperada */}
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
    </div>
  );
};

export default GuiaEntrevistaView;
