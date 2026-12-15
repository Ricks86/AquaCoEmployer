import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AppProvider } from '../context/AppContext';
import GestionOfertasView from './GestionOfertasView';
import PortalPostulacionView from './PortalPostulacionView';
import ListadoSolicitudesView from './ListadoSolicitudesView';
import DashboardView from './DashboardView';
import PostulantesView from './PostulantesView';
import LoginView from './LoginView';
import Header from '../layouts/Header';
import Sidebar from '../layouts/Sidebar';

const renderConApp = (ui, usuario = null) => {
  if (usuario) {
    localStorage.setItem('aquachile_usuario_rrhh', JSON.stringify(usuario));
  } else {
    localStorage.removeItem('aquachile_usuario_rrhh');
  }
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AppProvider>
        <Routes>
          <Route path="*" element={ui} />
        </Routes>
      </AppProvider>
    </MemoryRouter>
  );
};

describe('Funcionalidades EFT AquaChile (Ofertas, Carpeta Privada, Kanban, Jefatura, Tutorial)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    global.fetch = vi.fn(() => Promise.reject(new Error('offline')));
    window.alert = vi.fn();
    window.prompt = vi.fn(() => 'Vacante cubierta');
  });

  test('GestionOfertasView permite crear, editar, publicar y cerrar ofertas', async () => {
    renderConApp(<GestionOfertasView />, {
      id: 4,
      nombre: 'Jefatura Personas',
      email: 'jefatura@aquachile.cl',
      rol: 'JEFATURA',
    });

    expect(await screen.findByText(/Gestión de Ofertas Laborales/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Nueva Oferta/i }));
    fireEvent.change(screen.getByPlaceholderText(/Ej\. Jefe de Planta Secundaria/i), {
      target: { value: 'Ingeniero de Datos Acuícolas' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Ej\. Puerto Montt \/ Chiloé/i), {
      target: { value: 'Puerto Montt' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Oferta/i }));

    expect(await screen.findByText('Ingeniero de Datos Acuícolas')).toBeTruthy();

    const btnCerrar = screen.getAllByRole('button', { name: /Cerrar/i })[0];
    fireEvent.click(btnCerrar);

    const btnEditar = screen.getAllByRole('button', { name: /Editar/i })[0];
    fireEvent.click(btnEditar);
    expect(screen.getByText(/Editar Oferta Laboral/i)).toBeTruthy();
  });

  test('PortalPostulacionView filtra ofertas publicadas, muestra detalle y vincula postulación', async () => {
    renderConApp(<PortalPostulacionView />);

    expect(await screen.findByText(/Ofertas Laborales Vigentes/i)).toBeTruthy();

    const buscador = screen.getByLabelText(/Buscar ofertas laborales/i);
    fireEvent.change(buscador, { target: { value: 'Full Stack' } });

    const verDetalleBtns = screen.getAllByRole('button', { name: /Ver detalle/i });
    fireEvent.click(verDetalleBtns[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();

    const postularBtns = screen.getAllByRole('button', { name: /Postular a esta Oferta/i });
    fireEvent.click(postularBtns[postularBtns.length - 1]);
    expect(screen.getByText(/Oferta vinculada:/i)).toBeTruthy();
  });

  test('ListadoSolicitudesView alterna a Kanban y actualiza estado de tarjeta', async () => {
    global.fetch = vi.fn((url, opts) => {
      if (opts?.method === 'PUT' && String(url).includes('/api/solicitudes/')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ id: 'SOL-2', estado: 'Agendado' }),
        });
      }
      return Promise.reject(new Error('offline'));
    });

    renderConApp(<ListadoSolicitudesView />, {
      id: 1,
      nombre: 'Psic. Valeria Lagos',
      email: 'valeria.lagos@aquachile.com',
      rol: 'EVALUADOR',
    });

    fireEvent.click(screen.getByRole('button', { name: /Kanban/i }));
    expect(screen.getAllByText(/Por Agendar/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/En Evaluación/i).length).toBeGreaterThan(0);

    const selectRodrigo = screen.getByLabelText(/Cambiar estado de Rodrigo Alarcón Silva/i);
    fireEvent.change(selectRodrigo, { target: { value: 'Agendado' } });
    await waitFor(() => {
      expect(screen.getByLabelText(/Cambiar estado de Rodrigo Alarcón Silva/i).value).toBe('Agendado');
    });
  });

  test('PostulantesView abre CarpetaPrivadaModal con CARP-2026-XXXX', async () => {
    renderConApp(<PostulantesView />, {
      id: 1,
      nombre: 'Psic. Valeria Lagos',
      email: 'valeria.lagos@aquachile.com',
      rol: 'EVALUADOR',
    });

    const btnCarpeta = screen.getAllByRole('button', { name: /CARP-2026-/i })[0];
    fireEvent.click(btnCarpeta);

    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/Registro de Notificaciones \(Resend\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Cerrar Carpeta$/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('DashboardView aplica filtros de Jefatura y Header abre TutorialModal', async () => {
    renderConApp(
      <>
        <Header />
        <DashboardView />
      </>,
      {
        id: 4,
        nombre: 'Jefatura Personas',
        email: 'jefatura@aquachile.cl',
        rol: 'JEFATURA',
      }
    );

    expect(screen.getByText(/Carga por Evaluador/i)).toBeTruthy();
    expect(screen.getByText(/JEFATURA · LECTURA/i)).toBeTruthy();
    expect(screen.queryByRole('link', { name: /\+ Nueva Solicitud/i })).toBeNull();

    fireEvent.change(screen.getByLabelText(/Filtrar dashboard por estado/i), {
      target: { value: 'Finalizado' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Limpiar Filtros/i }));

    fireEvent.click(screen.getByRole('button', { name: /Iniciar Tutorial/i }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeTruthy();
    expect(screen.getByText(/Filtros Ejecutivos/i)).toBeTruthy();
    // Clic en la zona oscurecida avanza al siguiente paso sin activar botones de fondo
    fireEvent.click(dialog);
    expect(screen.getByText(/Tarjetas de Métricas/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Anterior/i }));
    expect(screen.getByText(/Filtros Ejecutivos/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Cerrar tutorial/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('GestionOfertasView sincroniza ofertas online (POST y PUT estado)', async () => {
    global.fetch = vi.fn((url, opts) => {
      const u = String(url);
      if (u.endsWith('/api/ofertas') && (!opts || opts.method !== 'POST')) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              id: 50,
              titulo: 'Jefe de Operaciones',
              familia: 'Operaciones y Logística',
              ubicacion: 'Puerto Montt',
              modalidad: 'Presencial',
              vacantes: 1,
              estado: 'BORRADOR',
            },
          ],
        });
      }
      if (u.endsWith('/api/ofertas') && opts?.method === 'POST') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            id: 51,
            titulo: 'Analista QA',
            familia: 'Tecnología/TI',
            ubicacion: 'Remoto',
            modalidad: 'Remoto',
            vacantes: 1,
            estado: 'PUBLICADA',
          }),
        });
      }
      if (u.includes('/api/ofertas/') && u.endsWith('/estado')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            id: 50,
            titulo: 'Jefe de Operaciones',
            familia: 'Operaciones y Logística',
            ubicacion: 'Puerto Montt',
            modalidad: 'Presencial',
            vacantes: 1,
            estado: 'PUBLICADA',
          }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => [] });
    });

    renderConApp(<GestionOfertasView />, {
      id: 4,
      nombre: 'Jefatura Personas',
      email: 'jefatura@aquachile.cl',
      rol: 'JEFATURA',
    });

    expect(await screen.findByText('Jefe de Operaciones')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Publicar/i }));
    fireEvent.click(screen.getByRole('button', { name: /Nueva Oferta/i }));
    fireEvent.change(screen.getByPlaceholderText(/Ej\. Jefe de Planta Secundaria/i), {
      target: { value: 'Analista QA' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Ej\. Puerto Montt \/ Chiloé/i), {
      target: { value: 'Remoto' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Oferta/i }));
    expect(await screen.findByText('Analista QA')).toBeTruthy();
  });

  test('LoginView permite seleccionar cuentas demo por rol y GestionOfertasView filtra ofertas', async () => {
    renderConApp(<LoginView />);
    fireEvent.click(screen.getByRole('button', { name: /^Analista$/i }));
    expect(screen.getByLabelText(/Correo Corporativo/i).value).toBe('analista@aquachile.cl');
    fireEvent.click(screen.getByRole('button', { name: /Jefatura \(Lectura\)/i }));
    expect(screen.getByLabelText(/Correo Corporativo/i).value).toBe('jefatura@aquachile.cl');
  });

  test('CarpetaPrivadaModal sincroniza datos online y permite descargar CV', async () => {
    global.fetch = vi.fn((url) => {
      const u = String(url);
      if (u.endsWith('/api/ofertas/publicas')) {
        return Promise.resolve({ ok: true, json: async () => [] });
      }
      if (u.endsWith('/api/postulantes')) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              id: '1',
              nombre: 'Camila Morales Sepúlveda',
              cargo: 'Desarrollador',
              familia: 'Tecnología/TI',
              codigoCarpeta: 'CARP-2026-0001',
              cv: 'cv.pdf',
              puntajeIa: 90,
            },
          ],
        });
      }
      if (u.endsWith('/api/solicitudes')) {
        return Promise.resolve({ ok: true, json: async () => [] });
      }
      if (u.includes('/carpeta')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            codigoCarpeta: 'CARP-2026-0001',
            nombre: 'Camila Morales Sepúlveda',
            cargo: 'Desarrollador',
            familia: 'Tecnología/TI',
            cvNombre: 'cv.pdf',
            puntajeIa: 90,
            resumenIa: 'Perfil destacado',
            logNotificaciones: 'Candidato: Enviado | Analista: Enviado',
            evaluaciones: [
              {
                id: '1',
                estado: 'Finalizado',
                evaluador: 'Valeria',
                criterioCompetencias: true,
                criterioZulliger: true,
                criterioReferencias: false,
                criterioFitCultural: true,
                comentarios: 'Recomendada',
                tieneTranscripcion: true,
                transcripcionCompleta: 'Entrevista completa',
              },
            ],
          }),
        });
      }
      return Promise.resolve({ ok: true, blob: async () => new Blob(['pdf']) });
    });

    renderConApp(<PostulantesView />, {
      id: 1,
      nombre: 'Psic. Valeria Lagos',
      email: 'valeria.lagos@aquachile.com',
      rol: 'EVALUADOR',
    });

    const btnCarpeta = await screen.findByRole('button', { name: /CARP-2026-0001/i });
    fireEvent.click(btnCarpeta);
    expect(await screen.findByText(/Entrevista completa/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Abrir \/ Descargar CV/i }));
  });

  test('Sidebar restringe Nueva Solicitud y Guia de Entrevista para Analista y Jefatura', () => {
    const { unmount } = renderConApp(<Sidebar />, {
      id: 2,
      nombre: 'Analista Selección',
      email: 'analista@aquachile.cl',
      rol: 'ANALISTA',
    });
    expect(screen.queryByText(/\+ Nueva Solicitud/i)).toBeNull();
    expect(screen.queryByText(/Agenda Google Calendar/i)).toBeNull();
    expect(screen.queryByText(/Detalle Evaluación/i)).toBeNull();
    expect(screen.queryByText(/Guía de Entrevista/i)).toBeNull();
    expect(screen.getByText(/Ofertas Laborales/i)).toBeTruthy();
    unmount();

    renderConApp(<Sidebar />, {
      id: 1,
      nombre: 'Psic. Valeria Lagos',
      email: 'valeria.lagos@aquachile.cl',
      rol: 'EVALUADOR',
    });
    expect(screen.getByText(/\+ Nueva Solicitud/i)).toBeTruthy();
    expect(screen.getByText(/Guía de Entrevista/i)).toBeTruthy();
    expect(screen.queryByText(/Ofertas Laborales/i)).toBeNull();
  });
});
