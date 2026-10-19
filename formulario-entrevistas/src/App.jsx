import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import DashboardView from './components/DashboardView';
import PostulantesView from './components/PostulantesView';
import ListadoSolicitudesView from './components/ListadoSolicitudesView';
import NuevaSolicitudView from './components/NuevaSolicitudView';
import DetalleEvaluacionView from './components/DetalleEvaluacionView';
import PortalPostulacionView from './components/PortalPostulacionView';

/**
 * COMPONENTE RAÍZ (App.jsx)
 * 
 * - AppProvider: Comparte el estado global (postulantes, solicitudes, backend) con toda la app.
 * - Routes: Contenedor de todas las definiciones de rutas individuales.
 * - Route anidada con Layout: Todas las vistas hijas se dibujan dentro de la estructura base (Header + Sidebar + Outlet).
 */
function App() {
  return (
    <AppProvider>
      <Routes>
        {/* Rutas con diseño compartido (Header superior + Menú lateral) */}
        <Route path="/" element={<Layout />}>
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
