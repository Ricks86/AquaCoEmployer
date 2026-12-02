import React from 'react';

/**
 * COMPONENTE: StatusBadge.jsx
 * 
 * Componente presentacional (UI) reutilizable.
 * Muestra una pastilla visual coloreada con un punto según el estado de la solicitud.
 */

// Estilos de los 4 estados principales solicitados (+ rechazado)
const ESTADO_EN_EVALUACION = {
  estilo: 'bg-blue-100 text-blue-700 border-blue-200',
  punto: 'bg-blue-500',
  etiqueta: 'En evaluación',
};

const ESTADO_POR_AGENDAR = {
  estilo: 'bg-amber-100 text-amber-800 border-amber-200',
  punto: 'bg-amber-500',
  etiqueta: 'Por agendar',
};

const ESTADO_AGENDADO = {
  estilo: 'bg-violet-100 text-violet-800 border-violet-200',
  punto: 'bg-violet-500',
  etiqueta: 'Agendado',
};

const ESTADO_FINALIZADO = {
  estilo: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  punto: 'bg-emerald-500',
  etiqueta: 'Finalizado',
};

const ESTADO_APROBADO = {
  estilo: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  punto: 'bg-emerald-500',
  etiqueta: 'Aprobado',
};

const ESTADO_RECHAZADO = {
  estilo: 'bg-rose-100 text-rose-800 border-rose-200',
  punto: 'bg-rose-500',
  etiqueta: 'Rechazado',
};

// Diccionario que vincula estados actuales y alias heredados
const CONFIG_ESTADOS = {
  'en evaluación': ESTADO_EN_EVALUACION,
  'en proceso': ESTADO_EN_EVALUACION,
  'evaluando': ESTADO_EN_EVALUACION,

  'por agendar': ESTADO_POR_AGENDAR,
  'pendiente': ESTADO_POR_AGENDAR,

  'agendado': ESTADO_AGENDADO,

  'finalizado': ESTADO_FINALIZADO,
  'finalizada': ESTADO_FINALIZADO,
  'aprobado': ESTADO_APROBADO,

  'rechazado': ESTADO_RECHAZADO,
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
