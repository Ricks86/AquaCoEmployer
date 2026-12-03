import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AppProvider, useApp } from './AppContext';

describe('AppContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    globalThis.alert = vi.fn();
    globalThis.open = vi.fn();
  });

  const wrapper = ({ children }) => <AppProvider>{children}</AppProvider>;

  test('carga datos desde backend, soporta login/registro/logout y JWT', async () => {
    globalThis.fetch = vi.fn(async (url) => {
      if (String(url).includes('/api/postulantes')) {
        return {
          ok: true,
          json: async () => [
            { id: '10', nombre: 'Ana', email: 'ana@ej.cl', cargo: 'Dev', familia: 'TI', sharePointCvUrl: 'https://x.sharepoint.com/cv.pdf' },
          ],
        };
      }
      if (String(url).includes('/api/solicitudes')) {
        return {
          ok: true,
          json: async () => [
            { id: 'SOL-10', postulanteId: '10', nombre: 'Ana', cargo: 'Dev', familia: 'TI', estado: 'Por agendar' },
          ],
        };
      }
      if (String(url).includes('/api/auth/login')) {
        return {
          ok: true,
          json: async () => ({ id: 1, nombre: 'Valeria', email: 'valeria@aquachile.com', cargo: 'Psicóloga', token: 'jwt.123.abc' }),
        };
      }
      if (String(url).includes('/api/auth/registro')) {
        return {
          ok: true,
          json: async () => ({ id: 2, nombre: 'Nueva', email: 'nueva@aquachile.com', cargo: 'RRHH', token: 'jwt.456.def' }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    const { result } = renderHook(() => useApp(), { wrapper });

    await waitFor(() => expect(result.current.backendStatus.connected).toBe(true));
    expect(result.current.postulantes).toHaveLength(1);

    let loginRes;
    await act(async () => {
      loginRes = await result.current.handleLogin('valeria@aquachile.com', 'aquachile123');
    });
    expect(loginRes.ok).toBe(true);
    expect(result.current.usuarioActual.token).toBe('jwt.123.abc');

    let regRes;
    await act(async () => {
      regRes = await result.current.handleRegistro({
        nombre: 'Nueva',
        email: 'nueva@aquachile.com',
        cargo: 'RRHH',
        password: '123',
      });
    });
    expect(regRes.ok).toBe(true);

    act(() => {
      result.current.setGeminiApiKey('AIzaKey');
      result.current.setResendApiKey('re_Key');
      result.current.handleDescargarCv('10');
      result.current.handleLogout();
    });
    expect(globalThis.open).toHaveBeenCalledWith('https://x.sharepoint.com/cv.pdf', '_blank', 'noopener,noreferrer');
    expect(result.current.usuarioActual).toBeNull();
  });

  test('operaciones offline y fallback de login/agenda/evaluación', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network down'));

    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.backendStatus.checking).toBe(false));
    expect(result.current.backendStatus.connected).toBe(false);

    // Login local fallback
    let loginLocal;
    await act(async () => {
      loginLocal = await result.current.handleLogin('valeria.lagos@aquachile.com', 'aquachile123');
    });
    expect(loginLocal.ok).toBe(true);

    // Agendar cita en modo offline
    let agRes;
    await act(async () => {
      agRes = await result.current.handleAgendarCita('SOL-1', {
        fechaHoraCita: '2026-12-20T10:30',
        duracionMinutos: 45,
        modalidadCita: 'Online (Google Meet)',
        enlaceMeetUbicacion: 'https://meet.google.com/abc',
        emailDestinatario: 'camila@ejemplo.com',
      });
    });
    expect(agRes.ok).toBe(true);
    expect(agRes.solicitud.estado).toBe('Agendado');

    // Crear solicitud, guardar evaluación y finalizar entrevista
    await act(async () => {
      await result.current.handleCreateSolicitud({
        postulanteId: '1',
        responsable: 'Psic. Valeria Lagos',
        observaciones: 'Obs',
      });
      await result.current.handleSaveEvaluacion('SOL-1', {
        estado: 'Aprobado',
        comentarios: 'Apto',
        notificarCandidato: true,
      });
      await result.current.handleSubirRespuestaEntrevista({
        entrevistaId: 'SOL-1',
        postulanteId: '1',
        textoPregunta: 'P1',
        transcripcionFragmento: 'R1',
        puntaje: 0.9,
        observaciones: 'Bien',
      });
      await result.current.handleGuardarTranscripcionCompleta('SOL-1', 'Transcripcion final');
      await result.current.handlePortalPostulacion({
        nombre: 'Postulante Nuevo',
        email: 'nuevo@ej.cl',
        tel: '+56911112222',
        cargo: 'Supervisor',
        familia: 'Operaciones',
        observaciones: 'Obs',
      });
    });
    expect(result.current.transcripcionesPorEntrevista['SOL-1']).toBe('Transcripcion final');
  });
});
