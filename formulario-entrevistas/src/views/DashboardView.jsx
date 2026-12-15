import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Clock, Loader, CheckCircle, Plus, ChevronRight, Eye, Globe, AlertTriangle, BarChart3, UserCheck } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { useApp } from '../context/AppContext';

const esEstadoFinalizado = (estadoRaw) => {
  const st = (estadoRaw || '').toLowerCase().trim();
  return st === 'finalizada' || st === 'finalizado' || st === 'aprobado' || st === 'rechazado';
};

const calcularDiasTranscurridos = (fechaStr) => {
  if (!fechaStr) return 0;
  const parsed = Date.parse(fechaStr);
  if (Number.isNaN(parsed)) return 0;
  return Math.max(0, Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24)));
};

/**
 * VISTA: DashboardView.jsx
 * 
 * Panel ejecutivo (Jefatura / RRHH) con métricas, filtros, carga por evaluador,
 * seguimiento de atrasos (SLA > 5 días) y gráficos de barras de avance.
 */
const DashboardView = () => {
  const { postulantes, solicitudes, setSelectedSolicitudId, usuarioActual } = useApp();
  const esJefatura = usuarioActual?.rol === 'JEFATURA';

  const [filtroFamilia, setFiltroFamilia] = useState('');
  const [filtroEvaluador, setFiltroEvaluador] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');

  const familiasDisponibles = useMemo(
    () => Array.from(new Set((solicitudes || []).map((s) => s.familia).filter(Boolean))),
    [solicitudes]
  );
  const evaluadoresDisponibles = useMemo(
    () => Array.from(new Set((solicitudes || []).map((s) => s.responsable || 'Psic. Valeria Lagos'))),
    [solicitudes]
  );

  const solicitudesFiltradas = useMemo(() => {
    return (solicitudes || []).filter((s) => {
      const resp = s.responsable || 'Psic. Valeria Lagos';
      const matchFam = !filtroFamilia || s.familia === filtroFamilia;
      const matchEval = !filtroEvaluador || resp === filtroEvaluador;
      const matchEst = !filtroEstado || (s.estado || '').toLowerCase() === filtroEstado.toLowerCase();
      return matchFam && matchEval && matchEst;
    });
  }, [solicitudes, filtroFamilia, filtroEvaluador, filtroEstado]);

  // Filtramos solicitudes por estado para calcular las métricas del panel
  const pendientesCount = solicitudesFiltradas.filter((s) => {
    const st = (s.estado || '').toLowerCase();
    return st === 'pendiente' || st === 'por agendar';
  }).length;

  const procesoCount = solicitudesFiltradas.filter((s) => {
    const st = (s.estado || '').toLowerCase();
    return st === 'en proceso' || st === 'en evaluación' || st === 'evaluando' || st === 'agendado';
  }).length;

  const finalizadasCount = solicitudesFiltradas.filter((s) => esEstadoFinalizado(s.estado)).length;

  const atrasadas = useMemo(
    () =>
      solicitudesFiltradas.filter(
        (s) => !esEstadoFinalizado(s.estado) && calcularDiasTranscurridos(s.fecha) > 5
      ),
    [solicitudesFiltradas]
  );

  const cargaPorEvaluador = useMemo(() => {
    const mapa = new Map();
    solicitudesFiltradas.forEach((s) => {
      const resp = s.responsable || 'Psic. Valeria Lagos';
      const prev = mapa.get(resp) || { evaluador: resp, total: 0, activas: 0, finalizadas: 0 };
      prev.total += 1;
      if (esEstadoFinalizado(s.estado)) prev.finalizadas += 1;
      else prev.activas += 1;
      mapa.set(resp, prev);
    });
    return Array.from(mapa.values()).sort((a, b) => b.total - a.total);
  }, [solicitudesFiltradas]);

  // Arreglo de configuración de las tarjetas métricas (facilita la lectura y edición)
  const tarjetasMetricas = [
    {
      titulo: 'Postulantes Recibidos',
      valor: postulantes.length,
      subtexto: 'Portal de empleo',
      iconoSub: Globe,
      colorIcono: 'bg-sky-100 text-sky-700',
      Icono: Users,
    },
    {
      titulo: 'Pendientes',
      valor: pendientesCount,
      etiqueta: 'Por agendar',
      colorEtiqueta: 'bg-amber-50 text-amber-700 border-amber-200',
      colorIcono: 'bg-amber-100 text-amber-700',
      Icono: Clock,
    },
    {
      titulo: 'En Proceso',
      valor: procesoCount,
      etiqueta: 'En evaluación',
      colorEtiqueta: 'bg-purple-50 text-purple-700 border-purple-200',
      colorIcono: 'bg-purple-100 text-purple-700',
      Icono: Loader,
    },
    {
      titulo: 'Finalizadas',
      valor: finalizadasCount,
      etiqueta: 'Completadas',
      colorEtiqueta: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      colorIcono: 'bg-emerald-100 text-emerald-700',
      Icono: CheckCircle,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. ENCABEZADO DE LA VISTA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard General</h1>
          <p className="text-xs text-slate-500 mt-1">
            Resumen en tiempo real de los procesos de evaluación psicolaboral.
          </p>
        </div>
        {!esJefatura && (
          <Link
            to="/solicitudes/nueva"
            className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs px-3.5 py-2 rounded-md transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Nueva Solicitud</span>
          </Link>
        )}
      </div>

      {/* 1.5. FILTROS EJECUTIVOS DE JEFATURA */}
      <div data-tour="dash-filtros" className="bg-white border border-slate-200 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center shadow-xs text-xs">
        <select
          aria-label="Filtrar dashboard por familia"
          value={filtroFamilia}
          onChange={(e) => setFiltroFamilia(e.target.value)}
          className="py-1.5 px-3 border border-slate-200 rounded-md bg-white text-slate-700"
        >
          <option value="">Todas las áreas ({familiasDisponibles.length})</option>
          {familiasDisponibles.map((fam) => (
            <option key={fam} value={fam}>
              {fam}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrar dashboard por evaluador"
          value={filtroEvaluador}
          onChange={(e) => setFiltroEvaluador(e.target.value)}
          className="py-1.5 px-3 border border-slate-200 rounded-md bg-white text-slate-700"
        >
          <option value="">Todos los evaluadores</option>
          {evaluadoresDisponibles.map((ev) => (
            <option key={ev} value={ev}>
              {ev}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrar dashboard por estado"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
          className="py-1.5 px-3 border border-slate-200 rounded-md bg-white text-slate-700"
        >
          <option value="">Todos los estados</option>
          <option value="Por agendar">Por agendar</option>
          <option value="Agendado">Agendado</option>
          <option value="En evaluación">En evaluación</option>
          <option value="Finalizado">Finalizado</option>
          <option value="Aprobado">Aprobado</option>
          <option value="Rechazado">Rechazado</option>
        </select>
        <button
          type="button"
          onClick={() => {
            setFiltroFamilia('');
            setFiltroEvaluador('');
            setFiltroEstado('');
          }}
          className="py-1.5 px-3 border border-slate-200 rounded-md text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
        >
          Limpiar Filtros ({solicitudesFiltradas.length})
        </button>
      </div>

      {/* 2. GRILLA DE TARJETAS MÉTRICAS */}
      <div data-tour="dash-kpis" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tarjetasMetricas.map((tarjeta, index) => {
          const { Icono } = tarjeta;
          return (
            <div key={index} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-500">{tarjeta.titulo}</span>
                <div className={`w-7 h-7 rounded-md flex items-center justify-center ${tarjeta.colorIcono}`}>
                  <Icono className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-slate-900 mb-1">{tarjeta.valor}</div>
              {tarjeta.subtexto && (
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Globe className="w-3 h-3 text-slate-400" />
                  <span>{tarjeta.subtexto}</span>
                </div>
              )}
              {tarjeta.etiqueta && (
                <div>
                  <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold border ${tarjeta.colorEtiqueta}`}>
                    {tarjeta.etiqueta}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 2.5. PANEL DE JEFATURA: CARGA POR EVALUADOR, ETAPAS Y ATRASOS */}
      <div data-tour="dash-carga" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-teal-600" />
              Carga por Evaluador
            </h2>
            <span className="text-[11px] text-slate-500">{cargaPorEvaluador.length} responsable(s)</span>
          </div>
          {cargaPorEvaluador.length === 0 ? (
            <p className="text-xs text-slate-400">Sin solicitudes para mostrar.</p>
          ) : (
            <div className="space-y-2.5">
              {cargaPorEvaluador.map((item) => {
                const maxTotal = Math.max(1, solicitudesFiltradas.length);
                const pct = Math.round((item.total / maxTotal) * 100);
                return (
                  <div key={item.evaluador} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-800">{item.evaluador}</span>
                      <span className="text-[11px] text-slate-500">
                        {item.activas} activas • {item.finalizadas} cerradas ({item.total} total)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-teal-600 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-teal-600" />
              Distribución por Etapa y Seguimiento de Atrasos
            </h2>
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                atrasadas.length > 0 ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <AlertTriangle className="w-3 h-3" />
              {atrasadas.length} atraso(s) &gt; 5 días
            </span>
          </div>
          <div className="space-y-2 text-xs">
            {[
              ['Pendientes / Por agendar', pendientesCount, 'bg-amber-500'],
              ['En Proceso / Agendadas', procesoCount, 'bg-purple-600'],
              ['Finalizadas / Dictamen', finalizadasCount, 'bg-emerald-600'],
            ].map(([label, count, barColor]) => {
              const pct = solicitudesFiltradas.length > 0
                ? Math.round((count / solicitudesFiltradas.length) * 100)
                : 0;
              return (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-700 font-medium">{label}</span>
                    <span className="font-bold text-slate-800">{count} ({pct}%)</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. TABLA DE ÚLTIMAS SOLICITUDES */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="font-bold text-sm text-slate-900">Últimas Solicitudes Registradas</div>
            <div className="text-xs text-slate-500">Gestión inmediata de informes de idoneidad laboral</div>
          </div>
          <Link
            to="/solicitudes"
            className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>Ver todas</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Candidato</th>
                <th className="py-3 px-4">Cargo Postulado</th>
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {solicitudesFiltradas.slice(0, 4).map((sol) => (
                <tr key={sol.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">{sol.nombre}</td>
                  <td className="py-3.5 px-4 text-slate-700">{sol.cargo}</td>
                  <td className="py-3.5 px-4 text-slate-500">{sol.fecha}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge estado={sol.estado} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      to={`/solicitudes/${sol.id}`}
                      onClick={() => setSelectedSolicitudId(sol.id)}
                      className="inline-flex items-center gap-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      <Eye className="w-3 h-3 text-slate-500" />
                      <span>Ver Evaluación</span>
                    </Link>
                  </td>
                </tr>
              ))}
              {solicitudesFiltradas.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-6 text-center text-slate-400">
                    No hay solicitudes registradas aún en la base de datos.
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

export default DashboardView;
