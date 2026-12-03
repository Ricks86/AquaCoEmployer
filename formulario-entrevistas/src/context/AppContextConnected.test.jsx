import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AppProvider, useApp } from './AppContext';

describe('AppContext - Modo Conectado con Backend', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'aquachile_usuario_rrhh',
      JSON.stringify({ id: 1, nombre: 'Valeria', email: 'valeria@aquachile.com', token: 'jwt.tok' })
    );
    vi.restoreAllMocks();
    globalThis.alert = vi.fn();
    globalThis.open = vi.fn();
  });

  const wrapper = ({ children }) => <AppProvider>{children}</AppProvider>;

  test('ejecuta crear solicitud, guardar evaluación, agendar cita, postular y analizar IA', async () => {
    globalThis.fetch = vi.fn(async (url, opts) => {
      const u = String(url);
      if (u.endsWith('/api/postulantes') && (!opts || opts.method !== 'POST')) {
        return {
          ok: true,
          json: async () => [{ id: '1', nombre: 'Camila', email: 'cam@ej.cl', cargo: 'Dev', familia: 'TI', cv: 'cv.pdf' }],
        };
      }
      if (u.endsWith('/api/solicitudes') && (!opts || opts.method !== 'POST')) {
        return {
          ok: true,
          json: async () => [{ id: 'SOL-1', postulanteId: '1', nombre: 'Camila', cargo: 'Dev', familia: 'TI', estado: 'Por agendar' }],
        };
      }
      if (u.endsWith('/api/solicitudes') && opts?.method === 'POST') {
        return {
          ok: true,
          json: async () => ({ id: 'SOL-2', postulanteId: '1', nombre: 'Camila', cargo: 'Dev', estado: 'Por agendar' }),
        };
      }
      if (u.includes('/agendar')) {
        return {
          ok: true,
          json: async () => ({ id: 'SOL-1', estado: 'Agendado', mensajeNotificacion: 'Agendado OK' }),
        };
      }
      if (u.includes('/api/solicitudes/SOL-1') && opts?.method === 'PUT') {
        return {
          ok: true,
          json: async () => ({ id: 'SOL-1', estado: 'Aprobado', mensajeNotificacion: 'Dictamen OK' }),
        };
      }
      if (u.endsWith('/api/postulantes') && opts?.method === 'POST') {
        return {
          ok: true,
          json: async () => ({ id: '2', nombre: 'Nuevo', email: 'n@ej.cl', cargo: 'Dev', puntajeIa: 90, resumenIa: 'Bien' }),
        };
      }
      if (u.includes('/analizar-ia')) {
        return {
          ok: true,
          json: async () => ({ id: '1', puntajeIa: 88, resumenIa: 'Ajuste alto' }),
        };
      }
      if (u.includes('/respuestas') || u.includes('/transcripcion')) {
        return { ok: true, json: async () => ({ id: 'r1' }) };
      }
      return { ok: true, json: async () => ({}) };
    });

    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.backendStatus.connected).toBe(true));

    await act(async () => {
      const okSol = await result.current.handleCreateSolicitud({
        postulanteId: '1',
        responsable: 'Psic. Valeria Lagos',
        observaciones: 'Obs',
      });
      expect(okSol).toBe(true);

      const okEval = await result.current.handleSaveEvaluacion('SOL-1', {
        estado: 'Aprobado',
        comentarios: 'Apto',
        notificarCandidato: true,
      });
      expect(okEval).toBe(true);

      const ag = await result.current.handleAgendarCita('SOL-1', {
        fechaHoraCita: '2026-12-20T10:00',
        duracionMinutos: 45,
      });
      expect(ag.ok).toBe(true);

      const postOk = await result.current.handlePortalPostulacion({
        nombre: 'Nuevo',
        email: 'n@ej.cl',
        tel: '123',
        cargo: 'Dev',
        familia: 'TI',
        observaciones: 'Obs',
      });
      expect(postOk).toBe(true);

      await result.current.handleAnalizarTodosIa('AIzaKey', vi.fn());
      await result.current.handleSubirRespuestaEntrevista({
        entrevistaId: 'SOL-1',
        postulanteId: '1',
        textoPregunta: 'P1',
        transcripcionFragmento: 'R1',
        puntaje: 0.9,
        observaciones: 'Bien',
      });
      await result.current.handleGuardarTranscripcionCompleta('SOL-1', 'Texto');
      result.current.handleDescargarCv('1');
    });

    // Probar respuesta HTTP 400 al agendar cita
    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({ message: 'Fecha inválida' }),
    });
    await act(async () => {
      const errAg = await result.current.handleAgendarCita('SOL-1', { fechaHoraCita: '' });
      expect(errAg.ok).toBe(false);
    });

    expect(globalThis.open).toHaveBeenCalled();
  });
});
