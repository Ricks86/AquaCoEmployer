import React, { useState, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Waves,
  UploadCloud,
  Send,
  Search,
  MapPin,
  Briefcase,
  Calendar,
  Users,
  CheckCircle2,
  X,
  Eye,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { enviarCorreo } from '../services/resendService';
import { plantillaPostulacionRecibida } from '../templates/emailTemplates';

/**
 * VISTA: PortalPostulacionView.jsx
 * 
 * Vista pública donde los candidatos exploran ofertas laborales publicadas y postulan:
 * 1. Buscador y filtros de ofertas publicadas (área, modalidad, texto libre).
 * 2. Modal de detalle completo de oferta (requisitos, funciones, beneficios, vacantes, fechas).
 * 3. Formulario controlado con vinculación automática a la oferta seleccionada (`ofertaId`).
 */
const FAMILIAS = [
  'Tecnología/TI',
  'Operaciones y Logística',
  'Recursos Humanos',
  'Finanzas y Contabilidad',
  'Ventas y Marketing',
];

const PortalPostulacionView = () => {
  const { handlePortalPostulacion, backendStatus, ofertas = [] } = useApp();
  const navigate = useNavigate();

  // Filtros de ofertas públicas
  const [busquedaOferta, setBusquedaOferta] = useState('');
  const [filtroFamiliaOferta, setFiltroFamiliaOferta] = useState('');
  const [filtroModalidadOferta, setFiltroModalidadOferta] = useState('');
  const [ofertaDetalle, setOfertaDetalle] = useState(null);
  const [ofertaSeleccionada, setOfertaSeleccionada] = useState(null);

  const ofertasPublicadas = useMemo(() => {
    const q = busquedaOferta.trim().toLowerCase();
    return (ofertas || []).filter((o) => {
      const esPublicada = !o.estado || o.estado.toUpperCase() === 'PUBLICADA';
      if (!esPublicada) return false;
      const matchTexto =
        !q ||
        (o.titulo || '').toLowerCase().includes(q) ||
        (o.ubicacion || '').toLowerCase().includes(q) ||
        (o.descripcion || '').toLowerCase().includes(q) ||
        (o.requisitos || '').toLowerCase().includes(q);
      const matchFam = !filtroFamiliaOferta || o.familia === filtroFamiliaOferta;
      const matchMod = !filtroModalidadOferta || o.modalidad === filtroModalidadOferta;
      return matchTexto && matchFam && matchMod;
    });
  }, [ofertas, busquedaOferta, filtroFamiliaOferta, filtroModalidadOferta]);

  // Estados locales para cada campo del formulario
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [tel, setTel] = useState('');
  const [familia, setFamilia] = useState('');
  const [cargo, setCargo] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [file, setFile] = useState(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Referencia para simular el click en el input file oculto
  const fileInputRef = useRef(null);
  const formRef = useRef(null);

  const seleccionarOfertaParaPostular = (oferta) => {
    setOfertaSeleccionada(oferta);
    setCargo(oferta.titulo || '');
    setFamilia(oferta.familia || '');
    setOfertaDetalle(null);
    formRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  // Manejo de la selección de archivo de CV
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  // Envío del formulario
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!termsAccepted) {
      alert('Debes autorizar a AquaChile para procesar tus antecedentes laborales.');
      return;
    }

    setIsSubmitting(true);

    const guardadoExitoso = await handlePortalPostulacion({
      nombre,
      email,
      tel,
      cargo,
      familia,
      observaciones,
      file,
      ofertaId: ofertaSeleccionada?.id ?? null,
    });

    setIsSubmitting(false);

    if (guardadoExitoso) {
      // En modo offline (sin backend), enviamos confirmación desde el cliente
      if (!backendStatus.connected) {
        enviarCorreo({
          to: email,
          subject: `¡Hemos recibido tu postulación a AquaChile! - ${cargo || 'Postulante'}`,
          html: plantillaPostulacionRecibida(nombre, cargo),
        });
      }

      // Redirigimos al panel de postulantes para ver el nuevo registro
      navigate('/postulantes');
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* 1. NAVEGACIÓN SUPERIOR */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            ENTORNO EXTERNO
          </span>
          <span className="text-xs text-slate-500">Portal Público de Empleos (/postular)</span>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-md text-xs font-medium cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
          <span>Volver al Panel Interno RRHH</span>
        </Link>
      </div>

      {/* 2. BANNER HERO */}
      <div className="bg-gradient-to-br from-[#0b1329] to-[#0f172a] text-white p-7 rounded-2xl shadow-md">
        <div className="flex items-center gap-3 mb-3">
          <div className="bg-teal-600 p-2 rounded-lg">
            <Waves className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-extrabold text-base text-white">AquaChile • Trabaja con Nosotros</div>
            <div className="text-xs text-teal-300">
              Líderes en acuicultura sustentable y desarrollo de talentos
            </div>
          </div>
        </div>
        <h2 className="text-xl sm:text-2xl font-black mb-1.5">
          Postulación a Oportunidades Laborales
        </h2>
        <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
          Completa tus antecedentes profesionales para incorporarte a nuestros procesos de selección.
          Tu postulación ingresará automáticamente al equipo de Gestión de Personas.
        </p>
      </div>

      {/* 2.5. CATÁLOGO DE OFERTAS LABORALES VIGENTES */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-teal-600" />
              Ofertas Laborales Vigentes ({ofertasPublicadas.length})
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Explora nuestras vacantes activas, revisa sus requisitos y postula directamente.
            </p>
          </div>
          {ofertaSeleccionada && (
            <button
              type="button"
              onClick={() => setOfertaSeleccionada(null)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full hover:bg-teal-100 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Postulando a: {ofertaSeleccionada.titulo}
              <X className="w-3 h-3 ml-1" />
            </button>
          )}
        </div>

        {/* Buscador y filtros */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busquedaOferta}
              onChange={(e) => setBusquedaOferta(e.target.value)}
              placeholder="Buscar cargo, ciudad o requisito..."
              aria-label="Buscar ofertas laborales"
              className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500"
            />
          </div>
          <select
            value={filtroFamiliaOferta}
            onChange={(e) => setFiltroFamiliaOferta(e.target.value)}
            aria-label="Filtrar ofertas por área"
            className="py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-700 bg-white focus:outline-none focus:border-teal-500"
          >
            <option value="">Todas las áreas</option>
            {FAMILIAS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <select
            value={filtroModalidadOferta}
            onChange={(e) => setFiltroModalidadOferta(e.target.value)}
            aria-label="Filtrar ofertas por modalidad"
            className="py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-700 bg-white focus:outline-none focus:border-teal-500"
          >
            <option value="">Todas las modalidades</option>
            <option value="Presencial">Presencial</option>
            <option value="Híbrido">Híbrido</option>
            <option value="Remoto">Remoto</option>
          </select>
        </div>

        {/* Listado de tarjetas de ofertas */}
        {ofertasPublicadas.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No se encontraron ofertas publicadas con los filtros seleccionados. Puedes enviar una postulación espontánea en el formulario inferior.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ofertasPublicadas.map((oferta) => {
              const seleccionada = ofertaSeleccionada?.id === oferta.id;
              return (
                <div
                  key={oferta.id}
                  className={`border rounded-xl p-4 flex flex-col justify-between gap-3 transition-all ${
                    seleccionada
                      ? 'border-teal-500 bg-teal-50/40 ring-1 ring-teal-500'
                      : 'border-slate-200 bg-white hover:border-teal-300'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-sm text-slate-900">{oferta.titulo}</h4>
                      <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                        {oferta.modalidad || 'Presencial'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="w-3 h-3 text-slate-400" />
                        {oferta.familia}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {oferta.ubicacion || 'Puerto Montt'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3 h-3 text-slate-400" />
                        {oferta.vacantes || 1} vacante(s)
                      </span>
                      {oferta.fechaCierre && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          Cierra: {oferta.fechaCierre}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-2">{oferta.descripcion}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <span className="text-[11px] font-semibold text-slate-700">
                      {oferta.rangoSalarial || 'Renta acorde al mercado'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setOfertaDetalle(oferta)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        Ver detalle
                      </button>
                      <button
                        type="button"
                        onClick={() => seleccionarOfertaParaPostular(oferta)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-md cursor-pointer"
                      >
                        Postular a esta Oferta
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de detalle de oferta */}
      {ofertaDetalle && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalle de oferta ${ofertaDetalle.titulo}`}
        >
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                  {ofertaDetalle.familia} • {ofertaDetalle.modalidad || 'Presencial'}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1.5">
                  {ofertaDetalle.titulo}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {ofertaDetalle.ubicacion} • {ofertaDetalle.vacantes || 1} vacante(s) • Publicada:{' '}
                  {ofertaDetalle.fechaPublicacion || 'Vigente'} • Cierre:{' '}
                  {ofertaDetalle.fechaCierre || 'Abierta'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOfertaDetalle(null)}
                aria-label="Cerrar detalle de oferta"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-slate-700 leading-relaxed">
              <div>
                <h4 className="font-bold text-slate-900 mb-1">Descripción del Cargo</h4>
                <p>{ofertaDetalle.descripcion}</p>
              </div>
              {ofertaDetalle.funciones && (
                <div>
                  <h4 className="font-bold text-slate-900 mb-1">Principales Funciones</h4>
                  <p className="whitespace-pre-line">{ofertaDetalle.funciones}</p>
                </div>
              )}
              {ofertaDetalle.requisitos && (
                <div>
                  <h4 className="font-bold text-slate-900 mb-1">Requisitos</h4>
                  <p className="whitespace-pre-line">{ofertaDetalle.requisitos}</p>
                </div>
              )}
              {ofertaDetalle.beneficios && (
                <div>
                  <h4 className="font-bold text-slate-900 mb-1">Beneficios AquaChile</h4>
                  <p className="whitespace-pre-line">{ofertaDetalle.beneficios}</p>
                </div>
              )}
              {ofertaDetalle.rangoSalarial && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 font-semibold text-slate-800">
                  Renta referencial: {ofertaDetalle.rangoSalarial}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setOfertaDetalle(null)}
                className="px-4 py-2 border border-slate-200 rounded-md font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => seleccionarOfertaParaPostular(ofertaDetalle)}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-md cursor-pointer"
              >
                Postular a esta Oferta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. FORMULARIO DE POSTULACIÓN */}
      <div ref={formRef} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Datos Personales y de Contacto</h3>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Ingresa tus datos fidedignos para contactarte ante entrevistas.
              </p>
            </div>
            {ofertaSeleccionada && (
              <span className="text-[11px] font-semibold bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 rounded-md">
                Oferta vinculada: {ofertaSeleccionada.titulo}
              </span>
            )}
          </div>

          {/* Nombre Completo */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nombre Completo *
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Camila Morales Sepúlveda"
              className="w-full py-2.5 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            />
          </div>

          {/* Correo y Teléfono */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Correo Electrónico de Contacto *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu.nombre@ejemplo.com"
                className="w-full py-2.5 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Teléfono Móvil (WhatsApp) *
              </label>
              <input
                type="text"
                required
                value={tel}
                onChange={(e) => setTel(e.target.value)}
                placeholder="+56 9 8765 4321"
                className="w-full py-2.5 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Área y Cargo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Área o Familia de Cargo *
              </label>
              <select
                required
                value={familia}
                onChange={(e) => setFamilia(e.target.value)}
                className="w-full py-2.5 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 bg-white"
              >
                <option value="">Selecciona un área laboral...</option>
                {FAMILIAS.map((fam) => (
                  <option key={fam} value={fam}>
                    {fam}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Cargo Específico al que Postulas *
              </label>
              <input
                type="text"
                required
                value={cargo}
                onChange={(e) => setCargo(e.target.value)}
                placeholder="Ej. Supervisor de Centro o Técnico de Planta"
                className="w-full py-2.5 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Subir CV */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Adjuntar Currículum Vitae (CV) * (.pdf, .doc, .docx)
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-teal-300 bg-teal-50/50 hover:bg-teal-50 rounded-xl p-6 text-center cursor-pointer transition-all"
            >
              <div className="bg-teal-100 w-11 h-11 rounded-full flex items-center justify-center mx-auto mb-2 text-teal-700">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div className="font-bold text-teal-900 text-xs">
                {file ? `Archivo seleccionado: ${file.name}` : 'Haz clic para subir tu CV aquí'}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Formatos permitidos: PDF o Word (máx 15MB)
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* Resumen / Motivación */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Breve Resumen de Experiencia / Motivación (Opcional)
            </label>
            <textarea
              rows={3}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Cuéntanos brevemente sobre tus principales logros y disponibilidad..."
              className="w-full py-2 px-3 border border-slate-300 rounded-md text-xs text-slate-800 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            />
          </div>

          {/* Checkbox Términos */}
          <div className="pt-2">
            <label className="flex items-start gap-2.5 cursor-pointer select-none text-slate-600">
              <input
                type="checkbox"
                required
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5 rounded text-teal-600 focus:ring-teal-500"
              />
              <span className="text-[11px] leading-relaxed">
                Autorizo a AquaChile a almacenar y procesar mis datos personales para fines de selección.
              </span>
            </label>
          </div>

          {/* Botones de acción */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Link
              to="/"
              className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-md text-xs font-medium cursor-pointer transition-colors"
            >
              Cancelar y Salir
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs px-5 py-2.5 rounded-md transition-colors shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Enviando...' : 'Enviar mi Postulación'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PortalPostulacionView;
