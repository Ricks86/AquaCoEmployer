import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  FileText,
  FilePlus,
  FileCheck,
  Calendar,
  Mic,
  UserCheck,
  FileBarChart,
  Globe,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * COMPONENTE: Sidebar.jsx
 * 
 * Barra lateral de navegación:
 * Organizada en 3 bloques visuales limpios separados por divisores (<hr>), sin títulos
 * textuales para una apariencia ejecutiva y minimalista.
 */
const Sidebar = () => {
  const { selectedSolicitudId, solicitudes, usuarioActual } = useApp();
  const rol = (usuarioActual?.rol || 'EVALUADOR').toUpperCase();
  const esEvaluador = rol === 'EVALUADOR';

  // Ruta dinámica para Detalle Evaluación si hay una solicitud seleccionada
  const rutaEvaluacion = selectedSolicitudId
    ? `/solicitudes/${selectedSolicitudId}`
    : solicitudes.length > 0
    ? `/solicitudes/${solicitudes[0].id}`
    : '/evaluacion';

  // GRUPO 1: Vistas principales de candidatos
  const grupo1 = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    ...(!esEvaluador ? [{ to: '/ofertas', label: 'Ofertas Laborales', icon: Briefcase }] : []),
    { to: '/postulantes', label: 'Postulantes Recibidos', icon: Users },
  ];

  // GRUPO 2: Solicitudes y evaluaciones psicolaborales
  const grupo2 = [
    { to: '/solicitudes', label: 'Listado Solicitudes', icon: FileText, end: true },
    ...(esEvaluador ? [{ to: '/nueva-solicitud', label: '+ Nueva Solicitud', icon: FilePlus }] : []),
    ...(esEvaluador ? [{ to: '/agenda', label: 'Agenda Google Calendar', icon: Calendar }] : []),
    ...(rol !== 'ANALISTA' ? [{ to: rutaEvaluacion, label: 'Detalle Evaluación', icon: FileCheck }] : []),
  ];

  // GRUPO 3: Módulo de Entrevistas en Vivo y Resultados (Sprint 3)
  const grupo3 = [
    ...(esEvaluador ? [{ to: '/guia-entrevista', label: 'Guía de Entrevista', icon: Mic }] : []),
    { to: '/entrevistados', label: 'Postulantes Entrevistados', icon: UserCheck },
    { to: '/detalle-entrevista', label: 'Detalle Entrevista', icon: FileBarChart },
  ];

  // Estilo de enlace activo / inactivo
  const getClaseEnlace = ({ isActive }) =>
    `w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-left ${
      isActive
        ? 'bg-teal-50 text-teal-700 font-bold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <aside className="w-60 bg-white border-r border-slate-200 p-4 flex flex-col shrink-0 min-h-full">
      {/* 1. GRUPO 1: Inicio y Postulantes */}
      <nav className="space-y-1">
        {grupo1.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={label} to={to} end={end} className={getClaseEnlace}>
            {({ isActive }) => (
              <>
                <Icon className={`w-4 h-4 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <hr className="my-4 border-gray-200" />

      {/* 2. GRUPO 2: Solicitudes y Evaluaciones */}
      <nav className="space-y-1">
        {grupo2.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={label} to={to} end={end} className={getClaseEnlace}>
            {({ isActive }) => (
              <>
                <Icon className={`w-4 h-4 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <hr className="my-4 border-gray-200" />

      {/* 3. GRUPO 3: Módulo de Entrevistas en Vivo */}
      <nav className="space-y-1">
        {grupo3.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={label} to={to} end={end} className={getClaseEnlace}>
            {({ isActive }) => (
              <>
                <Icon className={`w-4 h-4 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* 4. ENTORNO EXTERNO / PORTAL DE POSTULACIÓN */}
      <div className="mt-6">
        <NavLink
          to="/postular"
          className={({ isActive }) =>
            `w-full flex items-center gap-2.5 p-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-left border ${
              isActive
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                : 'bg-emerald-50/60 text-emerald-800 border-emerald-200/60 hover:bg-emerald-100/70'
            }`
          }
        >
          <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
          <div className="flex-1">
            <div className="leading-tight">Portal Postulación</div>
            <div className="text-[10px] text-emerald-600/80 font-normal">Vista pública candidatos</div>
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        </NavLink>
      </div>

      {/* 5. PIE DE PÁGINA INFORMATIVO */}
      <div className="mt-auto pt-6">
        <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-lg p-3 text-[11px] text-emerald-800 leading-relaxed shadow-xs">
          <div className="font-bold text-teal-800 mb-1 flex items-center gap-1.5 text-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
            AquaChile RRHH
          </div>
          <div>Ambiente conectado a Oracle Cloud Database vía Spring Boot.</div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
