import React from 'react';

/**
 * COMPONENTE: StatusBadge.jsx
 * 
 * Componente presentacional (UI) reutilizable.
 * Muestra una pastilla visual coloreada con un punto según el estado de la solicitud.
 * 
 * En lugar de usar múltiples "if", usamos un diccionario/objeto para mapear
 * los estados a sus clases CSS de Tailwind de forma limpia y extensible.
 */
const CONFIG_ESTADOS = {
  // ── Estados principales ──────────────────────────────────
  'en evaluación': {
    estilo: 'bg-blue-100 text-blue-700 border-blue-200',
    punto: 'bg-blue-500',
    etiqueta: 'En evaluación',
  },
  'por agendar': {
    estilo: 'bg-amber-100 text-amber-800 border-amber-200',
    punto: 'bg-amber-500',
    etiqueta: 'Por agendar',
  },
  'agendado': {
    estilo: 'bg-violet-100 text-violet-800 border-violet-200',
    punto: 'bg-violet-500',
    etiqueta: 'Agendado',
  },
  'finalizado': {
    estilo: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    punto: 'bg-emerald-500',
    etiqueta: 'Finalizado',
  },
  // ── Alias de compatibilidad con datos existentes ─────────
  'pendiente': {
    estilo: 'bg-amber-100 text-amber-800 border-amber-200',
    punto: 'bg-amber-500',
    etiqueta: 'Por agendar',
  },
  'en proceso': {
    estilo: 'bg-blue-100 text-blue-700 border-blue-200',
    punto: 'bg-blue-500',
    etiqueta: 'En evaluación',
  },
  'evaluando': {
    estilo: 'bg-blue-100 text-blue-700 border-blue-200',
    punto: 'bg-blue-500',
    etiqueta: 'En evaluación',
  },
  'finalizada': {
    estilo: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    punto: 'bg-emerald-500',
    etiqueta: 'Finalizado',
  },
  'aprobado': {
    estilo: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    punto: 'bg-emerald-500',
    etiqueta: 'Finalizado',
  },
  'rechazado': {
    estilo: 'bg-rose-100 text-rose-800 border-rose-200',
    punto: 'bg-rose-500',
    etiqueta: 'Rechazado',
  },
};


const StatusBadge = ({ estado }) => {
  const clave = (estado || '').toLowerCase().trim();
  const config = CONFIG_ESTADOS[clave] || {
    estilo: 'bg-gray-100 text-gray-700 border-gray-200',
    punto: 'bg-gray-400',
    etiqueta: estado || 'Sin estado',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${config.estilo}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.punto}`}></span>
      {config.etiqueta}
    </span>
  );
};

export default StatusBadge;
