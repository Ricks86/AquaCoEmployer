import React, { useState, useEffect } from 'react';
import { Briefcase, Plus, Edit3, Eye, EyeOff, Lock, CheckCircle2, MapPin, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';

const FAMILIAS = [
  'Tecnología/TI',
  'Operaciones y Logística',
  'Recursos Humanos',
  'Finanzas y Contabilidad',
  'Ventas y Marketing',
];

const FORM_INICIAL = {
  titulo: '',
  familia: 'Tecnología/TI',
  ubicacion: '',
  modalidad: 'Presencial',
  fechaPublicacion: new Date().toISOString().slice(0, 10),
  fechaCierre: '',
  vacantes: 1,
  rangoSalarial: '',
  requisitos: '',
  funciones: '',
  beneficios: '',
  estado: 'BORRADOR',
};

const GestionOfertasView = () => {
  const {
    ofertas,
    fetchTodasLasOfertas,
    handleGuardarOferta,
    handleCambiarEstadoOferta,
    usuarioActual,
  } = useApp();

  const rolActual = (usuarioActual?.rol || '').toUpperCase();
  const soloLecturaOfertas = rolActual !== 'JEFATURA';

  const [form, setForm] = useState(FORM_INICIAL);
  const [editId, setEditId] = useState(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    fetchTodasLasOfertas();
  }, []);

  const validar = () => {
    const errs = {};
    if (!form.titulo.trim()) errs.titulo = 'El título del cargo es obligatorio.';
    if (!form.ubicacion.trim()) errs.ubicacion = 'Indica la ubicación o faena.';
    if (!form.modalidad.trim()) errs.modalidad = 'Indica la modalidad de trabajo.';
    if (Number(form.vacantes) < 1) errs.vacantes = 'Debe haber al menos 1 vacante.';
    setErrores(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (soloLecturaOfertas || !validar()) return;
    const res = await handleGuardarOferta({ ...form, vacantes: Number(form.vacantes) || 1 }, editId);
    if (res.ok) {
      setMensaje(editId ? 'Oferta actualizada correctamente.' : 'Oferta creada correctamente.');
      setForm(FORM_INICIAL);
      setEditId(null);
      setMostrarForm(false);
    } else {
      setErrores({ general: res.message || 'No se pudo guardar la oferta.' });
    }
  };

  const onEditar = (oferta) => {
    setEditId(oferta.id);
    setForm({
      titulo: oferta.titulo || '',
      familia: oferta.familia || 'Tecnología/TI',
      ubicacion: oferta.ubicacion || '',
      modalidad: oferta.modalidad || 'Presencial',
      fechaPublicacion: oferta.fechaPublicacion || new Date().toISOString().slice(0, 10),
      fechaCierre: oferta.fechaCierre || '',
      vacantes: oferta.vacantes || 1,
      rangoSalarial: oferta.rangoSalarial || '',
      requisitos: oferta.requisitos || '',
      funciones: oferta.funciones || '',
      beneficios: oferta.beneficios || '',
      estado: oferta.estado || 'BORRADOR',
    });
    setErrores({});
    setMostrarForm(true);
  };

  const cambiarEstado = async (oferta, nuevoEstado) => {
    let motivo = '';
    if (nuevoEstado === 'CERRADA') {
      motivo = 'Cierre administrativo / cupos cubiertos';
    }
    await handleCambiarEstadoOferta(oferta.id, nuevoEstado, motivo);
    setMensaje(`Oferta "${oferta.titulo}" actualizada a ${nuevoEstado}.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Gestión de Ofertas Laborales</h1>
          <p className="text-xs text-slate-500 mt-1">
            Crea, publica, mantén en borrador o cierra convocatorias visibles en el portal público (/postular).
          </p>
        </div>
        {!soloLecturaOfertas && (
          <button
            type="button"
            data-tour="ofertas-nueva"
            onClick={() => {
              setEditId(null);
              setForm(FORM_INICIAL);
              setErrores({});
              setMostrarForm((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs px-3.5 py-2 rounded-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{mostrarForm ? 'Cancelar' : 'Nueva Oferta'}</span>
          </button>
        )}
      </div>

      {mensaje && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-4 py-2.5 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{mensaje}</span>
        </div>
      )}

      {mostrarForm && !soloLecturaOfertas && (
        <form onSubmit={onSubmit} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
          <div className="font-bold text-sm text-slate-900">
            {editId ? 'Editar Oferta Laboral' : 'Crear Nueva Oferta Laboral'}
          </div>
          {errores.general && <div className="text-rose-600 font-semibold">{errores.general}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Título del Cargo *</label>
              <input
                type="text"
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                placeholder="Ej. Jefe de Planta Secundaria"
                className="w-full py-2 px-3 border border-slate-300 rounded-md"
              />
              {errores.titulo && <span className="text-[11px] text-rose-600">{errores.titulo}</span>}
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Familia / Área *</label>
              <select
                value={form.familia}
                onChange={(e) => setForm({ ...form, familia: e.target.value })}
                className="w-full py-2 px-3 border border-slate-300 rounded-md bg-white"
              >
                {FAMILIAS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Ubicación / Centro *</label>
              <input
                type="text"
                value={form.ubicacion}
                onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                placeholder="Ej. Puerto Montt / Chiloé"
                className="w-full py-2 px-3 border border-slate-300 rounded-md"
              />
              {errores.ubicacion && <span className="text-[11px] text-rose-600">{errores.ubicacion}</span>}
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Modalidad *</label>
              <input
                type="text"
                value={form.modalidad}
                onChange={(e) => setForm({ ...form, modalidad: e.target.value })}
                placeholder="Presencial / Híbrida / Turnos 14x14"
                className="w-full py-2 px-3 border border-slate-300 rounded-md"
              />
              {errores.modalidad && <span className="text-[11px] text-rose-600">{errores.modalidad}</span>}
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Vacantes *</label>
              <input
                type="number"
                min="1"
                value={form.vacantes}
                onChange={(e) => setForm({ ...form, vacantes: e.target.value })}
                className="w-full py-2 px-3 border border-slate-300 rounded-md"
              />
              {errores.vacantes && <span className="text-[11px] text-rose-600">{errores.vacantes}</span>}
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Rango Salarial</label>
              <input
                type="text"
                value={form.rangoSalarial}
                onChange={(e) => setForm({ ...form, rangoSalarial: e.target.value })}
                placeholder="$1.800.000 - $2.200.000 CLP"
                className="w-full py-2 px-3 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Fecha Publicación</label>
              <input
                type="date"
                value={form.fechaPublicacion}
                onChange={(e) => setForm({ ...form, fechaPublicacion: e.target.value })}
                className="w-full py-2 px-3 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Fecha Cierre</label>
              <input
                type="date"
                value={form.fechaCierre}
                onChange={(e) => setForm({ ...form, fechaCierre: e.target.value })}
                className="w-full py-2 px-3 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Estado Inicial</label>
              <select
                value={form.estado}
                onChange={(e) => setForm({ ...form, estado: e.target.value })}
                className="w-full py-2 px-3 border border-slate-300 rounded-md bg-white"
              >
                <option value="BORRADOR">Borrador</option>
                <option value="PUBLICADA">Publicada</option>
                <option value="CERRADA">Cerrada</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Requisitos</label>
              <textarea rows={2} value={form.requisitos} onChange={(e) => setForm({ ...form, requisitos: e.target.value })} className="w-full py-2 px-3 border border-slate-300 rounded-md" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Funciones Principales</label>
              <textarea rows={2} value={form.funciones} onChange={(e) => setForm({ ...form, funciones: e.target.value })} className="w-full py-2 px-3 border border-slate-300 rounded-md" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Beneficios</label>
              <textarea rows={2} value={form.beneficios} onChange={(e) => setForm({ ...form, beneficios: e.target.value })} className="w-full py-2 px-3 border border-slate-300 rounded-md" />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-2 rounded-md cursor-pointer">
              {editId ? 'Actualizar Oferta' : 'Guardar Oferta'}
            </button>
          </div>
        </form>
      )}

      <div data-tour="ofertas-lista" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ofertas.map((o) => {
          const estadoUpper = (o.estado || 'BORRADOR').toUpperCase();
          const badgeClass =
            estadoUpper === 'PUBLICADA'
              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
              : estadoUpper === 'CERRADA'
              ? 'bg-rose-100 text-rose-800 border-rose-200'
              : 'bg-amber-100 text-amber-800 border-amber-200';
          return (
            <div key={o.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-teal-600" />
                    <h2 className="font-bold text-sm text-slate-900">{o.titulo}</h2>
                  </div>
                  <div className="text-[11px] text-teal-700 font-semibold mt-0.5">{o.familia}</div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}>
                  {estadoUpper}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {o.ubicacion}</span>
                <span className="inline-flex items-center gap-1"><Users className="w-3 h-3" /> {o.vacantes || 1} vacante(s)</span>
                <span>{o.modalidad}</span>
                {o.rangoSalarial && <span className="font-semibold text-slate-800">{o.rangoSalarial}</span>}
              </div>

              {o.requisitos && <p className="text-[11px] text-slate-600 line-clamp-2">{o.requisitos}</p>}

              {!soloLecturaOfertas && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 text-[11px]">
                  <button type="button" onClick={() => onEditar(o)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer">
                    <Edit3 className="w-3 h-3" /> Editar
                  </button>
                  {estadoUpper !== 'PUBLICADA' && (
                    <button type="button" onClick={() => cambiarEstado(o, 'PUBLICADA')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer">
                      <Eye className="w-3 h-3" /> Publicar
                    </button>
                  )}
                  {estadoUpper === 'PUBLICADA' && (
                    <button type="button" onClick={() => cambiarEstado(o, 'BORRADOR')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 cursor-pointer">
                      <EyeOff className="w-3 h-3" /> Despublicar
                    </button>
                  )}
                  {estadoUpper !== 'CERRADA' && (
                    <button type="button" onClick={() => cambiarEstado(o, 'CERRADA')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer">
                      <Lock className="w-3 h-3" /> Cerrar Oferta
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default GestionOfertasView;
