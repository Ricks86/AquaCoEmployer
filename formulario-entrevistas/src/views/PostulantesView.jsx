import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  FileText,
  FilePlus,
  Sparkles,
  Trophy,
  KeyRound,
  ArrowUpDown,
  CheckCircle2,
  Loader2,
  ExternalLink,
  FolderOpen,
  FolderLock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import CarpetaPrivadaModal from '../components/CarpetaPrivadaModal';
import {
  normalizarPuntajeIa,
  obtenerCategoriaPuntajeIa,
  ordenarPorRankingIa,
} from '../rankingIa';

/**
 * VISTA: PostulantesView.jsx
 * 
 * Bandeja de postulantes recibidos con Ranking Inteligente por IA (Google Gemini API):
 * 1. Muestra la lista de candidatos y su puntuación de currículum del 1 al 100.
 * 2. Permite ordenar por Ranking IA (de mayor a menor afinidad con el cargo).
 * 3. Permite configurar la API Key de Gemini y disparar el análisis en vivo por candidato o masivo.
 */
const FAMILIAS = [
  'Tecnología/TI',
  'Operaciones y Logística',
  'Recursos Humanos',
  'Finanzas y Contabilidad',
  'Ventas y Marketing',
];

const PostulantesView = () => {
  const {
    postulantes,
    handleDescargarCv,
    geminiApiKey,
    setGeminiApiKey,
    handleAnalizarPostulanteIa,
    handleAnalizarTodosIa,
    usuarioActual,
  } = useApp();

  // Estados locales para filtros y ordenamiento IA
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFamilia, setSelectedFamilia] = useState('');
  const [ordenarPorIa, setOrdenarPorIa] = useState(true);
  const [mostrarConfigKey, setMostrarConfigKey] = useState(false);
  const [keyInput, setKeyInput] = useState(geminiApiKey || '');
  const [keyGuardadaMsg, setKeyGuardadaMsg] = useState('');
  const [analizandoId, setAnalizandoId] = useState(null);
  const [analizandoTodos, setAnalizandoTodos] = useState(false);
  const [progresoAnalisis, setProgresoAnalisis] = useState(null);
  const [errorIa, setErrorIa] = useState('');
  const [carpetaPostulante, setCarpetaPostulante] = useState(null);

  // 1. Filtrado por texto y familia
  const filtrados = postulantes.filter((p) => {
    const termino = searchTerm.toLowerCase();
    const coincideTexto =
      p.nombre?.toLowerCase().includes(termino) ||
      p.cargo?.toLowerCase().includes(termino) ||
      p.email?.toLowerCase().includes(termino) ||
      p.tel?.toLowerCase().includes(termino);

    const coincideFamilia = selectedFamilia === '' || p.familia === selectedFamilia;

    return coincideTexto && coincideFamilia;
  });

  // 2. Ordenamiento por Ranking IA (1 a 100) si está activo
  const postulantesMostrados = ordenarPorIa ? ordenarPorRankingIa(filtrados, true) : filtrados;

  const guardarApiKey = (e) => {
    e.preventDefault();
    setGeminiApiKey(keyInput);
    setErrorIa('');
    setKeyGuardadaMsg('API Key de Gemini guardada correctamente.');
    setTimeout(() => setKeyGuardadaMsg(''), 3000);
  };

  const ejecutarAnalisisIndividual = async (postulanteId) => {
    setErrorIa('');
    setAnalizandoId(postulanteId);
    try {
      await handleAnalizarPostulanteIa(postulanteId, keyInput || geminiApiKey);
    } catch (err) {
      setErrorIa(err.message || 'No se pudo analizar con Gemini API.');
      setMostrarConfigKey(true);
    } finally {
      setAnalizandoId(null);
    }
  };

  const ejecutarAnalisisMasivo = async () => {
    setErrorIa('');
    setAnalizandoTodos(true);
    setProgresoAnalisis(
      postulantes.length > 0
        ? {
            actual: 1,
            total: postulantes.length,
            id: postulantes[0].id,
            nombre: postulantes[0].nombre,
            cargo: postulantes[0].cargo,
          }
        : null
    );
    try {
      await handleAnalizarTodosIa(keyInput || geminiApiKey, (progreso) => {
        setProgresoAnalisis(progreso);
        setAnalizandoId(progreso.id);
      });
      setOrdenarPorIa(true);
    } catch (err) {
      setErrorIa(err.message || 'Configura tu Gemini API Key para analizar todos los CVs.');
      setMostrarConfigKey(true);
    } finally {
      setAnalizandoTodos(false);
      setProgresoAnalisis(null);
      setAnalizandoId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. ENCABEZADO Y ACCIONES PRINCIPALES */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Postulantes Recibidos y Ranking IA
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Evaluación curricular automatizada del 1 al 100 con Google Gemini IA para cargos de AquaChile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-tour="post-gemini-key"
            onClick={() => setMostrarConfigKey((prev) => !prev)}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs px-3 py-2 rounded-md transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-teal-600" />
            <span>{geminiApiKey ? 'API Key Configurada' : 'Configurar Gemini Key'}</span>
          </button>

          <button
            type="button"
            data-tour="post-reevaluar"
            disabled={analizandoTodos}
            onClick={ejecutarAnalisisMasivo}
            className="inline-flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white font-semibold text-xs px-3.5 py-2 rounded-md transition-colors shadow-xs cursor-pointer disabled:opacity-50"
          >
            {analizandoTodos ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{analizandoTodos ? 'Analizando CVs con IA...' : 'Re-evaluar Ranking con Gemini IA'}</span>
          </button>

          <Link
            to="/solicitudes/nueva"
            className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs px-3.5 py-2 rounded-md transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Nueva Solicitud</span>
          </Link>
        </div>
      </div>

      {/* 2. PANEL DESPLEGABLE PARA INGRESAR LA GEMINI API KEY */}
      {mostrarConfigKey && (
        <div className="bg-gradient-to-r from-slate-900 to-[#0b1329] text-white rounded-xl p-4 shadow-sm border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-teal-300">
              <Sparkles className="w-4 h-4" />
              <span>Configuración de Google Gemini API (gemini-2.5-flash)</span>
            </div>
            <button
              type="button"
              onClick={() => setMostrarConfigKey(false)}
              className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              Cerrar
            </button>
          </div>

          <form onSubmit={guardarApiKey} className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="gemini-api-key-input"
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Pega aquí tu GEMINI_API_KEY (ej. AIzaSy...)"
              className="flex-1 px-3 py-2 rounded-md bg-slate-800/90 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-teal-400"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Guardar Key</span>
            </button>
          </form>

          {keyGuardadaMsg && (
            <div className="text-[11px] text-emerald-300 font-semibold">{keyGuardadaMsg}</div>
          )}
        </div>
      )}

      {errorIa && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 flex items-center justify-between">
          <span>{errorIa}</span>
          <button
            type="button"
            onClick={() => setMostrarConfigKey(true)}
            className="font-bold underline cursor-pointer ml-3"
          >
            Ingresar API Key
          </button>
        </div>
      )}

      {progresoAnalisis && (
        <div className="bg-violet-50 border border-violet-200 rounded-xl p-4 shadow-xs space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-violet-900">
              <Loader2 className="w-4 h-4 animate-spin text-violet-600 shrink-0" />
              <span>
                Evaluando con Gemini IA ({progresoAnalisis.actual} de {progresoAnalisis.total}):{' '}
                <span className="text-violet-700">{progresoAnalisis.nombre}</span>
                {progresoAnalisis.cargo ? ` — ${progresoAnalisis.cargo}` : ''}
              </span>
            </div>
            <span className="font-extrabold text-violet-800">
              {Math.round((progresoAnalisis.actual / Math.max(1, progresoAnalisis.total)) * 100)}%
            </span>
          </div>
          <div className="w-full h-2 bg-violet-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-violet-600 rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(
                  100,
                  Math.round((progresoAnalisis.actual / Math.max(1, progresoAnalisis.total)) * 100)
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* 3. BARRA DE FILTROS Y ORDENAMIENTO POR RANKING IA */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center shadow-xs">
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

        <select
          value={selectedFamilia}
          onChange={(e) => setSelectedFamilia(e.target.value)}
          className="w-full sm:w-52 py-1.5 px-3 border border-slate-200 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
        >
          <option value="">Todas las Familias</option>
          {FAMILIAS.map((fam) => (
            <option key={fam} value={fam}>
              {fam}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setOrdenarPorIa((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
            ordenarPorIa
              ? 'bg-violet-50 border-violet-300 text-violet-800'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Trophy className={`w-3.5 h-3.5 ${ordenarPorIa ? 'text-violet-600' : 'text-slate-400'}`} />
          <span>{ordenarPorIa ? 'Ranking IA: Mayor a Menor' : 'Ordenar por Ranking IA'}</span>
          <ArrowUpDown className="w-3 h-3" />
        </button>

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
      </div>

      {/* 4. TABLA DE RESULTADOS CON PUNTAJE IA (1 A 100) */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Ranking / Postulante</th>
                <th className="py-3 px-4">Familia / Cargo</th>
                <th className="py-3 px-4 w-72">Puntaje CV con IA (1-100)</th>
                <th className="py-3 px-4">Currículum</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {postulantesMostrados.map((p, idx) => {
                const inicial = p.nombre ? p.nombre.charAt(0).toUpperCase() : 'P';
                const nombreCv =
                  p.cv && p.cv.length > 18 ? p.cv.substring(0, 16) + '...' : p.cv || 'CV.pdf';
                const puntaje = normalizarPuntajeIa(p.puntajeIa);
                const categoria = obtenerCategoriaPuntajeIa(puntaje, p.resumenIa);
                const posicion = idx + 1;

                return (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Ranking + Nombre y contacto */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        {ordenarPorIa && (
                          <span
                            className={`w-6 h-6 rounded-full text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                              posicion === 1
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : posicion === 2
                                ? 'bg-slate-200 text-slate-800'
                                : posicion === 3
                                ? 'bg-orange-100 text-orange-800'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            #{posicion}
                          </span>
                        )}
                        <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center shrink-0">
                          {inicial}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{p.nombre}</div>
                          <div className="text-[11px] text-slate-500">{p.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* Cargo y Familia */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{p.cargo}</div>
                      <div className="flex flex-wrap items-center gap-1 mt-0.5">
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-medium">
                          {p.familia}
                        </span>
                        {(p.origenCandidato || p.sharePointFolderUrl || p.sharePointCvUrl) && (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
                            {p.origenCandidato || 'Microsoft Forms'}
                          </span>
                        )}
                      </div>
                      {(p.reclutador || p.ubicacionCargo || p.ceco) && (
                        <div className="text-[10px] text-slate-500 mt-1 space-x-2">
                          {p.reclutador && <span>Rec: {p.reclutador}</span>}
                          {p.ubicacionCargo && <span>• {p.ubicacionCargo}</span>}
                          {p.ceco && <span>• CECO {p.ceco}</span>}
                        </div>
                      )}
                    </td>

                    {/* Puntaje IA 1-100 + Barra + Resumen */}
                    <td className="py-3.5 px-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-black text-slate-900">
                              {puntaje > 0 || categoria.nivel === 'invalido' ? `${puntaje}/100` : '—'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${categoria.claseBadge}`}
                            >
                              {categoria.etiqueta}
                            </span>
                          </div>

                          <button
                            type="button"
                            disabled={analizandoId === p.id}
                            onClick={() => ejecutarAnalisisIndividual(p.id)}
                            title="Re-analizar CV con Gemini IA"
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-violet-700 hover:text-violet-900 bg-violet-50 hover:bg-violet-100 px-2 py-0.5 rounded border border-violet-200 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {analizandoId === p.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Sparkles className="w-3 h-3" />
                            )}
                            <span>IA</span>
                          </button>
                        </div>

                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${categoria.claseBarra}`}
                            style={{ width: `${puntaje}%` }}
                          />
                        </div>

                        {p.resumenIa && (
                          <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                            {p.resumenIa}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Botón Descargar CV + Enlaces SharePoint */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col items-start gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDescargarCv(p.id)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white hover:bg-teal-50 border border-teal-200 text-teal-700 text-[11px] font-medium transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-teal-600" />
                          <span>{p.sharePointCvUrl ? 'Abrir CV (SharePoint)' : nombreCv}</span>
                          {p.sharePointCvUrl && <ExternalLink className="w-3 h-3 text-teal-600" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => setCarpetaPostulante(p)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold cursor-pointer"
                        >
                          <FolderLock className="w-3 h-3 text-teal-700" />
                          <span>{p.codigoCarpeta || `CARP-2026-${String(p.id || '0').padStart(4, '0')}`}</span>
                        </button>

                        {p.sharePointFolderUrl && (
                          <a
                            href={p.sharePointFolderUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-700 hover:text-sky-900 hover:underline"
                          >
                            <FolderOpen className="w-3 h-3" />
                            <span>Carpeta SharePoint</span>
                          </a>
                        )}

                        {Array.isArray(p.documentosSharePoint) && p.documentosSharePoint.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {p.documentosSharePoint.map((doc, i) => (
                              <a
                                key={`${p.id}-doc-${i}`}
                                href={doc.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] text-slate-700"
                              >
                                <span>{doc.nombre}</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Iniciar Solicitud (solo Evaluador) */}
                    <td className="py-3.5 px-4 text-right">
                      {(usuarioActual?.rol || 'EVALUADOR').toUpperCase() === 'EVALUADOR' ? (
                        <Link
                          to={`/solicitudes/nueva?postulanteId=${p.id}`}
                          className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-medium text-[11px] px-3 py-1.5 rounded-md transition-colors cursor-pointer shadow-xs"
                        >
                          <FilePlus className="w-3.5 h-3.5" />
                          <span>Iniciar Solicitud</span>
                        </Link>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium">Solo consulta</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {postulantesMostrados.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-400">
                    No se encontraron postulantes con los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CarpetaPrivadaModal
        postulante={carpetaPostulante}
        onClose={() => setCarpetaPostulante(null)}
      />
    </div>
  );
};

export default PostulantesView;
