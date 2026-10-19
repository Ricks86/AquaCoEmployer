import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';

/**
 * LAYOUT PERSISTENTE (AppLayout.jsx)
 *
 * Define el marco compartido de toda la aplicación interna:
 *   - <Header />  → barra superior fija (Navbar)
 *   - <Sidebar /> → menú lateral de navegación con NavLink
 *   - <Outlet />  → zona donde React Router proyecta la página activa
 *
 * Siguiendo el patrón "Layouts con React Router":
 *   App.jsx define qué página va dentro del layout,
 *   AppLayout solo es responsable del espacio común —nunca de los datos de cada página.
 */
const AppLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 font-sans">
      {/* Barra superior de navegación (persistente en todas las rutas) */}
      <Header />

      {/* Cuerpo: sidebar fijo + contenido dinámico */}
      <div className="flex-1 flex overflow-hidden">
        {/* Menú lateral con NavLink — se oculta en pantallas pequeñas via CSS */}
        <Sidebar />

        {/* Área principal: aquí React Router renderiza la página activa */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
