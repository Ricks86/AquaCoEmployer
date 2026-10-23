import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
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

/**
 * COMPONENTE RAÍZ (App.jsx)
 * 
 * - AppProvider: Comparte el estado global (postulantes, solicitudes, backend, entrevistas) con toda la app.
 * - Routes: Definición y enrutamiento central con React Router DOM v6.
 * - Route con Layout: Renderiza Header + Sidebar + Outlet para todas las vistas internas.
 */
function App() {
  return (
    <AppProvider>
      <Routes>
        {/* Rutas con diseño compartido (Header superior + Menú lateral) */}
        <Route path="/" element={<Layout />}>
          {/* Grupo 1: Dashboard y Postulantes */}
          <Route index element={<DashboardView />} />
          <Route path="postulantes" element={<PostulantesView />} />

          {/* Grupo 2: Solicitudes y Evaluaciones Psicolaborales */}
          <Route path="solicitudes" element={<ListadoSolicitudesView />} />
          <Route path="solicitudes/nueva" element={<NuevaSolicitudView />} />
          <Route path="solicitudes/:id" element={<DetalleEvaluacionView />} />
          <Route path="nueva-solicitud" element={<NuevaSolicitudView />} />
          <Route path="evaluacion" element={<DetalleEvaluacionView />} />
          <Route path="evaluacion/:id" element={<DetalleEvaluacionView />} />

          {/* Grupo 3 (Sprint 3): Asistencia de Entrevistas y Resultados */}
          <Route path="guia-entrevista" element={<GuiaEntrevistaView />} />
          <Route path="entrevistados" element={<PostulantesEntrevistadosView />} />
          <Route path="detalle-entrevista" element={<DetalleEntrevistaView />} />
          <Route path="detalle-entrevista/:id" element={<DetalleEntrevistaView />} />

          {/* Portal público externo para postulaciones */}
          <Route path="postular" element={<PortalPostulacionView />} />

          {/* Redirecciones y alias amigables */}
          <Route path="dashboard" element={<Navigate to="/" replace />} />
          <Route path="portal" element={<Navigate to="/postular" replace />} />
        </Route>

        {/* Ruta comodín (*): En caso de URL desconocida redirige al Dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppProvider>
  );
}

export default App;
