import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import { useApp } from '../context/AppContext';

/**
 * COMPONENTE DE PLANTILLA / LAYOUT (Layout.jsx)
 * 
 * En React Router, un Layout define la estructura común de la interfaz de usuario:
 * - Un <Header /> fijo en la parte superior.
 * - Un <Sidebar /> con los enlaces de navegación a la izquierda (visible para personal RRHH autenticado).
 * - Un elemento <Outlet /> en el área de contenido donde se proyecta la ruta activa.
 */
const Layout = () => {
  const { usuarioActual } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 font-sans">
      {/* Barra superior de navegación */}
      <Header />

      {/* Cuerpo principal: barra lateral + contenido cambiante */}
      <div className="flex-1 flex overflow-hidden">
        {usuarioActual && <Sidebar />}

        <main className="flex-1 overflow-y-auto p-6 bg-slate-50">
          {/* El contenido de la ruta hija se proyecta aquí */}
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
