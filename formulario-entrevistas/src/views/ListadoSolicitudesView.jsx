import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RotateCcw, FileCheck, Calendar } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { useApp } from '../context/AppContext';

/**
 * VISTA: ListadoSolicitudesView.jsx
 * 
 * Monitoreo de procesos y solicitudes de evaluación psicológica:
 * 1. Muestra todas las solicitudes existentes en la base de datos de Oracle.
 * 2. Permite filtrar por Estado (Pendiente, En proceso, Finalizada) y por Familia de Cargo.
 * 3. Permite navegar al detalle de cada solicitud para evaluarla (/solicitudes/:id).
 */
const FAMILIAS = [
  'Tecnología/TI',
  'Operaciones y Logística',
  'Recursos Humanos',
  'Finanzas y Contabilidad',
];

const ListadoSolicitudesView = () => {
  const { solicitudes, setSelectedSolicitudId } = useApp();

  // Estados locales para los filtros desplegables
  const [filterEstado, setFilterEstado] = useState('');
  const [filterFamilia, setFilterFamilia] = useState('');

  // Filtrado de solicitudes en base a los selectores seleccionados
  const solicitudesFiltradas = solicitudes.filter((s) => {
    const coincideEstado =
      filterEstado === '' ||
      (s.estado || '').toLowerCase() === filterEstado.toLowerCase();

    const coincideFamilia = filterFamilia === '' || s.familia === filterFamilia;

    return coincideEstado && coincideFamilia;
  });

  return (
    <div className="space-y-5">
      {/* 1. ENCABEZADO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Listado de Solicitudes</h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitoreo y evaluación de candidatos postulados.
          </p>
        </div>
        <Link
          to="/solicitudes/nueva"
          className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs px-3.5 py-2 rounded-md transition-colors shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ Nueva Solicitud</span>
        </Link>
      </div>

      {/* 2. BARRA DE FILTROS */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row gap-3 items-end shadow-xs">
        {/* Filtro por Estado */}
        <div className="flex-1 w-full">
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            FILTRAR POR ESTADO
          </label>
          <select
            value={filterEstado}
            onChange={(e) => setFilterEstado(e.target.value)}
            className="w-full py-1.5 px-3 border border-slate-200 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
          >
            <option value="">Todos los Estados</option>
            <option value="Por agendar">Por agendar</option>
            <option value="Agendado">Agendado</option>
            <option value="En evaluación">En evaluación</option>
            <option value="Finalizado">Finalizado</option>
            <option value="Aprobado">Aprobado</option>
            <option value="Rechazado">Rechazado</option>
          </select>
        </div>

        {/* Filtro por Familia */}
        <div className="flex-1 w-full">
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            FILTRAR POR FAMILIA DE CARGO
          </label>
          <select
            value={filterFamilia}
            onChange={(e) => setFilterFamilia(e.target.value)}
            className="w-full py-1.5 px-3 border border-slate-200 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
          >
            <option value="">Todas las Familias</option>
            {FAMILIAS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        {/* Botón para restablecer filtros */}
        <div>
          <button
            type="button"
            onClick={() => {
              setFilterEstado('');
              setFilterFamilia('');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-md text-xs font-medium cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Restablecer Filtros</span>
          </button>
        </div>
      </div>

      {/* 3. TABLA DE SOLICITUDES */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Candidato</th>
                <th className="py-3 px-4">Cargo</th>
                <th className="py-3 px-4">Fecha Solicitud</th>
                <th className="py-3 px-4">Responsable</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {solicitudesFiltradas.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-500">{s.id}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">{s.nombre}</td>
                  <td className="py-3.5 px-4 text-slate-700">{s.cargo}</td>
                  <td className="py-3.5 px-4 text-slate-500">{s.fecha}</td>
                  <td className="py-3.5 px-4 text-slate-600">{s.responsable || 'Psic. Valeria Lagos'}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge estado={s.estado} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/agenda?solicitudId=${s.id}`}
                        className="inline-flex items-center gap-1 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5 text-violet-600" />
                        <span>Agendar</span>
                      </Link>
                      <Link
                        to={`/solicitudes/${s.id}`}
                        onClick={() => setSelectedSolicitudId(s.id)}
                        className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer"
                      >
                        <FileCheck className="w-3.5 h-3.5 text-slate-500" />
                        <span>Ver / Evaluar</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {solicitudesFiltradas.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400">
                    No hay solicitudes que coincidan con los filtros aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ListadoSolicitudesView;
