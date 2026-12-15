import React from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './layouts/Layout';
import DashboardView from './views/DashboardView';
import PostulantesView from './views/PostulantesView';
import ListadoSolicitudesView from './views/ListadoSolicitudesView';
import NuevaSolicitudView from './views/NuevaSolicitudView';
import DetalleEvaluacionView from './views/DetalleEvaluacionView';
import PortalPostulacionView from './views/PortalPostulacionView';
import GuiaEntrevistaView from './views/GuiaEntrevistaView';
import PostulantesEntrevistadosView from './views/PostulantesEntrevistadosView';
import DetalleEntrevistaView from './views/DetalleEntrevistaView';
import AgendaCitasView from './views/AgendaCitasView';
import GestionOfertasView from './views/GestionOfertasView';
import LoginView from './views/LoginView';
import RegistroView from './views/RegistroView';

/**
 * Guardia de rutas privadas para el personal de Recursos Humanos.
 * Si no existe sesión activa, redirige automáticamente a /login.
 */
const RutaProtegidaRRHH = () => {
  const { usuarioActual } = useApp();
  if (!usuarioActual) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
};

/**
 * Guardia por rol para restringir pantallas operativas (ej. Nueva Solicitud y Guía de Entrevista).
 */
const RutaPorRol = ({ rolesPermitidos }) => {
  const { usuarioActual } = useApp();
  const rol = (usuarioActual?.rol || 'EVALUADOR').toUpperCase();
  if (!rolesPermitidos.includes(rol)) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};

/**
 * Guardia para rutas públicas de autenticación (/login y /registro).
 * Si el usuario de RRHH ya inició sesión, lo redirige al Dashboard (/).
 */
const RutaSoloInvitado = ({ children }) => {
  const { usuarioActual } = useApp();
  if (usuarioActual) {
    return <Navigate to="/" replace />;
  }
  return children;
};

/**
 * COMPONENTE RAÍZ (App.jsx)
 * 
 * - AppProvider: Comparte el estado global (autenticación, postulantes, solicitudes, backend, entrevistas).
 * - Routes: Definición y enrutamiento central con React Router DOM.
 * - RutaProtegidaRRHH: Resguarda las vistas internas de RRHH manteniendo /postular de libre acceso público.
 */
function App() {
  return (
    <AppProvider>
      <Routes>
        {/* Rutas de Autenticación RRHH (Sin Sidebar) */}
        <Route
          path="/login"
          element={
            <RutaSoloInvitado>
              <LoginView />
            </RutaSoloInvitado>
          }
        />
        <Route
          path="/registro"
          element={
            <RutaSoloInvitado>
              <RegistroView />
            </RutaSoloInvitado>
          }
        />

        {/* Rutas con diseño compartido (Header superior + Menú lateral) */}
        <Route path="/" element={<Layout />}>
          {/* Portal público externo para postulaciones (Libre acceso sin login) */}
          <Route path="postular" element={<PortalPostulacionView />} />
          <Route path="portal" element={<Navigate to="/postular" replace />} />

          {/* Rutas internas protegidas para personal de Recursos Humanos */}
          <Route element={<RutaProtegidaRRHH />}>
            {/* Grupo 1: Dashboard y Postulantes */}
            <Route index element={<DashboardView />} />
            <Route element={<RutaPorRol rolesPermitidos={['JEFATURA', 'ANALISTA']} />}>
              <Route path="ofertas" element={<GestionOfertasView />} />
            </Route>
            <Route path="postulantes" element={<PostulantesView />} />

            {/* Grupo 2: Solicitudes y Evaluaciones Psicolaborales */}
            <Route path="solicitudes" element={<ListadoSolicitudesView />} />

            {/* Detalle Evaluación (Evaluador y Jefatura en solo lectura) */}
            <Route element={<RutaPorRol rolesPermitidos={['EVALUADOR', 'JEFATURA']} />}>
              <Route path="solicitudes/:id" element={<DetalleEvaluacionView />} />
              <Route path="evaluacion" element={<DetalleEvaluacionView />} />
              <Route path="evaluacion/:id" element={<DetalleEvaluacionView />} />
            </Route>

            {/* Rutas exclusivas de Evaluador (solicitudes, agenda y entrevista en vivo) */}
            <Route element={<RutaPorRol rolesPermitidos={['EVALUADOR']} />}>
              <Route path="solicitudes/nueva" element={<NuevaSolicitudView />} />
              <Route path="nueva-solicitud" element={<NuevaSolicitudView />} />
              <Route path="agenda" element={<AgendaCitasView />} />
              <Route path="guia-entrevista" element={<GuiaEntrevistaView />} />
            </Route>

            {/* Grupo 3 (Sprint 3): Resultados de Entrevistas */}
            <Route path="entrevistados" element={<PostulantesEntrevistadosView />} />
            <Route path="detalle-entrevista" element={<DetalleEntrevistaView />} />
            <Route path="detalle-entrevista/:id" element={<DetalleEntrevistaView />} />

            {/* Redirecciones amigables */}
            <Route path="dashboard" element={<Navigate to="/" replace />} />
          </Route>
        </Route>

        {/* Ruta comodín (*): En caso de URL desconocida redirige al inicio */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppProvider>
  );
}

export default App;
