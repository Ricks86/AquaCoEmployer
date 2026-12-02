/**
 * MÓDULO: agendaCitas.js
 *
 * Utilidades puras para formateo de fechas de entrevistas, cálculo de rangos horarios
 * y generación de enlaces oficiales de eventos para Google Calendar y correos Resend.
 */

const pad2 = (n) => String(n).padStart(2, '0');

/**
 * Formatea una cadena ISO de fecha y hora (ej. "2026-11-20T10:30") en un formato legible en español.
 *
 * @param {string} fechaHoraIso
 * @returns {string} Ej. "20/11/2026 a las 10:30 hrs"
 */
export function formatearFechaHoraCita(fechaHoraIso) {
  if (!fechaHoraIso || typeof fechaHoraIso !== 'string' || !fechaHoraIso.includes('T')) {
    return 'Sin horario definido';
  }

  const [fechaParte, horaParte] = fechaHoraIso.trim().split('T');
  const segmentosFecha = fechaParte.split('-');
  if (segmentosFecha.length !== 3 || !horaParte) {
    return 'Sin horario definido';
  }

  const [anio, mes, dia] = segmentosFecha;
  const horaLimpia = horaParte.slice(0, 5);
  return `${dia}/${mes}/${anio} a las ${horaLimpia} hrs`;
}

/**
 * Convierte una fecha/hora ISO ("YYYY-MM-DDTHH:mm") y una duración en minutos
 * al formato requerido por Google Calendar ("YYYYMMDDTHHmmSS/YYYYMMDDTHHmmSS").
 *
 * @param {string} fechaHoraIso
 * @param {number} duracionMinutos
 * @returns {string}
 */
export function convertirAGoogleCalendarDates(fechaHoraIso, duracionMinutos = 45) {
  if (!fechaHoraIso || typeof fechaHoraIso !== 'string' || !fechaHoraIso.includes('T')) {
    return '';
  }

  const [fechaParte, horaParte] = fechaHoraIso.trim().split('T');
  const [anio, mes, dia] = fechaParte.split('-').map(Number);
  const [hora, minuto] = horaParte.slice(0, 5).split(':').map(Number);

  if (!anio || !mes || !dia || Number.isNaN(hora) || Number.isNaN(minuto)) {
    return '';
  }

  const duracion = Number(duracionMinutos) > 0 ? Number(duracionMinutos) : 45;
  const inicioDate = new Date(Date.UTC(anio, mes - 1, dia, hora, minuto, 0));
  const finDate = new Date(inicioDate.getTime() + duracion * 60 * 1000);

  const fmt = (d) =>
    `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T${pad2(
      d.getUTCHours()
    )}${pad2(d.getUTCMinutes())}00`;

  return `${fmt(inicioDate)}/${fmt(finDate)}`;
}

/**
 * Genera la URL oficial de Google Calendar para crear el evento de entrevista psicolaboral.
 *
 * @param {Object} params
 * @returns {string}
 */
export function generarGoogleCalendarUrl({
  nombreCandidato = 'Candidato',
  cargo = 'Proceso de Selección',
  evaluador = 'Psic. Valeria Lagos',
  fechaHoraCita = '',
  duracionMinutos = 45,
  modalidadCita = 'Online (Google Meet)',
  enlaceMeetUbicacion = '',
  notasCandidato = '',
} = {}) {
  const dates = convertirAGoogleCalendarDates(fechaHoraCita, duracionMinutos);
  const titulo = `Entrevista Psicolaboral AquaChile - ${nombreCandidato} (${cargo})`;
  const ubicacion = enlaceMeetUbicacion?.trim() ? enlaceMeetUbicacion.trim() : modalidadCita;

  const lineasDetalle = [
    'Evaluación Psicolaboral AquaChile',
    `Candidato: ${nombreCandidato}`,
    `Cargo Postulado: ${cargo}`,
    `Evaluador RRHH: ${evaluador}`,
    `Modalidad: ${modalidadCita}`,
  ];

  if (enlaceMeetUbicacion?.trim()) {
    lineasDetalle.push(`Enlace / Ubicación: ${enlaceMeetUbicacion.trim()}`);
  }
  if (notasCandidato?.trim()) {
    lineasDetalle.push('', `Indicaciones: ${notasCandidato.trim()}`);
  }

  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: titulo,
    dates,
    details: lineasDetalle.join('\n'),
    location: ubicacion,
    ctz: 'America/Santiago',
  });

  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}
