import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';

// Layout persistente (Navbar + Sidebar + Outlet) — vive en src/layouts/
import AppLayout from './layouts/AppLayout';

// Páginas — cada vista vive en src/pages/
import DashboardView from './pages/DashboardView';
import PostulantesView from './pages/PostulantesView';
import ListadoSolicitudesView from './pages/ListadoSolicitudesView';
import NuevaSolicitudView from './pages/NuevaSolicitudView';
import DetalleEvaluacionView from './pages/DetalleEvaluacionView';
import PortalPostulacionView from './pages/PortalPostulacionView';

/**
 * COMPONENTE RAÍZ (App.jsx)
 *
 * Patrón "Layouts con React Router":
 *   - AppProvider: estado global compartido (postulantes, solicitudes, backend).
 *   - <Route element={<AppLayout />}>: marco persistente (Header + Sidebar).
 *     Las rutas hijas se renderizan en el <Outlet /> de AppLayout.
 *     Al navegar, sólo cambia el contenido del Outlet — Header y Sidebar se mantienen.
 */
function App() {
  return (
    <AppProvider>
      <Routes>
        {/* Marco compartido: AppLayout contiene Header, Sidebar y Outlet */}
        <Route path="/" element={<AppLayout />}>
          {/* Ruta por defecto (URL: '/') */}
          <Route index element={<DashboardView />} />

          {/* Rutas del panel interno de Recursos Humanos */}
          <Route path="postulantes" element={<PostulantesView />} />
          <Route path="solicitudes" element={<ListadoSolicitudesView />} />
          <Route path="solicitudes/nueva" element={<NuevaSolicitudView />} />
          <Route path="solicitudes/:id" element={<DetalleEvaluacionView />} />

          {/* Portal público externo para postulaciones */}
          <Route path="postular" element={<PortalPostulacionView />} />

          {/* Alias o redirecciones amigables */}
          <Route path="dashboard" element={<Navigate to="/" replace />} />
          <Route path="portal" element={<Navigate to="/postular" replace />} />
        </Route>

        {/* Ruta comodín (*): Si el usuario escribe una URL inexistente, lo enviamos al inicio */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppProvider>
  );
}

export default App;
