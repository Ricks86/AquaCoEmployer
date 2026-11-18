import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { enviarCorreo } from '../services/resendService';
import { plantillaCitacionEntrevista } from '../templates/emailTemplates';

/**
 * VISTA: NuevaSolicitudView.jsx
 * 
 * Formulario para crear una solicitud de evaluación a partir de un postulante:
 * 1. Lee query parameters con useSearchParams() (?postulanteId=X).
 * 2. Autocompleta automáticamente el Cargo y Familia al seleccionar un postulante.
 * 3. Al enviar el formulario, guarda en Oracle DB vía Spring Boot.
 * 4. Tras guardar con éxito, usa useNavigate() para redirigir automáticamente a /solicitudes.
 */
const NuevaSolicitudView = () => {
  const { postulantes, handleCreateSolicitud, usuarioActual } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // 1. Obtener el ID de postulante pasado en la URL si viene desde la tabla de postulantes
  const idPostulanteUrl = searchParams.get('postulanteId') || '';

  // 2. Estados locales del formulario
  const [selectedPostulanteId, setSelectedPostulanteId] = useState(idPostulanteUrl);
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [responsable, setResponsable] = useState(usuarioActual?.nombre || 'Psic. Valeria Lagos');
  const [observaciones, setObservaciones] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Search box: texto de búsqueda y visibilidad del desplegable
  const [searchText, setSearchText] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);

  // Cierra el dropdown cuando el usuario hace clic fuera del componente
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Si el query param en la URL cambia, actualizamos el estado y el texto mostrado
  useEffect(() => {
    if (idPostulanteUrl) {
      setSelectedPostulanteId(idPostulanteUrl);
      const p = postulantes.find((postulante) => String(postulante.id) === String(idPostulanteUrl));
      if (p) setSearchText(`${p.nombre} — ${p.cargo}`);
    }
  }, [idPostulanteUrl, postulantes]);

  // Buscamos el postulante seleccionado en el listado global para autocompletar cargo y familia
  const postulanteSeleccionado = postulantes.find(
    (p) => String(p.id) === String(selectedPostulanteId)
  );

  // Lista filtrada en tiempo real según el texto del search box
  const postulantesFiltrados = postulantes.filter((p) => {
    const q = searchText.toLowerCase();
    return (
      p.nombre?.toLowerCase().includes(q) ||
      p.cargo?.toLowerCase().includes(q) ||
      p.familia?.toLowerCase().includes(q)
    );
  });

  // 3. Manejador de envío del formulario
  const handleSubmit = async (e) => {
    e.preventDefault(); // Previene que la página se recargue

    if (!postulanteSeleccionado) {
      alert('Por favor selecciona un postulante de la lista.');
      return;
    }

    setIsSubmitting(true);

    const guardadoExitoso = await handleCreateSolicitud({
      postulanteId: postulanteSeleccionado.id,
      postulanteNombre: postulanteSeleccionado.nombre,
      cargo: postulanteSeleccionado.cargo,
      familia: postulanteSeleccionado.familia,
      fecha,
      responsable,
      observaciones,
    });

    setIsSubmitting(false);

    // Navegación programática hacia el listado de solicitudes
    if (guardadoExitoso) {
      // Envío asíncrono de citación por correo al postulante (no bloquea al usuario)
      if (postulanteSeleccionado.email) {
        enviarCorreo({
          to: postulanteSeleccionado.email,
          subject: `Invitación a Entrevista Psicolaboral - AquaChile (${postulanteSeleccionado.cargo || 'Evaluación'})`,
          html: plantillaCitacionEntrevista(
            postulanteSeleccionado.nombre,
            postulanteSeleccionado.cargo,
            fecha,
            responsable
          ),
        });
      }

      navigate('/solicitudes');
    }
  };

  return (
    <div className="space-y-4 max-w-3xl">
      {/* Botón para volver atrás */}
      <Link
        to="/solicitudes"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Volver a Solicitudes</span>
      </Link>

      {/* Título de la vista */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">Crear Nueva Solicitud de Evaluación</h1>
        <p className="text-xs text-slate-500 mt-1">
          Asocia un postulante recibido para iniciar su proceso de pruebas psicolaborales.
        </p>
      </div>

      {/* Formulario */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Search Box de Postulante */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Buscar Postulante *
            </label>
            <div className="relative" ref={searchRef}>
              {/* Input de búsqueda */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => {
                    setSearchText(e.target.value);
                    setSelectedPostulanteId('');
                    setShowDropdown(true);
                  }}
                  onFocus={() => setShowDropdown(true)}
                  placeholder="Escribe nombre, cargo o familia..."
                  className="w-full py-2 pl-9 pr-8 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 bg-white"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchText('');
                      setSelectedPostulanteId('');
                      setShowDropdown(false);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Dropdown de resultados */}
              {showDropdown && (
                <ul className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-52 overflow-y-auto">
                  {postulantesFiltrados.length === 0 ? (
                    <li className="px-3 py-2 text-xs text-slate-500 italic">
                      Sin resultados para &ldquo;{searchText}&rdquo;
                    </li>
                  ) : (
                    postulantesFiltrados.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPostulanteId(p.id);
                            setSearchText(`${p.nombre} — ${p.cargo}`);
                            setShowDropdown(false);
                          }}
                          className={`w-full text-left px-3 py-2 cursor-pointer text-xs hover:bg-teal-50 hover:text-teal-700 transition-colors ${
                            String(selectedPostulanteId) === String(p.id)
                              ? 'bg-teal-50 text-teal-700 font-semibold'
                              : 'text-slate-700'
                          }`}
                        >
                          <span className="font-semibold">{p.nombre}</span>
                          <span className="text-slate-400 ml-2">
                            {p.cargo} · {p.familia}
                          </span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>
          </div>

          {/* Campos automáticos: Cargo y Familia */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Cargo a Postular (Automático)
              </label>
              <input
                type="text"
                readOnly
                value={postulanteSeleccionado ? postulanteSeleccionado.cargo : ''}
                placeholder="Selecciona un postulante arriba"
                className="w-full py-2 px-3 border border-slate-200 rounded-md text-xs text-slate-600 bg-slate-50 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Familia de Cargo (Automática)
              </label>
              <input
                type="text"
                readOnly
                value={postulanteSeleccionado ? postulanteSeleccionado.familia : ''}
                placeholder="Selecciona un postulante arriba"
                className="w-full py-2 px-3 border border-slate-200 rounded-md text-xs text-slate-600 bg-slate-50 cursor-not-allowed"
              />
            </div>
          </div>

          {/* Fecha y Evaluador */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Fecha de Solicitud *
              </label>
              <input
                type="date"
                required
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Responsable / Evaluador Asignado *
              </label>
              <input
                type="text"
                required
                value={responsable}
                onChange={(e) => setResponsable(e.target.value)}
                className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 bg-white"
              />
            </div>
          </div>

          {/* Estado Inicial informativo */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Estado Inicial</label>
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2 rounded-md font-semibold text-xs">
              Pendiente (Por agendar)
            </div>
          </div>

          {/* Observaciones iniciales */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Observaciones Iniciales
            </label>
            <textarea
              rows={3}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Comentarios del requerimiento del área solicitante en AquaChile..."
              className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            />
          </div>

          {/* Botones de acción */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Link
              to="/solicitudes"
              className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-md text-xs font-medium cursor-pointer transition-colors"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs px-4 py-2 rounded-md transition-colors shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Guardando...' : 'Crear Solicitud'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NuevaSolicitudView;
