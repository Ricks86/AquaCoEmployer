import React, { useEffect, useState } from 'react';
import {
  FolderLock,
  FileText,
  ClipboardCheck,
  Mic,
  Mail,
  X,
  Download,
  ExternalLink,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').replace(/\/+$/, '');
const AUTH_STORAGE_KEY = 'aquachile_usuario_rrhh';

const obtenerTokenSesion = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw)?.token || '' : '';
  } catch {
    return '';
  }
};

/**
 * Modal de Carpeta Privada Única por Candidato (CARP-2026-XXXX).
 * Agrupa CV (BLOB), Informe Psicolaboral, Transcripción de Entrevista y Log de Notificaciones.
 */
const CarpetaPrivadaModal = ({ postulante, onClose }) => {
  const { solicitudes = [], backendStatus, handleDescargarCv } = useApp();
  const [carpetaData, setCarpetaData] = useState(null);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (!postulante) return;
    const codigoFallback =
      postulante.codigoCarpeta ||
      `CARP-2026-${String(postulante.id || '0').padStart(4, '0')}`;

    const evaluacionesLocales = (solicitudes || [])
      .filter((s) => String(s.postulanteId) === String(postulante.id))
      .map((s) => ({
        id: s.id,
        estado: s.estado || 'Pendiente',
        evaluador: s.evaluador || 'Equipo Selección',
        fechaEvaluacion: s.fechaEvaluacion || '',
        criterioCompetencias: Boolean(s.criterios?.competencias),
        criterioZulliger: Boolean(s.criterios?.zulliger),
        criterioReferencias: Boolean(s.criterios?.referencias),
        criterioFitCultural: Boolean(s.criterios?.fitCultural),
        comentarios: s.comentarios || '',
        puntajePromedio: s.puntajePromedio ?? null,
        transcripcionCompleta: s.transcripcionCompleta || '',
        tieneTranscripcion: Boolean(s.transcripcionCompleta),
      }));

    const fallback = {
      codigoCarpeta: codigoFallback,
      postulanteId: postulante.id,
      nombre: postulante.nombre,
      email: postulante.email || '',
      cargo: postulante.cargo || '',
      familia: postulante.familia || '',
      ofertaTitulo: postulante.ofertaTitulo || null,
      cvNombre: postulante.cv || 'CV.pdf',
      tieneCv: Boolean(postulante.cv),
      puntajeIa: postulante.puntajeIa,
      resumenIa: postulante.resumenIa,
      logNotificaciones:
        postulante.logNotificaciones || 'Modo local/demo: notificación registrada en cliente.',
      evaluaciones: evaluacionesLocales,
    };

    setCarpetaData(fallback);

    if (!backendStatus?.connected || !postulante.id) return;

    let cancelado = false;
    setCargando(true);
    const token = obtenerTokenSesion();
    fetch(`${API_BASE_URL}/postulantes/${postulante.id}/carpeta`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelado && data) {
          setCarpetaData(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [postulante, solicitudes, backendStatus?.connected]);

  if (!postulante || !carpetaData) return null;

  const evalPrincipal = carpetaData.evaluaciones?.[0] || null;
  const informeUrl = `${API_BASE_URL}/postulantes/${postulante.id}/informe`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Carpeta privada ${carpetaData.codigoCarpeta}`}
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-xl border border-slate-200 text-xs">
        {/* Header */}
        <div className="bg-[#0b1329] text-white px-6 py-4 rounded-t-2xl flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-300 uppercase tracking-wider">
              <FolderLock className="w-3.5 h-3.5" />
              <span>Carpeta Privada • {carpetaData.codigoCarpeta}</span>
            </div>
            <h3 className="text-base font-extrabold mt-1">{carpetaData.nombre}</h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {carpetaData.cargo} ({carpetaData.familia})
              {carpetaData.ofertaTitulo ? ` • Oferta: ${carpetaData.ofertaTitulo}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar carpeta privada"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {cargando && (
            <div className="text-[11px] text-teal-700 bg-teal-50 border border-teal-200 rounded-lg px-3 py-2">
              Sincronizando expediente desde Oracle DB...
            </div>
          )}

          {/* 1. CV y Pre-evaluación IA */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-teal-600" />
                <span>1. Currículum Vitae ({carpetaData.cvNombre})</span>
              </div>
              <button
                type="button"
                onClick={() => handleDescargarCv(postulante.id)}
                className="inline-flex items-center gap-1 px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-md font-semibold text-[11px] cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Abrir / Descargar CV</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-600">
              <strong>Pre-evaluación Gemini IA:</strong>{' '}
              {carpetaData.puntajeIa != null ? `${carpetaData.puntajeIa}/100` : 'Sin evaluar'} —{' '}
              {carpetaData.resumenIa || 'Sin resumen registrado.'}
            </p>
          </div>

          {/* 2. Informe Psicolaboral */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <ClipboardCheck className="w-4 h-4 text-teal-600" />
                <span>2. Informe Psicolaboral</span>
              </div>
              {backendStatus?.connected && (
                <a
                  href={informeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-md font-semibold text-[11px]"
                >
                  <span>Ver Informe Completo</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            {evalPrincipal ? (
              <div className="space-y-1.5 text-[11px] text-slate-700">
                <div className="flex flex-wrap gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">
                    Estado: {evalPrincipal.estado}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100">
                    Evaluador: {evalPrincipal.evaluador}
                  </span>
                  {evalPrincipal.fechaEvaluacion && (
                    <span className="px-2 py-0.5 rounded bg-slate-100">
                      Fecha: {evalPrincipal.fechaEvaluacion}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {[
                    ['Competencias', evalPrincipal.criterioCompetencias],
                    ['Zulliger', evalPrincipal.criterioZulliger],
                    ['Referencias', evalPrincipal.criterioReferencias],
                    ['Fit Cultural', evalPrincipal.criterioFitCultural],
                  ].map(([label, ok]) => (
                    <span
                      key={label}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        ok ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {ok ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {label}
                    </span>
                  ))}
                </div>
                <p className="text-slate-600">
                  {evalPrincipal.comentarios || 'Sin observaciones clínicas registradas aún.'}
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-500">
                Aún no se ha iniciado una solicitud de evaluación psicolaboral para este candidato.
              </p>
            )}
          </div>

          {/* 3. Transcripción de Entrevista */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <Mic className="w-4 h-4 text-teal-600" />
              <span>3. Transcripción de Entrevista</span>
            </div>
            {evalPrincipal?.tieneTranscripcion ? (
              <pre className="whitespace-pre-wrap text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 max-h-36 overflow-y-auto font-sans">
                {evalPrincipal.transcripcionCompleta}
              </pre>
            ) : (
              <p className="text-[11px] text-slate-500">
                Sin transcripción de entrevista registrada hasta el momento.
              </p>
            )}
          </div>

          {/* 4. Log de Notificaciones */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-1.5 bg-slate-50/70">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-teal-600" />
              <span>4. Registro de Notificaciones (Resend)</span>
            </div>
            <p className="text-[11px] text-slate-600 break-words">
              {carpetaData.logNotificaciones}
            </p>
          </div>
        </div>

        <div className="px-6 py-3 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-md text-xs cursor-pointer"
          >
            Cerrar Carpeta
          </button>
        </div>
      </div>
    </div>
  );
};

export default CarpetaPrivadaModal;
