import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileText,
  FilePlus,
  FileCheck,
  Globe,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * COMPONENTE: Sidebar.jsx
 * 
 * Barra lateral de navegación:
 * Utiliza <NavLink> de React Router. A diferencia de un <Link> común o de un botón con onClick,
 * NavLink detecta automáticamente si su dirección coincide con la URL actual y proporciona
 * la propiedad ({ isActive }) para aplicar estilos de selección (color, fondo, negrita).
 */
const Sidebar = () => {
  const { selectedSolicitudId, solicitudes } = useApp();

  // Si hay una solicitud seleccionada o existente, el enlace lleva directamente a ella
  const rutaDetalle = selectedSolicitudId
    ? `/solicitudes/${selectedSolicitudId}`
    : solicitudes.length > 0
    ? `/solicitudes/${solicitudes[0].id}`
    : '/solicitudes';

  // Configuración de los ítems del menú interno
  const enlacesRRHH = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/postulantes', label: 'Postulantes Recibidos', icon: Users },
    { to: '/solicitudes', label: 'Listado Solicitudes', icon: FileText, end: true },
    { to: '/solicitudes/nueva', label: '+ Nueva Solicitud', icon: FilePlus },
    { to: rutaDetalle, label: 'Detalle Evaluación', icon: FileCheck },
  ];

  // Función que genera las clases CSS según si el enlace está activo o no
  const getClaseEnlace = ({ isActive }) =>
    `w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-left ${
      isActive
        ? 'bg-teal-50 text-teal-700 font-bold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <aside className="w-60 bg-white border-r border-slate-200 p-4 flex flex-col shrink-0 min-h-full">
      {/* 1. SECCIÓN RRHH INTERNO */}
      <div className="mb-6">
        <div className="text-[10px] font-bold text-slate-400 tracking-wider mb-2 px-2 uppercase">
          PANEL INTERNO RRHH
        </div>
        <nav className="space-y-1">
          {enlacesRRHH.map(({ to, label, icon: Icon, end }) => (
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
      </div>

      {/* 2. SECCIÓN ENTORNO EXTERNO / CANDIDATOS */}
      <div>
        <div className="text-[10px] font-bold text-slate-400 tracking-wider mb-2 px-2 uppercase">
          ENTORNO EXTERNO
        </div>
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

      {/* 3. PIE DE PÁGINA INFORMATIVO */}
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
