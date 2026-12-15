import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Waves, Globe, RefreshCw, LogOut, LogIn, HelpCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import TutorialModal from '../components/TutorialModal';

const obtenerIniciales = (nombreCompleto) => {
  if (!nombreCompleto || typeof nombreCompleto !== 'string') return 'RH';
  const partes = nombreCompleto
    .replace(/^(psic\.|ing\.|lic\.|dr\.|dra\.)\s*/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (partes.length === 0) return 'RH';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
};

/**
 * COMPONENTE: Header.jsx
 * 
 * Barra superior de la aplicación:
 * 1. Logotipo corporativo con enlace al inicio (Link to="/").
 * 2. Indicador interactivo del estado de conexión con el Backend (Spring Boot + Oracle).
 * 3. Enlace directo al Portal Público de Postulaciones (Link to="/postular").
 * 4. Identidad dinámica del profesional de RRHH autenticado y botón de cierre de sesión.
 */
const Header = () => {
  const { backendStatus, fetchBackendData, usuarioActual, handleLogout } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [tutorialAbierto, setTutorialAbierto] = useState(false);

  const ocultarTutorial =
    location.pathname.startsWith('/entrevistados') ||
    location.pathname.startsWith('/detalle-entrevista') ||
    location.pathname.startsWith('/nueva-solicitud') ||
    location.pathname.startsWith('/solicitudes/nueva');

  const onCerrarSesion = () => {
    handleLogout();
    navigate('/login');
  };

  return (
    <header className="h-14 bg-[#0b1329] text-white flex items-center justify-between px-5 border-b border-slate-800 shrink-0">
      {/* 1. Logotipo y Título */}
      <Link to="/" className="flex items-center gap-3 hover:opacity-95 transition-opacity">
        <div className="bg-white w-8 h-8 rounded-md flex items-center justify-center shadow-sm">
          <Waves className="w-5 h-5 text-teal-600" />
        </div>
        <div className="flex flex-col">
          <span className="font-extrabold text-sm tracking-tight flex items-center gap-1.5 text-white">
            AquaChile <span className="bg-teal-600 text-white text-[9px] px-1.5 py-0.5 rounded font-bold uppercase">MVP</span>
          </span>
          <span className="text-[10px] text-slate-400">EvalPsico Laboral</span>
        </div>
      </Link>

      {/* 2. Controles de la derecha */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Botón / Indicador de estado del backend */}
        <button
          type="button"
          onClick={fetchBackendData}
          title="Haz clic para volver a comprobar la conexión con el Backend"
          className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
            backendStatus.connected
              ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/40 hover:bg-emerald-900/50'
              : backendStatus.checking
              ? 'bg-slate-800 text-slate-300 border-slate-700 animate-pulse'
              : 'bg-amber-950/40 text-amber-300 border-amber-500/40 hover:bg-amber-900/50'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full inline-block ${
              backendStatus.connected
                ? 'bg-emerald-400'
                : backendStatus.checking
                ? 'bg-slate-400'
                : 'bg-amber-400'
            }`}
          />
          <span className="hidden md:inline">{backendStatus.message}</span>
          <RefreshCw className={`w-3 h-3 ml-0.5 text-slate-400 ${backendStatus.checking ? 'animate-spin' : ''}`} />
        </button>

        {/* Tutorial guiado (oculto en vistas de solo lectura o flujo simple) */}
        {!ocultarTutorial && (
          <button
            type="button"
            data-tour="header-tutorial"
            onClick={() => setTutorialAbierto(true)}
            className="bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white border border-white/20 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-teal-300" />
            <span className="hidden sm:inline">Iniciar Tutorial</span>
          </button>
        )}

        {/* Acceso rápido a la vista pública de postulantes */}
        <Link
          to="/postular"
          data-tour="header-portal"
          className="bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white border border-white/20 px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Portal Público</span>
        </Link>

        {/* Perfil del evaluador en sesión o acceso a login */}
        {usuarioActual ? (
          <div className="flex items-center gap-2.5 pl-2 border-l border-slate-700">
            <div className="text-right text-[11px] hidden sm:block">
              <span className="font-semibold block text-slate-100">
                {usuarioActual.nombre}
                {usuarioActual.rol && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 text-[9px] font-bold uppercase">
                    {usuarioActual.rol === 'JEFATURA' ? 'JEFATURA · LECTURA' : usuarioActual.rol}
                  </span>
                )}
              </span>
              <span className="text-slate-400 text-[10px]">{usuarioActual.cargo || 'Recursos Humanos'}</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-sky-400 text-slate-900 flex items-center justify-center font-bold text-xs shadow-inner">
              {obtenerIniciales(usuarioActual.nombre)}
            </div>
            <button
              type="button"
              onClick={onCerrarSesion}
              title="Cerrar sesión"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Salir</span>
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Acceso RRHH</span>
          </Link>
        )}
      </div>
      <TutorialModal abierto={tutorialAbierto} onCerrar={() => setTutorialAbierto(false)} />
    </header>
  );
};

export default Header;
