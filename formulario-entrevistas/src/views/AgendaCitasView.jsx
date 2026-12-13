import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Mail,
  Video,
  MapPin,
  ExternalLink,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Send,
  Loader2,
  FileCheck,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import { formatearFechaHoraCita, generarGoogleCalendarUrl } from '../agendaCitas';

/**
 * VISTA: AgendaCitasView.jsx
 *
 * Sistema de Agendamiento de Citas Psicolaborales integrado con Google Calendar y Resend API:
 * 1. Permite programar o reprogramar entrevistas seleccionando candidato, fecha, hora, duración y modalidad.
 * 2. Al confirmar, cambia el estado de la solicitud a "Agendado", genera el evento de Google Calendar
 *    y despacha el correo HTML corporativo mediante Resend API.
 */
const MODALIDADES = [
  'Online (Google Meet)',
  'Online (Microsoft Teams)',
  'Presencial - Planta Procesos Puerto Montt',
  'Presencial - Oficina Corporativa AquaChile',
];

const obtenerMananaDiezAm = () => {
  const manana = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const yyyy = manana.getFullYear();
  const mm = String(manana.getMonth() + 1).padStart(2, '0');
  const dd = String(manana.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T10:00`;
};

const AgendaCitasView = () => {
  const {
    solicitudes,
    postulantes,
    resendApiKey,
    setResendApiKey,
    handleAgendarCita,
    setSelectedSolicitudId,
    usuarioActual,
  } = useApp();
  const esJefatura = usuarioActual?.rol === 'JEFATURA';

  const [searchParams] = useSearchParams();
  const idSolicitudUrl = searchParams.get('solicitudId') || (solicitudes[0]?.id ?? '');

  const [selectedSolId, setSelectedSolId] = useState(idSolicitudUrl);
  const [fechaHoraCita, setFechaHoraCita] = useState(obtenerMananaDiezAm);
  const [duracionMinutos, setDuracionMinutos] = useState(45);
  const [modalidadCita, setModalidadCita] = useState(MODALIDADES[0]);
  const [enlaceMeetUbicacion, setEnlaceMeetUbicacion] = useState('https://meet.google.com/aqu-psic-rrhh');
  const [emailDestinatario, setEmailDestinatario] = useState('');
  const [notasCandidato, setNotasCandidato] = useState(
    'Por favor conectarse 5 minutos antes y disponer de cámara y micrófono operativos para la aplicación de pruebas.'
  );

  const [mostrarConfigResend, setMostrarConfigResend] = useState(false);
  const [resendInput, setResendInput] = useState(resendApiKey || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState(null);

  const solicitudActiva = solicitudes.find((s) => String(s.id) === String(selectedSolId));

  const sincronizarCamposSolicitud = (sol) => {
    if (!sol) return;
    const post = postulantes.find((p) => String(p.id) === String(sol.postulanteId));
    if (sol.fechaHoraCita) setFechaHoraCita(sol.fechaHoraCita);
    if (sol.duracionMinutos) setDuracionMinutos(sol.duracionMinutos);
    if (sol.modalidadCita) setModalidadCita(sol.modalidadCita);
    if (sol.enlaceMeetUbicacion) setEnlaceMeetUbicacion(sol.enlaceMeetUbicacion);
    setEmailDestinatario(sol.email || post?.email || '');
  };

  // Sincroniza la selección cuando cambian el parámetro de URL o las solicitudes cargadas desde Oracle
  useEffect(() => {
    const paramId = searchParams.get('solicitudId');
    const existeActual = solicitudes.some((s) => String(s.id) === String(selectedSolId));
    const objetivoId =
      paramId && solicitudes.some((s) => String(s.id) === String(paramId))
        ? paramId
        : existeActual
          ? selectedSolId
          : (solicitudes[0]?.id ?? '');

    if (objetivoId && String(objetivoId) !== String(selectedSolId)) {
      setSelectedSolId(objetivoId);
    }
    const sol = solicitudes.find((s) => String(s.id) === String(objetivoId));
    if (sol && (!emailDestinatario || paramId)) {
      sincronizarCamposSolicitud(sol);
    }
  }, [solicitudes, searchParams]);

  const onSelectSolicitud = (nuevoId) => {
    setSelectedSolId(nuevoId);
    const sol = solicitudes.find((s) => String(s.id) === String(nuevoId));
    sincronizarCamposSolicitud(sol);
  };

  const guardarResendKey = (e) => {
    e.preventDefault();
    setResendApiKey(resendInput);
    setFeedbackBanner({
      tipo: 'exito',
      texto: 'API Key de Resend guardada correctamente para el despacho de citaciones.',
    });
  };

  const handleConfirmarAgenda = async (e) => {
    e.preventDefault();
    if (!solicitudActiva) return;

    setIsSubmitting(true);
    setFeedbackBanner(null);

    const resultado = await handleAgendarCita(
      solicitudActiva.id,
      {
        fechaHoraCita,
        duracionMinutos: Number(duracionMinutos) || 45,
        modalidadCita,
        enlaceMeetUbicacion,
        notasCandidato,
        emailDestinatario: emailDestinatario,
      },
      resendInput || resendApiKey
    );

    setIsSubmitting(false);

    if (resultado.ok) {
      setFeedbackBanner({
        tipo: 'exito',
        texto: resultado.mensaje,
        googleCalendarUrl: resultado.solicitud?.googleCalendarUrl,
      });
    } else {
      setFeedbackBanner({
        tipo: 'error',
        texto: resultado.mensaje || 'No se pudo agendar la cita. Revisa los datos e intenta nuevamente.',
      });
    }
  };

  const citasAgendadas = solicitudes.filter(
    (s) => (s.estado || '').toLowerCase() === 'agendado' || Boolean(s.fechaHoraCita)
  );

  return (
    <div className="space-y-5">
      {/* 1. ENCABEZADO Y CONFIGURACIÓN RESEND */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Agenda de Entrevistas (Google Calendar + Resend)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Programa citas psicolaborales, sincroniza con Google Calendar y envía citaciones por correo vía Resend.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMostrarConfigResend((prev) => !prev)}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3 py-2 rounded-md transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-teal-600" />
            <span>{resendApiKey ? 'Resend API Configurada' : 'Configurar Resend Key'}</span>
          </button>
        </div>
      </div>

      {/* PANEL DESPLEGABLE RESEND API KEY */}
      {mostrarConfigResend && (
        <div className="bg-gradient-to-r from-slate-900 to-[#0b1329] text-white rounded-xl p-4 shadow-sm border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-teal-300">
              <Mail className="w-4 h-4" />
              <span>Configuración de Resend API (Envío de Correos de Citación)</span>
            </div>
            <button
              type="button"
              onClick={() => setMostrarConfigResend(false)}
              className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              Cerrar
            </button>
          </div>

          <form onSubmit={guardarResendKey} className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="resend-api-key-input"
              type="password"
              value={resendInput}
              onChange={(e) => setResendInput(e.target.value)}
              placeholder="Pega aquí tu RESEND_API_KEY (ej. re_123456789...)"
              className="flex-1 px-3 py-2 rounded-md bg-slate-800/90 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-teal-400"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Guardar Resend Key</span>
            </button>
          </form>
        </div>
      )}

      {/* BANNER DE CONFIRMACIÓN O ERROR */}
      {feedbackBanner && (
        <div
          className={`rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border ${
            feedbackBanner.tipo === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedbackBanner.tipo === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span className="font-semibold">{feedbackBanner.texto}</span>
          </div>
          {feedbackBanner.googleCalendarUrl && (
            <a
              href={feedbackBanner.googleCalendarUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors shrink-0"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Abrir Evento en Google Calendar</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {/* 2. GRILLA DE 2 COLUMNAS: FORMULARIO + CITAS PROGRAMADAS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* COLUMNA IZQUIERDA (5 cols): Programar Cita */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900 mb-1">
            <Calendar className="w-4 h-4 text-teal-600" />
            <span>Programar Nueva Cita</span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Selecciona una solicitud, define el bloque horario y notifica al postulante por correo.
          </p>

          <form onSubmit={handleConfirmarAgenda} className="space-y-4 text-xs">
            <div>
              <label
                htmlFor="agenda-solicitud"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Solicitud / Candidato a Citar *
              </label>
              <select
                id="agenda-solicitud"
                required
                value={selectedSolId}
                onChange={(e) => onSelectSolicitud(e.target.value)}
                className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
              >
                {solicitudes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} — {s.nombre} ({s.cargo}) [{s.estado}]
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="agenda-fecha-hora"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Fecha y Hora de Inicio *
                </label>
                <input
                  id="agenda-fecha-hora"
                  type="datetime-local"
                  required
                  value={fechaHoraCita}
                  onChange={(e) => setFechaHoraCita(e.target.value)}
                  className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="agenda-duracion"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Duración Estimada *
                </label>
                <select
                  id="agenda-duracion"
                  value={duracionMinutos}
                  onChange={(e) => setDuracionMinutos(Number(e.target.value))}
                  className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
                >
                  <option value={30}>30 minutos</option>
                  <option value={45}>45 minutos (Estándar)</option>
                  <option value={60}>60 minutos</option>
                  <option value={90}>90 minutos (Batería completa)</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="agenda-modalidad"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Modalidad de Entrevista *
              </label>
              <select
                id="agenda-modalidad"
                value={modalidadCita}
                onChange={(e) => setModalidadCita(e.target.value)}
                className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
              >
                {MODALIDADES.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="agenda-enlace"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Enlace de Videollamada (Meet) o Sala *
              </label>
              <input
                id="agenda-enlace"
                type="text"
                required
                value={enlaceMeetUbicacion}
                onChange={(e) => setEnlaceMeetUbicacion(e.target.value)}
                placeholder="https://meet.google.com/... o Sala 2 Planta Puerto Montt"
                className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label
                htmlFor="agenda-email"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Correo del Candidato (Destinatario Resend) *
              </label>
              <input
                id="agenda-email"
                type="email"
                required
                value={emailDestinatario}
                onChange={(e) => setEmailDestinatario(e.target.value)}
                placeholder="candidato@ejemplo.com"
                className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label
                htmlFor="agenda-notas"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Instrucciones para el Correo y Google Calendar
              </label>
              <textarea
                id="agenda-notas"
                rows={3}
                value={notasCandidato}
                onChange={(e) => setNotasCandidato(e.target.value)}
                className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !solicitudActiva || esJefatura}
              className="w-full inline-flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs py-2.5 px-4 rounded-md transition-colors shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>
                {isSubmitting
                  ? 'Agendando y enviando correo...'
                  : solicitudActiva?.fechaHoraCita
                    ? 'Reprogramar Cita y Reenviar Correo (Resend)'
                    : 'Agendar en Google Calendar y Enviar Correo (Resend)'}
              </span>
            </button>
            {solicitudActiva?.googleEventId && (
              <p className="text-[10px] text-slate-500 text-center">
                ID Evento Calendar: <span className="font-mono font-semibold">{solicitudActiva.googleEventId}</span>
              </p>
            )}
          </form>
        </div>

        {/* COLUMNA DERECHA (7 cols): Listado de Citas Programadas */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <div className="font-bold text-sm text-slate-900">
                Calendario de Entrevistas Programadas ({citasAgendadas.length})
              </div>
              <div className="text-xs text-slate-500">
                Haz clic en &ldquo;Abrir en Google Calendar&rdquo; para sincronizar con tu calendario corporativo.
              </div>
            </div>
          </div>

          {citasAgendadas.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs">
              Aún no hay citas con horario asignado. Utiliza el formulario de la izquierda para agendar la primera entrevista.
            </div>
          ) : (
            <div className="space-y-3">
              {citasAgendadas.map((cita) => {
                const gcalUrl =
                  cita.googleCalendarUrl ||
                  generarGoogleCalendarUrl({
                    nombreCandidato: cita.nombre,
                    cargo: cita.cargo,
                    evaluador: cita.responsable,
                    fechaHoraCita: cita.fechaHoraCita,
                    duracionMinutos: cita.duracionMinutos || 45,
                    modalidadCita: cita.modalidadCita || 'Online (Google Meet)',
                    enlaceMeetUbicacion: cita.enlaceMeetUbicacion || '',
                    notasCandidato: cita.comentarios || '',
                  });

                return (
                  <div
                    key={cita.id}
                    className="border border-slate-200 rounded-xl p-4 hover:border-teal-300 transition-colors bg-slate-50/50 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-900">
                            {cita.nombre}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold text-[10px]">
                            {cita.id}
                          </span>
                          <StatusBadge estado={cita.estado} />
                        </div>
                        <div className="text-xs text-teal-700 font-semibold mt-0.5">
                          {cita.cargo} • {cita.familia}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={gcalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-violet-600 hover:bg-violet-700 text-white font-semibold text-[11px] transition-colors shadow-xs"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Google Calendar</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>

                        <Link
                          to={`/solicitudes/${cita.id}`}
                          onClick={() => setSelectedSolicitudId(cita.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-medium text-[11px] transition-colors"
                        >
                          <FileCheck className="w-3.5 h-3.5 text-slate-500" />
                          <span>Evaluar</span>
                        </Link>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-[11px] text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                        <span className="font-semibold text-slate-800">
                          {formatearFechaHoraCita(cita.fechaHoraCita)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {cita.modalidadCita?.toLowerCase().includes('online') ? (
                          <Video className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        )}
                        <span className="truncate">{cita.modalidadCita || 'Online (Google Meet)'}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>
                          {cita.correoNotificado
                            ? 'Correo enviado (Resend)'
                            : 'Notificación lista'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AgendaCitasView;
