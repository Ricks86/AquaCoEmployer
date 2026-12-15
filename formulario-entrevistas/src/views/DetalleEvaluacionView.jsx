import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, UserCheck, ClipboardCheck, Download, Save, Calendar, ExternalLink, FolderLock } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import CarpetaPrivadaModal from '../components/CarpetaPrivadaModal';
import { useApp } from '../context/AppContext';
import { formatearFechaHoraCita } from '../agendaCitas';
import { enviarCorreo } from '../services/resendService';
import { plantillaDictamenEvaluacion } from '../templates/emailTemplates';

/**
 * VISTA: DetalleEvaluacionView.jsx
 * 
 * Ficha técnica y registro de evaluación psicológica:
 * 1. useParams(): Obtiene el parámetro dinámico ':id' de la URL (/solicitudes/:id).
 * 2. useEffect(): Sincroniza los campos del formulario con la solicitud encontrada en el contexto.
 * 3. Permite actualizar el dictamen de aptitud (estado), notas y checklist de evaluación en Oracle DB.
 */
const DetalleEvaluacionView = () => {
  // 1. Extraer el parámetro :id de la URL
  const { id } = useParams();

  const {
    solicitudes,
    postulantes,
    handleSaveEvaluacion,
    handleDescargarCv,
    setSelectedSolicitudId,
    backendStatus,
    usuarioActual,
  } = useApp();
  const esJefatura = usuarioActual?.rol === 'JEFATURA';

  // Buscar la solicitud correspondiente según el id numérico o con prefijo "SOL-"
  const solicitud = solicitudes.find(
    (s) =>
      String(s.id) === String(id) ||
      `SOL-${s.id}` === String(id) ||
      String(s.id) === `SOL-${id}`
  ) || (solicitudes.length > 0 ? solicitudes[0] : null);

  // Buscar los datos completos del postulante asociado
  const postulante = solicitud
    ? postulantes.find((p) => String(p.id) === String(solicitud.postulanteId))
    : null;

const normalizarEstadoSelect = (estadoRaw) => {
  const lower = (estadoRaw || '').toLowerCase().trim();
  if (lower === 'pendiente' || lower === 'por agendar') return 'Por agendar';
  if (lower === 'agendado') return 'Agendado';
  if (lower === 'en proceso' || lower === 'en evaluación' || lower === 'evaluando') return 'En evaluación';
  if (lower === 'finalizada' || lower === 'finalizado' || lower === 'aprobado') return 'Finalizado';
  return estadoRaw || 'Por agendar';
};
  // Estados locales del formulario de evaluación
  const [estado, setEstado] = useState('Por agendar');
  const [mostrarCarpeta, setMostrarCarpeta] = useState(false);
  const [fechaEval, setFechaEval] = useState(new Date().toISOString().split('T')[0]);
  const [comentarios, setComentarios] = useState('');
  const [criterioCompetencias, setCriterioCompetencias] = useState(false);
  const [criterioZulliger, setCriterioZulliger] = useState(false);
  const [criterioReferencias, setCriterioReferencias] = useState(false);
  const [criterioFitCultural, setCriterioFitCultural] = useState(false);
  const [notificarCandidato, setNotificarCandidato] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Cada vez que cambia la solicitud seleccionada, rellenamos el formulario con sus datos actuales
  useEffect(() => {
    if (solicitud) {
      setSelectedSolicitudId(solicitud.id);
      setEstado(normalizarEstadoSelect(solicitud.estado));
      setFechaEval(solicitud.fechaEvaluacion || new Date().toISOString().split('T')[0]);
      setComentarios(solicitud.comentarios || '');
      setCriterioCompetencias(Boolean(solicitud.criterioCompetencias));
      setCriterioZulliger(Boolean(solicitud.criterioZulliger));
      setCriterioReferencias(Boolean(solicitud.criterioReferencias));
      setCriterioFitCultural(Boolean(solicitud.criterioFitCultural));
    }
  }, [solicitud, setSelectedSolicitudId]);

  // Si no se encuentra la solicitud, mostramos un mensaje amigable
  if (!solicitud) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500">
        <p className="font-semibold text-slate-700">No se encontró la solicitud con ID: {id || 'no especificado'}</p>
        <Link
          to="/solicitudes"
          className="mt-3 inline-block text-xs text-teal-600 font-bold hover:underline"
        >
          ← Volver al listado de solicitudes
        </Link>
      </div>
    );
  }

  // Guardar cambios en el backend
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    const guardadoExitoso = await handleSaveEvaluacion(solicitud.id, {
      estado,
      fechaEvaluacion: fechaEval,
      comentarios,
      criterioCompetencias,
      criterioZulliger,
      criterioReferencias,
      criterioFitCultural,
      notificarCandidato,
    });

    setIsSaving(false);

    // En modo offline (sin backend), notificamos vía Resend desde el cliente si corresponde
    if (
      guardadoExitoso &&
      !backendStatus.connected &&
      notificarCandidato &&
      (estado === 'Aprobado' || estado === 'Rechazado')
    ) {
      const emailDestino = postulante?.email || solicitud.email;
      const cargoCandidato = solicitud.cargo || postulante?.cargo || 'Cargo Postulado';
      const nombreFinal = solicitud.nombre || postulante?.nombre || 'Candidato/a';

      if (emailDestino && emailDestino !== '-') {
        enviarCorreo({
          to: emailDestino,
          subject: `Resultado de Evaluación Psicolaboral (${estado}) - AquaChile`,
          html: plantillaDictamenEvaluacion(nombreFinal, cargoCandidato, estado, comentarios),
        });
      }
    }
  };

  const nombreCandidato = solicitud.nombre || postulante?.nombre || 'Candidato';
  const emailCandidato = postulante?.email || solicitud.email || '-';
  const telCandidato = postulante?.tel || solicitud.tel || '-';
  const nombreCv = solicitud.cv || postulante?.cv || 'CV.pdf';

  // Configuración de los 4 criterios de evaluación psicológica
  const criteriosChecklist = [
    { id: 'comp', label: 'Entrevista por Competencias', valor: criterioCompetencias, setValor: setCriterioCompetencias },
    { id: 'zull', label: 'Test de Zulliger / Lüscher', valor: criterioZulliger, setValor: setCriterioZulliger },
    { id: 'ref', label: 'Verificación Referencias', valor: criterioReferencias, setValor: setCriterioReferencias },
    { id: 'fit', label: 'Fit Cultural AquaChile', valor: criterioFitCultural, setValor: setCriterioFitCultural },
  ];

  return (
    <div className="space-y-4">
      {/* Botón Volver */}
      <Link
        to="/solicitudes"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Volver a Solicitudes</span>
      </Link>

      {/* Encabezado con ID y Estado actual */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl font-bold text-slate-900">Detalle y Registro de Evaluación</h1>
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-200 text-slate-700">
            {solicitud.id}
          </span>
          <StatusBadge estado={solicitud.estado} />
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Ficha técnica y dictamen del informe de aptitud psicolaboral.
      </p>

      {/* Grilla de 2 Columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* COLUMNA IZQUIERDA: Ficha del Candidato */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-4 font-bold text-sm text-slate-900">
            <UserCheck className="w-4 h-4 text-teal-600" />
            <span>Ficha del Candidato</span>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3.5 text-xs">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                CANDIDATO
              </div>
              <div className="font-bold text-base text-slate-900">{nombreCandidato}</div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                  CORREO
                </div>
                <div className="text-slate-800">{emailCandidato}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                  TELÉFONO
                </div>
                <div className="text-slate-800">{telCandidato}</div>
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                CARGO POSTULADO
              </div>
              <div className="font-bold text-teal-700">{solicitud.cargo}</div>
            </div>

            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                FAMILIA DE CARGO
              </div>
              <div className="text-slate-800">{solicitud.familia}</div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-dashed border-slate-200">
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                  FECHA SOLICITUD
                </div>
                <div className="text-slate-800">{solicitud.fecha}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                  EVALUADOR ASIGNADO
                </div>
                <div className="text-slate-800">
                  {solicitud.responsable || 'Psic. Valeria Lagos'}
                </div>
              </div>
            </div>

            {/* Observaciones iniciales */}
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                OBSERVACIONES DE INGRESO
              </div>
              <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-md text-[11px] text-slate-600 italic">
                {solicitud.comentarios ||
                  solicitud.observaciones ||
                  'Requerimiento ingresado por el área solicitante.'}
              </div>
            </div>

            {/* Bloque de Cita Google Calendar + Resend */}
            <div className="bg-violet-50/70 border border-violet-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-bold text-violet-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-violet-600" />
                  <span>Cita de Entrevista (Google Calendar)</span>
                </div>
                <Link
                  to={`/agenda?solicitudId=${solicitud.id}`}
                  className="text-[11px] font-bold text-violet-700 hover:text-violet-900 underline"
                >
                  {solicitud.fechaHoraCita ? 'Reprogramar' : 'Agendar cita'}
                </Link>
              </div>
              {solicitud.fechaHoraCita ? (
                <div className="space-y-1.5 text-[11px] text-slate-700">
                  <div className="font-semibold text-slate-900">
                    {formatearFechaHoraCita(solicitud.fechaHoraCita)}
                  </div>
                  <div>{solicitud.modalidadCita || 'Online (Google Meet)'}</div>
                  {solicitud.googleCalendarUrl && (
                    <a
                      href={solicitud.googleCalendarUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-700 text-white font-semibold text-[11px] transition-colors mt-1"
                    >
                      <Calendar className="w-3 h-3" />
                      <span>Ver en Google Calendar</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="text-[11px] text-slate-500">
                  Aún sin cita programada en Google Calendar.
                </div>
              )}
            </div>

            {/* Botón Descargar CV */}
            <button
              type="button"
              onClick={() => handleDescargarCv(solicitud.postulanteId)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-md text-slate-700 font-semibold text-xs transition-colors cursor-pointer mt-2"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>{postulante?.sharePointCvUrl ? 'Abrir CV en SharePoint' : `Descargar ${nombreCv}`}</span>
              {postulante?.sharePointCvUrl && <ExternalLink className="w-3 h-3 text-slate-500" />}
            </button>

            {postulante && (
              <button
                type="button"
                onClick={() => setMostrarCarpeta(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md text-teal-800 font-semibold text-xs transition-colors cursor-pointer mt-2"
              >
                <FolderLock className="w-3.5 h-3.5 text-teal-700" />
                <span>
                  Carpeta Privada ({postulante.codigoCarpeta || `CARP-2026-${String(postulante.id || '0').padStart(4, '0')}`})
                </span>
              </button>
            )}

            {/* Enlaces de SharePoint / Microsoft Forms */}
            {(postulante?.sharePointFolderUrl ||
              postulante?.sharePointPautaUrl ||
              postulante?.sharePointInformeUrl ||
              postulante?.sharePointDescriptorUrl ||
              (Array.isArray(postulante?.documentosSharePoint) && postulante.documentosSharePoint.length > 0)) && (
              <div className="mt-3 p-3 rounded-lg bg-sky-50/70 border border-sky-200 space-y-1.5 text-[11px]">
                <div className="font-bold text-sky-900">Expediente SharePoint</div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Carpeta', url: postulante.sharePointFolderUrl },
                    { label: 'Pauta', url: postulante.sharePointPautaUrl },
                    { label: 'Informe', url: postulante.sharePointInformeUrl },
                    { label: 'Descriptor', url: postulante.sharePointDescriptorUrl },
                  ]
                    .filter((item) => Boolean(item.url))
                    .map((item) => (
                      <a
                        key={item.label}
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-sky-200 text-sky-700 hover:bg-sky-100 font-medium"
                      >
                        <span>{item.label}</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    ))}
                  {(postulante.documentosSharePoint || []).map((doc, idx) => (
                    <a
                      key={`sp-doc-${idx}`}
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-sky-200 text-sky-700 hover:bg-sky-100 font-medium"
                    >
                      <span>{doc.nombre}</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* COLUMNA DERECHA: Registro Psicolaboral y Dictamen */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-1 font-bold text-sm text-slate-900">
            <ClipboardCheck className="w-4 h-4 text-sky-600" />
            <span>Registro Psicolaboral y Dictamen</span>
          </div>
          <div className="text-xs text-slate-500 mb-4">
            Actualiza las notas y define el avance del postulante
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
            {/* Selector de Estado */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">
                Estado del Proceso de Evaluación *
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value)}
                className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
              >
                <option value="Por agendar">Por agendar</option>
                <option value="Agendado">Agendado (Cita programada en Calendar)</option>
                <option value="En evaluación">En evaluación (Entrevista o batería rendida)</option>
                <option value="Finalizado">Finalizado (Informe listo)</option>
                <option value="Aprobado">Aprobado (Apto / Contratación)</option>
                <option value="Rechazado">Rechazado (No continúa en proceso)</option>
              </select>

              {(estado === 'Aprobado' || estado === 'Rechazado') && (
                <label className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={notificarCandidato}
                    onChange={(e) => setNotificarCandidato(e.target.checked)}
                    className="w-3.5 h-3.5 accent-teal-600 rounded"
                  />
                  <span>
                    Enviar correo de dictamen ({estado}) al candidato vía Resend al guardar
                  </span>
                </label>
              )}
            </div>

            {/* Fecha de la Evaluación */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">
                Fecha de la Evaluación *
              </label>
              <input
                type="date"
                required
                value={fechaEval}
                onChange={(e) => setFechaEval(e.target.value)}
                className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
              />
            </div>

            {/* Notas y Observaciones */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">
                Comentarios / Observaciones Psicolaborales *
              </label>
              <textarea
                rows={4}
                required
                value={comentarios}
                onChange={(e) => setComentarios(e.target.value)}
                placeholder="Postulante demuestra sólidos rasgos de pensamiento abstracto, autonomía técnica y orientación a resultados..."
                className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500"
              />
            </div>

            {/* Checklist de Criterios */}
            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
              <div className="font-bold text-[11px] text-slate-700 mb-2.5">
                Checklist de Criterios Básicos AquaChile
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {criteriosChecklist.map((criterio) => (
                  <label key={criterio.id} className="flex items-center gap-2 cursor-pointer select-none text-slate-700">
                    <input
                      type="checkbox"
                      checked={criterio.valor}
                      onChange={(e) => criterio.setValor(e.target.checked)}
                      className="rounded text-teal-600 focus:ring-teal-500"
                    />
                    <span>{criterio.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {esJefatura && (
              <div className="mb-3 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-800 font-medium">
                Modo Jefatura (Solo Lectura): puedes consultar la evaluación pero no modificar el dictamen.
              </div>
            )}

            {/* Botón Guardar */}
            <button
              type="submit"
              disabled={isSaving || esJefatura}
              className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-4 py-2.5 rounded-md transition-colors cursor-pointer shadow-xs disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Guardando...' : 'Guardar Evaluación y Actualizar Estado'}</span>
            </button>
          </form>
        </div>
      </div>

      {mostrarCarpeta && postulante && (
        <CarpetaPrivadaModal
          postulante={postulante}
          onClose={() => setMostrarCarpeta(false)}
        />
      )}
    </div>
  );
};

export default DetalleEvaluacionView;
