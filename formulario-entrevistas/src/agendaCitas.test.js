import { describe, test, expect } from 'vitest';
import {
  formatearFechaHoraCita,
  convertirAGoogleCalendarDates,
  generarGoogleCalendarUrl,
} from './agendaCitas';

describe('agendaCitas - Integración Google Calendar y Formateo de Citas', () => {
  test('formatearFechaHoraCita convierte fecha ISO en formato legible DD/MM/YYYY a las HH:mm hrs', () => {
    expect(formatearFechaHoraCita('2026-11-20T10:30')).toBe('20/11/2026 a las 10:30 hrs');
    expect(formatearFechaHoraCita('2026-12-05T15:00:00')).toBe('05/12/2026 a las 15:00 hrs');
    expect(formatearFechaHoraCita('')).toBe('Sin horario definido');
    expect(formatearFechaHoraCita(null)).toBe('Sin horario definido');
  });

  test('convertirAGoogleCalendarDates calcula correctamente el rango de inicio y término según la duración', () => {
    expect(convertirAGoogleCalendarDates('2026-11-20T10:00', 45)).toBe(
      '20261120T100000/20261120T104500'
    );
    expect(convertirAGoogleCalendarDates('2026-11-20T14:30', 60)).toBe(
      '20261120T143000/20261120T153000'
    );
    expect(convertirAGoogleCalendarDates('invalido', 45)).toBe('');
  });

  test('generarGoogleCalendarUrl construye un enlace válido de Google Calendar con candidato, cargo y zona horaria', () => {
    const url = generarGoogleCalendarUrl({
      nombreCandidato: 'Camila Morales',
      cargo: 'Desarrollador Full Stack Senior',
      evaluador: 'Psic. Valeria Lagos',
      fechaHoraCita: '2026-11-22T11:00',
      duracionMinutos: 45,
      modalidadCita: 'Online (Google Meet)',
      enlaceMeetUbicacion: 'https://meet.google.com/abc-defg-hij',
      notasCandidato: 'Conectarse 5 minutos antes.',
    });

    expect(url).toContain('https://calendar.google.com/calendar/render?');
    expect(url).toContain('action=TEMPLATE');
    expect(url).toContain('20261122T110000%2F20261122T114500');
    expect(url).toContain('Camila+Morales');
    expect(url).toContain('America%2FSantiago');
  });
});
