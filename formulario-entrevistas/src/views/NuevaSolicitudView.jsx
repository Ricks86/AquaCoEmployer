import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';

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
  const { postulantes, handleCreateSolicitud } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // 1. Obtener el ID de postulante pasado en la URL si viene desde la tabla de postulantes
  const idPostulanteUrl = searchParams.get('postulanteId') || '';

  // 2. Estados locales del formulario
  const [selectedPostulanteId, setSelectedPostulanteId] = useState(idPostulanteUrl);
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [responsable, setResponsable] = useState('Psic. Valeria Lagos');
  const [observaciones, setObservaciones] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Si el query param en la URL cambia, actualizamos el estado
  useEffect(() => {
    if (idPostulanteUrl) {
      setSelectedPostulanteId(idPostulanteUrl);
    }
  }, [idPostulanteUrl]);

  // Buscamos el postulante seleccionado en el listado global para autocompletar cargo y familia
  const postulanteSeleccionado = postulantes.find(
    (p) => String(p.id) === String(selectedPostulanteId)
  );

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
          {/* Seleccionar Postulante */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Seleccionar Postulante *
            </label>
            <select
              value={selectedPostulanteId}
              onChange={(e) => setSelectedPostulanteId(e.target.value)}
              required
              className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 bg-white"
            >
              <option value="">Selecciona un postulante recibido...</option>
              {postulantes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} - {p.cargo}
                </option>
              ))}
            </select>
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
