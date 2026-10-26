import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FileBarChart,
  ArrowLeft,
  User,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  MessageSquare,
  FileText,
  Download,
  Award,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * VISTA: DetalleEntrevistaView.jsx (Sprint 3 - Parte B)
 * Informe clínico detallado con desglose pregunta a pregunta y transcripción completa.
 */
const DetalleEntrevistaView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    postulantes,
    solicitudes,
    respuestasPorEntrevista,
    transcripcionesPorEntrevista,
    handleDescargarCv,
  } = useApp();

  const [mostrarTranscripcionCompleta, setMostrarTranscripcionCompleta] = useState(true);

  // Resolver la solicitud / entrevista según el parámetro :id o fallback
  const solicitudActual = useMemo(() => {
    if (id) {
      const match = solicitudes.find(
        (s) =>
          String(s.id).toLowerCase() === String(id).toLowerCase() ||
          String(s.id).replace('SOL-', '') === String(id).replace('SOL-', '') ||
          String(s.postulanteId) === String(id)
      );
      if (match) return match;
    }
    // Fallback: primera solicitud con respuestas o primera solicitud
    const conRespuestas = solicitudes.find(
      (s) => (respuestasPorEntrevista[s.id] || []).length > 0
    );
    return conRespuestas || solicitudes[0] || null;
  }, [id, solicitudes, respuestasPorEntrevista]);

  // Postulante asociado
  const postulanteActual = useMemo(() => {
    if (!solicitudActual) return postulantes[0] || null;
    return (
      postulantes.find(
        (p) => String(p.id) === String(solicitudActual.postulanteId)
      ) || null
    );
  }, [solicitudActual, postulantes]);

  // Respuestas evaluadas para esta entrevista
  const respuestas = useMemo(() => {
    if (!solicitudActual) return [];
    const clave = solicitudActual.id;
    return respuestasPorEntrevista[clave] || [];
  }, [solicitudActual, respuestasPorEntrevista]);

  // Transcripción completa
  const transcripcionCompleta = useMemo(() => {
    if (!solicitudActual) return '';
    const clave = solicitudActual.id;
    return (
      transcripcionesPorEntrevista[clave] ||
      solicitudActual.transcripcionCompleta ||
      'No se ha registrado transcripción continua para esta sesión.'
    );
  }, [solicitudActual, transcripcionesPorEntrevista]);

  // Cálculo de promedio
  const promedioClinico = useMemo(() => {
    if (respuestas.length > 0) {
      const suma = respuestas.reduce((acc, r) => acc + (r.puntaje || 0), 0);
      return Math.round((suma / respuestas.length) * 100);
    }
    if (solicitudActual && solicitudActual.puntajePromedio) {
      return Math.round(solicitudActual.puntajePromedio * 100);
    }
    return 0;
  }, [respuestas, solicitudActual]);

  const handleDescargarTxt = () => {
    const nombreLimpio = postulanteActual
      ? postulanteActual.nombre.replace(/\s+/g, '_')
      : 'Candidato';
    const blob = new Blob([transcripcionCompleta], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Informe_Entrevista_${nombreLimpio}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!solicitudActual && !postulanteActual) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-12 text-center">
        <h3 className="text-sm font-bold text-slate-700">No se encontró la entrevista solicitada</h3>
        <button
          onClick={() => navigate('/entrevistados')}
          className="mt-4 px-4 py-2 text-xs font-bold text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100"
        >
          Volver a Postulantes Entrevistados
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Barra de navegación superior */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/entrevistados')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Listado de Entrevistados</span>
        </button>

        <div className="flex items-center gap-2">
          {postulanteActual && (
            <button
              onClick={() => handleDescargarCv(postulanteActual.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Ver CV Candidato</span>
            </button>
          )}

          <button
            onClick={handleDescargarTxt}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar Informe (.txt)</span>
          </button>
        </div>
      </div>

      {/* Ficha Resumen del Candidato y Evaluación */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                <User className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Informe de Evaluación Psicolaboral
                </div>
                <h1 className="text-xl font-bold text-slate-800">
                  {postulanteActual ? postulanteActual.nombre : 'Postulante'}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
              <div className="flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-slate-400" />
                <span className="font-semibold">{postulanteActual?.cargo || 'Sin cargo'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Fecha: {solicitudActual?.fecha || new Date().toISOString().slice(0, 10)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                <span>Evaluador: {solicitudActual?.responsable || 'Psic. Valeria Lagos'}</span>
              </div>
            </div>
          </div>

          {/* Tarjeta de Calificación Global */}
          <div className="md:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center gap-1">
              <Award className="w-3.5 h-3.5 text-teal-600" />
              Promedio Clínico Global
            </div>
            <div className="text-3xl font-extrabold text-teal-700">
              {promedioClinico}%
            </div>
            <div className="text-xs text-slate-500 font-medium mt-0.5">
              Escala {(promedioClinico / 100).toFixed(2)} / 1.00
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 mt-3 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  promedioClinico >= 80
                    ? 'bg-emerald-500'
                    : promedioClinico >= 60
                    ? 'bg-teal-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(5, promedioClinico))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECCIÓN 1: Desglose Pregunta por Pregunta */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-teal-600" />
            <h3 className="text-sm font-bold text-slate-800">
              Desglose de Preguntas Evaluadas ({respuestas.length})
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Registro cronológico durante la entrevista
          </span>
        </div>

        {respuestas.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-xs text-slate-500">
            Aún no se han registrado preguntas individuales para este candidato.
          </div>
        ) : (
          <div className="space-y-4">
            {respuestas.map((resp, idx) => {
              const pct = Math.round((resp.puntaje || 0) * 100);
              return (
                <div
                  key={resp.id || idx}
                  className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 space-y-3 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Pregunta formulada
                        </div>
                        <h4 className="text-sm font-bold text-slate-800 leading-snug">
                          {resp.textoPregunta}
                        </h4>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg ${
                          pct >= 85
                            ? 'bg-emerald-100 text-emerald-800'
                            : pct >= 70
                            ? 'bg-teal-100 text-teal-800'
                            : pct >= 50
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {pct}% ({(resp.puntaje || 0).toFixed(2)})
                      </span>
                    </div>
                  </div>

                  {/* Fragmento de transcripción de audio */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <MessageSquare className="w-3 h-3 text-teal-600" />
                      Fragmento de Transcripción (Candidato):
                    </div>
                    <p className="text-slate-700 italic leading-relaxed font-sans">
                      "{resp.transcripcionFragmento}"
                    </p>
                  </div>

                  {/* Observaciones clínicas */}
                  {resp.observaciones && (
                    <div className="bg-teal-50/50 border border-teal-200/60 rounded-lg p-3 text-xs">
                      <div className="text-[10px] font-bold text-teal-800 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-teal-600" />
                        Observación Clínica del Evaluador:
                      </div>
                      <p className="text-slate-800 font-medium leading-relaxed">
                        {resp.observaciones}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECCIÓN 2: Transcripción Completa Acumulada */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 space-y-3">
        <div
          onClick={() => setMostrarTranscripcionCompleta(!mostrarTranscripcionCompleta)}
          className="flex items-center justify-between cursor-pointer select-none"
        >
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-teal-600" />
            <h3 className="text-sm font-bold text-slate-800">
              Transcripción Completa de la Sesión
            </h3>
          </div>
          <button className="text-slate-400 hover:text-slate-600">
            {mostrarTranscripcionCompleta ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>

        {mostrarTranscripcionCompleta && (
          <div className="pt-2">
            <textarea
              readOnly
              value={transcripcionCompleta}
              rows={8}
              className="w-full p-3 text-xs font-mono border border-slate-200 rounded-lg bg-slate-50 text-slate-800 leading-relaxed resize-y focus:outline-none"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default DetalleEntrevistaView;
