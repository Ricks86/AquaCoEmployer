import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserCheck,
  Search,
  ArrowRight,
  FileBarChart,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * VISTA: PostulantesEntrevistadosView.jsx (Sprint 3 - Parte B)
 * Tabla ejecutiva de seguimiento a candidatos con evaluaciones registradas.
 */
const PostulantesEntrevistadosView = () => {
  const navigate = useNavigate();
  const { postulantes, solicitudes, respuestasPorEntrevista } = useApp();
  const [filtroTexto, setFiltroTexto] = useState('');

  // Identificar candidatos que ya tienen preguntas evaluadas
  const entrevistados = useMemo(() => {
    return postulantes
      .map((postulante) => {
        // Encontrar la solicitud asociada
        const sol = solicitudes.find(
          (s) => String(s.postulanteId) === String(postulante.id)
        );
        const solId = sol ? sol.id : `SOL-${postulante.id}`;
        const respuestas = respuestasPorEntrevista[solId] || [];

        // Calcular promedio de respuestas evaluadas si existen
        let promedio = 0;
        if (respuestas.length > 0) {
          const suma = respuestas.reduce((acc, r) => acc + (r.puntaje || 0), 0);
          promedio = suma / respuestas.length;
        } else if (sol && sol.puntajePromedio) {
          promedio = sol.puntajePromedio;
        }

        const porcentaje = Math.round(promedio * 100);

        return {
          postulante,
          solicitudId: solId,
          respuestasCount: respuestas.length,
          promedio,
          porcentaje,
          estado: sol?.estado || (respuestas.length > 0 ? 'En proceso' : 'Sin evaluar'),
          tieneEvaluacion: respuestas.length > 0 || (sol && sol.puntajePromedio > 0),
        };
      })
      .filter((item) => item.tieneEvaluacion);
  }, [postulantes, solicitudes, respuestasPorEntrevista]);

  // Filtrado por buscador de texto
  const entrevistadosFiltrados = useMemo(() => {
    if (!filtroTexto.trim()) return entrevistados;
    const q = filtroTexto.toLowerCase();
    return entrevistados.filter(
      (item) =>
        item.postulante.nombre.toLowerCase().includes(q) ||
        item.postulante.cargo.toLowerCase().includes(q)
    );
  }, [entrevistados, filtroTexto]);

  const getColorBarra = (pct) => {
    if (pct >= 80) return 'bg-emerald-500';
    if (pct >= 65) return 'bg-teal-500';
    if (pct >= 50) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-teal-600" />
            <h2 className="text-lg font-bold text-slate-800">
              Postulantes Entrevistados
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Monitoreo y consolidado de evaluaciones psicolaborales pregunta a pregunta.
          </p>
        </div>

        {/* Buscador */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={filtroTexto}
            onChange={(e) => setFiltroTexto(e.target.value)}
            placeholder="Buscar por candidato o cargo..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-800 bg-slate-50/50"
          />
        </div>
      </div>

      {/* Tabla General */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        {entrevistadosFiltrados.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3">
              <FileBarChart className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-700">
              No hay entrevistas evaluadas registradas aún
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Utiliza la Guía de Entrevista para formular preguntas en tiempo real y calificar a los candidatos.
            </p>
            <button
              onClick={() => navigate('/guia-entrevista')}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ir a Guía de Entrevista</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Postulante</th>
                  <th className="py-3 px-4">Cargo / Familia</th>
                  <th className="py-3 px-4 text-center">Preguntas Evaluadas</th>
                  <th className="py-3 px-4">Promedio Clínico (%)</th>
                  <th className="py-3 px-4 text-center">Estado</th>
                  <th className="py-3 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entrevistadosFiltrados.map(
                  ({ postulante, solicitudId, respuestasCount, porcentaje, estado }) => (
                    <tr
                      key={postulante.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800 text-xs">
                          {postulante.nombre}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {postulante.email || 'Sin correo'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-700">
                          {postulante.cargo}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {postulante.familia || 'Operaciones'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {respuestasCount} {respuestasCount === 1 ? 'pregunta' : 'preguntas'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 w-48">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1">
                          <span>{porcentaje}%</span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {(porcentaje / 100).toFixed(2)} / 1.00
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${getColorBarra(
                              porcentaje
                            )}`}
                            style={{ width: `${Math.min(100, Math.max(5, porcentaje))}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            estado === 'Finalizado' || estado === 'Finalizada'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {estado === 'Finalizado' || estado === 'Finalizada' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{estado}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => navigate(`/detalle-entrevista/${solicitudId}`)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors cursor-pointer shadow-xs"
                        >
                          <span>Ver Informe Detallado</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PostulantesEntrevistadosView;
