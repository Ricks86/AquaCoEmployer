import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../context/AppContext';
import App from '../App';
import LoginView from './LoginView';
import RegistroView from './RegistroView';
import DashboardView from './DashboardView';
import PortalPostulacionView from './PortalPostulacionView';
import PostulantesView from './PostulantesView';
import ListadoSolicitudesView from './ListadoSolicitudesView';
import NuevaSolicitudView from './NuevaSolicitudView';
import AgendaCitasView from './AgendaCitasView';
import DetalleEvaluacionView from './DetalleEvaluacionView';
import PostulantesEntrevistadosView from './PostulantesEntrevistadosView';
import DetalleEntrevistaView from './DetalleEntrevistaView';
import GuiaEntrevistaView from './GuiaEntrevistaView';

describe('Vistas Principales y Flujos UI', () => {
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
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Offline test mode'));
  });

  const renderWithProviders = (ui, initialEntries = ['/']) =>
    render(
      <MemoryRouter initialEntries={initialEntries}>
        <AppProvider>{ui}</AppProvider>
      </MemoryRouter>
    );

  test('renderiza App con rutas protegidas y sesión activa', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText(/Dashboard General/i)).toBeTruthy());
    unmount();

    // Con sesión activa en /login redirige al Dashboard
    localStorage.setItem(
      'aquachile_usuario_rrhh',
      JSON.stringify({ id: 1, nombre: 'Valeria', email: 'val@aquachile.com', token: 'jwt' })
    );
    const { unmount: u3 } = render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByTitle(/Cerrar sesión/i)).toBeTruthy());
    fireEvent.click(screen.getByTitle(/Cerrar sesión/i));
    u3();

    // Sin sesión redirige a /login y con /login muestra LoginView
    localStorage.clear();
    const { unmount: u2 } = render(
      <MemoryRouter initialEntries={['/solicitudes']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText(/Ingresar al Panel RRHH/i)).toBeTruthy());
    u2();
  });

  test('renderiza LoginView y RegistroView', () => {
    localStorage.clear();
    const { unmount } = renderWithProviders(<LoginView />);
    expect(screen.getByText(/Ingresar al Panel RRHH/i)).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText(/aquachile\.com/i), {
      target: { value: 'valeria.lagos@aquachile.com' },
    });
    unmount();

    renderWithProviders(<RegistroView />);
    expect(screen.getByText(/Crear Cuenta/i)).toBeTruthy();
  });

  test('renderiza DashboardView, ListadoSolicitudesView y NuevaSolicitudView', () => {
    const d = renderWithProviders(<DashboardView />);
    expect(screen.getByText(/Dashboard General/i)).toBeTruthy();
    d.unmount();

    const l = renderWithProviders(<ListadoSolicitudesView />);
    expect(screen.getByText(/Listado de Solicitudes/i)).toBeTruthy();
    l.unmount();

    renderWithProviders(<NuevaSolicitudView />);
    expect(screen.getByText(/Crear Nueva Solicitud/i)).toBeTruthy();
  });

  test('renderiza PortalPostulacionView, PostulantesView y AgendaCitasView', async () => {
    const p = renderWithProviders(<PortalPostulacionView />);
    expect(screen.getByText(/Portal Público/i)).toBeTruthy();
    p.unmount();

    const pv = renderWithProviders(<PostulantesView />);
    expect(screen.getByText(/Postulantes Recibidos y Ranking IA/i)).toBeTruthy();
    fireEvent.click(screen.getByText(/Re-evaluar Ranking con Gemini IA/i));
    await waitFor(() => expect(screen.getByText(/Postulantes Recibidos y Ranking IA/i)).toBeTruthy());
    pv.unmount();

    const av = renderWithProviders(<AgendaCitasView />);
    expect(screen.getByText(/Agenda de Entrevistas/i)).toBeTruthy();
    fireEvent.click(screen.getByText(/Agendar en Google Calendar/i));
    av.unmount();
  });

  test('renderiza DetalleEvaluacionView, PostulantesEntrevistadosView y DetalleEntrevistaView', () => {
    const dev = renderWithProviders(<DetalleEvaluacionView />);
    expect(screen.getByText(/Registro Psicolaboral y Dictamen/i)).toBeTruthy();
    fireEvent.click(screen.getByText(/Guardar Evaluación/i));
    dev.unmount();

    const pev = renderWithProviders(<PostulantesEntrevistadosView />);
    expect(screen.getByText(/Postulantes Entrevistados/i)).toBeTruthy();
    pev.unmount();

    const det = renderWithProviders(<DetalleEntrevistaView />);
    expect(screen.getByText(/Informe de Evaluación Psicolaboral/i)).toBeTruthy();
    det.unmount();

    renderWithProviders(<GuiaEntrevistaView />);
    expect(screen.getByText(/Nombre Entrevistado/i)).toBeTruthy();
    fireEvent.click(screen.getByText(/Iniciar Entrevista/i));
  });
});
