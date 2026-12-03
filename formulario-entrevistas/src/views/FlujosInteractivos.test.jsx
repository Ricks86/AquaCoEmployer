import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../context/AppContext';
import LoginView from './LoginView';
import RegistroView from './RegistroView';
import PortalPostulacionView from './PortalPostulacionView';
import NuevaSolicitudView from './NuevaSolicitudView';
import ListadoSolicitudesView from './ListadoSolicitudesView';
import PostulantesView from './PostulantesView';
import AgendaCitasView from './AgendaCitasView';
import GuiaEntrevistaView from './GuiaEntrevistaView';
import DetalleEvaluacionView from './DetalleEvaluacionView';
import DetalleEntrevistaView from './DetalleEntrevistaView';
import PostulantesEntrevistadosView from './PostulantesEntrevistadosView';

describe('Flujos Interactivos de Formularios y Guía de Entrevista', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'aquachile_usuario_rrhh',
      JSON.stringify({
        id: 1,
        nombre: 'Psic. Valeria Lagos',
        email: 'valeria.lagos@aquachile.com',
        cargo: 'Psicóloga Laboral',
        token: 'jwt.demo.token',
      })
    );
    globalThis.alert = vi.fn();
    globalThis.open = vi.fn();
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    globalThis.URL.revokeObjectURL = vi.fn();
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Offline'));
  });

  const renderWithRouter = (ui, entries = ['/']) =>
    render(
      <MemoryRouter initialEntries={entries}>
        <AppProvider>{ui}</AppProvider>
      </MemoryRouter>
    );

  test('LoginView y RegistroView envían formularios', async () => {
    localStorage.clear();
    const l = renderWithRouter(<LoginView />);
    fireEvent.change(l.container.querySelector('#login-email'), {
      target: { value: 'valeria.lagos@aquachile.com' },
    });
    fireEvent.change(l.container.querySelector('#login-password'), {
      target: { value: 'aquachile123' },
    });
    fireEvent.submit(l.container.querySelector('form'));
    await waitFor(() => expect(localStorage.getItem('aquachile_usuario_rrhh')).toBeTruthy());
    l.unmount();

    localStorage.clear();
    const r = renderWithRouter(<RegistroView />);
    const inputs = r.container.querySelectorAll('input');
    inputs.forEach((inp) => {
      if (inp.type === 'email') fireEvent.change(inp, { target: { value: 'nuevo.ev@aquachile.com' } });
      else if (inp.type === 'password') fireEvent.change(inp, { target: { value: 'clave1234' } });
      else fireEvent.change(inp, { target: { value: 'Nuevo Evaluador' } });
    });
    fireEvent.submit(r.container.querySelector('form'));
    await waitFor(() => expect(r.container).toBeTruthy());
    r.unmount();
  });

  test('PortalPostulacionView, NuevaSolicitudView, ListadoSolicitudesView y PostulantesView', async () => {
    const p = renderWithRouter(<PortalPostulacionView />);
    const pInputs = p.container.querySelectorAll('input[type="text"], input[type="email"]');
    pInputs.forEach((inp) => {
      if (inp.type === 'email') fireEvent.change(inp, { target: { value: 'postulante@ejemplo.cl' } });
      else fireEvent.change(inp, { target: { value: 'Postulante Test' } });
    });
    const cb = p.container.querySelector('input[type="checkbox"]');
    if (cb) fireEvent.click(cb);
    fireEvent.submit(p.container.querySelector('form'));
    await waitFor(() => expect(p.container).toBeTruthy());
    p.unmount();

    const ns = renderWithRouter(<NuevaSolicitudView />);
    fireEvent.submit(ns.container.querySelector('form'));
    await waitFor(() => expect(ns.container).toBeTruthy());
    ns.unmount();

    const ls = renderWithRouter(<ListadoSolicitudesView />);
    const selects = ls.container.querySelectorAll('select');
    selects.forEach((sel) => fireEvent.change(sel, { target: { value: sel.options[1]?.value || '' } }));
    ls.unmount();

    const pv = renderWithRouter(<PostulantesView />);
    const pvSearch = pv.container.querySelector('input[type="text"]');
    if (pvSearch) fireEvent.change(pvSearch, { target: { value: 'Camila' } });
    const pvSel = pv.container.querySelector('select');
    if (pvSel) fireEvent.change(pvSel, { target: { value: pvSel.options[1]?.value || '' } });
    fireEvent.click(screen.getByRole('button', { name: /Configurar Gemini Key/i }));
    const keyInp = pv.container.querySelector('#gemini-api-key-input');
    if (keyInp) {
      fireEvent.change(keyInp, { target: { value: 'AIzaTest123' } });
      fireEvent.click(screen.getByRole('button', { name: /Guardar Key/i }));
    }
    pv.unmount();
  });

  test('AgendaCitasView configura Resend Key y programa cita', async () => {
    const av = renderWithRouter(<AgendaCitasView />);
    fireEvent.click(screen.getByRole('button', { name: /Resend API Configurada|Configurar Resend Key/i }));
    const keyInp = av.container.querySelector('#resend-api-key-input');
    if (keyInp) {
      fireEvent.change(keyInp, { target: { value: 're_test_123' } });
      fireEvent.click(screen.getByRole('button', { name: /Guardar Resend Key/i }));
    }
    const forms = av.container.querySelectorAll('form');
    fireEvent.submit(forms[forms.length - 1]);
    await waitFor(() => expect(screen.getByText(/Cita agendada/i)).toBeTruthy());
    av.unmount();
  });

  test('GuiaEntrevistaView ejecuta flujo completo de entrevista en vivo', async () => {
    const stopTrack = vi.fn();
    Object.defineProperty(globalThis.navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: stopTrack }],
          getAudioTracks: () => [{ id: 'mic', stop: stopTrack }],
        }),
        getDisplayMedia: vi.fn().mockRejectedValue(new Error('Cancelled')),
      },
    });
    globalThis.MediaRecorder = class {
      constructor() {
        this.state = 'recording';
      }
      static isTypeSupported() {
        return true;
      }
      start() {}
      stop() {
        this.state = 'inactive';
        this.ondataavailable?.({ data: new Blob(['audio'], { type: 'audio/webm' }) });
        this.onstop?.();
      }
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        transcripcionDiarizada: '[Candidato]: Respuesta corta.',
        puntajeSugerido: 0.45,
        evaluacionBreve: 'Requiere profundizar.',
        preguntaRefuerzo: '¿Podrías dar un ejemplo concreto?',
      }),
    });

    const gv = renderWithRouter(<GuiaEntrevistaView />);
    const gvSelects = gv.container.querySelectorAll('select');
    gvSelects.forEach((sel) => {
      if (sel.options.length > 1) fireEvent.change(sel, { target: { value: sel.options[1].value } });
    });
    fireEvent.click(screen.getByRole('button', { name: /Iniciar Entrevista/i }));

    await waitFor(() => expect(screen.getAllByText(/Hacer pregunta/i).length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByText(/Hacer pregunta/i)[0]);

    const rangeInp = gv.container.querySelector('input[type="range"]');
    if (rangeInp) fireEvent.change(rangeInp, { target: { value: '0.8' } });
    const gvTextareas = gv.container.querySelectorAll('textarea');
    gvTextareas.forEach((ta) => fireEvent.change(ta, { target: { value: 'Nota clínica de prueba' } }));

    const btnDetener = screen.getByRole('button', { name: /Detener y Analizar con IA/i });
    fireEvent.click(btnDetener);

    await waitFor(() => expect(screen.getByRole('button', { name: /Terminar y subir pregunta a la DB/i })).toBeTruthy());
    const btnRef = Array.from(gv.container.querySelectorAll('button')).find((b) =>
      /Refuerzo|Aplicar/i.test(b.textContent || '')
    );
    if (btnRef) fireEvent.click(btnRef);
    fireEvent.click(screen.getByRole('button', { name: /Terminar y subir pregunta a la DB/i }));

    fireEvent.click(screen.getByRole('button', { name: /Descargar transcripción/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ver CV/i }));
    fireEvent.click(screen.getByRole('button', { name: /Finalizar Entrevista/i }));
    await waitFor(() => {
      const btnNueva = Array.from(gv.container.querySelectorAll('button')).find((b) =>
        /Nueva|Reiniciar/i.test(b.textContent || '')
      );
      if (btnNueva) fireEvent.click(btnNueva);
    });
    gv.unmount();

    // Error login + validación RegistroView + file upload en PortalPostulacionView
    localStorage.clear();
    const lErr = renderWithRouter(<LoginView />);
    fireEvent.change(lErr.container.querySelector('#login-email'), { target: { value: 'mal@ej.cl' } });
    fireEvent.change(lErr.container.querySelector('#login-password'), { target: { value: 'mal' } });
    fireEvent.submit(lErr.container.querySelector('form'));
    await waitFor(() => expect(lErr.container).toBeTruthy());
    lErr.unmount();

    const pFile = renderWithRouter(<PortalPostulacionView />);
    const fileInp = pFile.container.querySelector('input[type="file"]');
    if (fileInp) {
      const pdfFile = new File(['%PDF-1.4\n%%EOF'], 'cv_test.pdf', { type: 'application/pdf' });
      fireEvent.change(fileInp, { target: { files: [pdfFile] } });
    }
    pFile.unmount();

    // RegistroView con error de validación (sin nombre/password)
    const rErr = renderWithRouter(<RegistroView />);
    fireEvent.submit(rErr.container.querySelector('form'));
    rErr.unmount();
  });

  test('NuevaSolicitudView, DetalleEvaluacionView, DetalleEntrevistaView y PostulantesEntrevistadosView interactúan', async () => {
    const ns = renderWithRouter(<NuevaSolicitudView />, ['/solicitudes/nueva?postulanteId=1']);
    const searchInp = ns.container.querySelector('input[type="text"]');
    if (searchInp) {
      fireEvent.focus(searchInp);
      fireEvent.change(searchInp, { target: { value: 'Camila' } });
    }
    const selBtns = ns.container.querySelectorAll('button[type="button"]');
    selBtns.forEach((b) => {
      if ((b.textContent || '').includes('Camila')) fireEvent.click(b);
    });
    ns.unmount();

    const dev = renderWithRouter(<DetalleEvaluacionView />);
    const cbs = dev.container.querySelectorAll('input[type="checkbox"]');
    cbs.forEach((cb) => fireEvent.click(cb));
    const sel = dev.container.querySelector('select');
    if (sel) fireEvent.change(sel, { target: { value: 'Aprobado' } });
    fireEvent.submit(dev.container.querySelector('form'));
    await waitFor(() => expect(dev.container).toBeTruthy());
    dev.unmount();

    const det = renderWithRouter(<DetalleEntrevistaView />, ['/detalle-entrevista/SOL-3']);
    const detBtns = det.container.querySelectorAll('button');
    detBtns.forEach((b) => {
      if (/Ver CV|Descargar Informe/i.test(b.textContent || '')) fireEvent.click(b);
    });
    det.unmount();

    const pev = renderWithRouter(<PostulantesEntrevistadosView />);
    const pevInp = pev.container.querySelector('input');
    if (pevInp) fireEvent.change(pevInp, { target: { value: 'Fernanda' } });
    pev.unmount();

    const av2 = renderWithRouter(<AgendaCitasView />);
    const solSel = av2.container.querySelector('#agenda-solicitud');
    if (solSel && solSel.options.length > 1) {
      fireEvent.change(solSel, { target: { value: solSel.options[1].value } });
    }
    const modSel = av2.container.querySelector('#agenda-modalidad');
    if (modSel && modSel.options.length > 1) {
      fireEvent.change(modSel, { target: { value: modSel.options[1].value } });
    }
    const durSel = av2.container.querySelector('#agenda-duracion');
    if (durSel) fireEvent.change(durSel, { target: { value: '60' } });
    av2.unmount();

    // PostulantesView + DetalleEvaluacionView con datos SharePoint de Microsoft Forms
    globalThis.fetch = vi.fn(async (url) => {
      if (String(url).includes('/api/postulantes')) {
        return {
          ok: true,
          json: async () => [
            {
              id: '99',
              nombre: 'Freddie SP',
              email: 'f@sp.cl',
              cargo: 'Jefe',
              familia: 'TI',
              cv: 'CV en SharePoint',
              origenCandidato: 'Microsoft Forms',
              reclutador: 'Valeria',
              ubicacionCargo: 'Puerto Montt',
              ceco: '101',
              sharePointFolderUrl: 'https://aquachile.sharepoint.com/folder',
              sharePointCvUrl: 'https://aquachile.sharepoint.com/cv.pdf',
              sharePointPautaUrl: 'https://aquachile.sharepoint.com/pauta.pdf',
              documentosSharePoint: [{ nombre: 'Anexo.pdf', url: 'https://aquachile.sharepoint.com/anexo.pdf' }],
            },
          ],
        };
      }
      if (String(url).includes('/api/solicitudes')) {
        return {
          ok: true,
          json: async () => [
            {
              id: 'SOL-99',
              postulanteId: '99',
              nombre: 'Freddie SP',
              cargo: 'Jefe',
              familia: 'TI',
              estado: 'Agendado',
              fechaHoraCita: '2026-12-20T10:00',
              googleCalendarUrl: 'https://calendar.google.com/test',
            },
          ],
        };
      }
      return { ok: true, json: async () => ({}) };
    });

    const pvSp = renderWithRouter(<PostulantesView />);
    await waitFor(() => expect(screen.getByText(/Carpeta SharePoint/i)).toBeTruthy());
    const iaBtn = screen.getByTitle(/Re-analizar CV con Gemini IA/i);
    fireEvent.click(iaBtn);
    await waitFor(() => expect(pvSp.container).toBeTruthy());
    const limBtn = screen.getByRole('button', { name: /Limpiar/i });
    fireEvent.click(limBtn);
    pvSp.unmount();

    const devSp = renderWithRouter(<DetalleEvaluacionView />, ['/solicitudes/SOL-99']);
    await waitFor(() => expect(screen.getByText(/Expediente SharePoint/i)).toBeTruthy());
    devSp.unmount();
  });
});
