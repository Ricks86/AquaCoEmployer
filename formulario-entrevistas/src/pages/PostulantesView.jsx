import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Info, Search, FileText, FilePlus } from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * VISTA: PostulantesView.jsx
 * 
 * Bandeja de postulantes recibidos a través del portal público:
 * 1. Muestra lista de candidatos guardados en la BD Oracle.
 * 2. Permite filtrar dinámicamente por texto (nombre, cargo, contacto) y por área/familia.
 * 3. Permite descargar el CV del postulante llamando al endpoint del backend.
 * 4. Permite iniciar una solicitud de evaluación psicológica pasando el ID por URL (?postulanteId=X).
 */
const FAMILIAS = [
  'Tecnología/TI',
  'Operaciones y Logística',
  'Recursos Humanos',
  'Finanzas y Contabilidad',
  'Ventas y Marketing',
];

const PostulantesView = () => {
  const { postulantes, handleDescargarCv } = useApp();

  // Estados locales para los filtros de búsqueda
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFamilia, setSelectedFamilia] = useState('');

  // Filtrado reactivo en memoria: se recalcula en cada render si cambian los filtros o postulantes
  const postulantesFiltrados = postulantes.filter((p) => {
    const termino = searchTerm.toLowerCase();
    const coincideTexto =
      (p.nombre && p.nombre.toLowerCase().includes(termino)) ||
      (p.cargo && p.cargo.toLowerCase().includes(termino)) ||
      (p.email && p.email.toLowerCase().includes(termino)) ||
      (p.tel && p.tel.toLowerCase().includes(termino));

    const coincideFamilia = selectedFamilia === '' || p.familia === selectedFamilia;

    return coincideTexto && coincideFamilia;
  });

  return (
    <div className="space-y-5">
      {/* 1. ENCABEZADO Y BOTÓN NUEVA SOLICITUD */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Postulantes Recibidos</h1>
          <p className="text-xs text-slate-500 mt-1">
            Bandeja de currículums y antecedentes ingresados para cargos de AquaChile.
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

      {/* 2. MENSAJE INFORMATIVO */}
      <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 flex items-start gap-3">
        <Info className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" />
        <div className="text-xs text-sky-800 leading-relaxed">
          <strong className="text-sky-900 block mb-0.5">Bandeja de recepción externa:</strong>
          Los reclutadores pueden revisar los antecedentes de los candidatos, descargar sus CVs y
          derivar a evaluación psicológica haciendo clic en el botón <strong>"Iniciar Solicitud"</strong>.
        </div>
      </div>

      {/* 3. BARRA DE FILTROS Y BÚSQUEDA */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center shadow-xs">
        {/* Entrada de búsqueda por texto */}
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre, cargo, email o teléfono..."
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-md text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500"
          />
        </div>

        {/* Botón para limpiar filtros */}
        <button
          type="button"
          onClick={() => {
            setSearchTerm('');
            setSelectedFamilia('');
          }}
          className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-md text-xs font-medium cursor-pointer transition-colors"
        >
          Limpiar
        </button>

        {/* Selector de familia de cargo */}
        <select
          value={selectedFamilia}
          onChange={(e) => setSelectedFamilia(e.target.value)}
          className="w-full sm:w-56 py-1.5 px-3 border border-slate-200 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
        >
          <option value="">Todas las Familias</option>
          {FAMILIAS.map((fam) => (
            <option key={fam} value={fam}>
              {fam}
            </option>
          ))}
        </select>
      </div>

      {/* 4. TABLA DE RESULTADOS */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Postulante</th>
                <th className="py-3 px-4">Contacto</th>
                <th className="py-3 px-4">Familia / Cargo</th>
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4">Currículum</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {postulantesFiltrados.map((p) => {
                const inicial = p.nombre ? p.nombre.charAt(0).toUpperCase() : 'P';
                const nombreCv = p.cv && p.cv.length > 18 ? p.cv.substring(0, 16) + '...' : p.cv || 'CV.pdf';

                return (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Nombre y avatar */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center shrink-0">
                          {inicial}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{p.nombre}</div>
                          <div className="text-[10px] text-slate-400">ID #{p.id}</div>
                        </div>
                      </div>
                    </td>

                    {/* Contacto */}
                    <td className="py-3.5 px-4">
                      <div className="text-slate-800">{p.email}</div>
                      <div className="text-[11px] text-slate-400">{p.tel || '-'}</div>
                    </td>

                    {/* Cargo y Familia */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{p.cargo}</div>
                      <span className="inline-block px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-medium mt-0.5">
                        {p.familia}
                      </span>
                    </td>

                    {/* Fecha */}
                    <td className="py-3.5 px-4 text-slate-500">{p.fecha}</td>

                    {/* Botón Descargar CV */}
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleDescargarCv(p.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white hover:bg-teal-50 border border-teal-200 text-teal-700 text-[11px] font-medium transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-teal-600" />
                        <span>{nombreCv}</span>
                      </button>
                    </td>

                    {/* Iniciar Solicitud con Query Param */}
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/solicitudes/nueva?postulanteId=${p.id}`}
                        className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-medium text-[11px] px-3 py-1.5 rounded-md transition-colors cursor-pointer shadow-xs"
                      >
                        <FilePlus className="w-3.5 h-3.5" />
                        <span>Iniciar Solicitud</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}

              {postulantesFiltrados.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">
                    No se encontraron postulantes con los filtros seleccionados.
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

export default PostulantesView;
