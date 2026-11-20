/**
 * SERVICIO: entrevistaService.js
 *
 * Comunicación REST con el backend Spring Boot para:
 * 1. Análisis de audio de preguntas con Gemini IA multimodal (/api/entrevistas/analizar-audio).
 * 2. Persistencia y sincronización de transcripciones de entrevistas (/api/entrevistas/{id}/transcripcion).
 */

const API_BASE =
  typeof window !== 'undefined' &&
  window.location.protocol.startsWith('http') &&
  window.location.port === '8080'
    ? ''
    : '';

/**
 * Envía un archivo de audio grabado por pregunta a la API de Spring Boot para
 * análisis de diarización, calificación clínica y generación de pregunta de refuerzo con Gemini IA.
 *
 * @param {Object} params
 * @param {Blob} params.audioBlob - Blob binario de audio (audio/webm).
 * @param {string} params.textoPregunta - Texto de la pregunta realizada.
 * @param {string} params.respuestaEsperada - Indicador o criterio clínico esperado para el cargo.
 * @param {string} [params.contextoPrevio] - Contexto de la primera respuesta si es un turno de refuerzo.
 * @returns {Promise<{transcripcionDiarizada: string, puntajeSugerido: number, evaluacionBreve: string, preguntaRefuerzo: string|null}>}
 */
export async function analizarAudioPregunta({
  audioBlob,
  textoPregunta,
  respuestaEsperada,
  contextoPrevio = '',
}) {
  if (!audioBlob) {
    throw new Error('No se ha proporcionado el archivo de audio para analizar.');
  }

  const formData = new FormData();
  formData.append('audio', audioBlob, 'respuesta_entrevista.webm');
  formData.append('textoPregunta', textoPregunta || '');
  formData.append('respuestaEsperada', respuestaEsperada || '');

  if (contextoPrevio && contextoPrevio.trim() !== '') {
    formData.append('contextoPrevio', contextoPrevio.trim());
  }

  const headers = {};

  // Si el usuario configuró una Gemini API Key en variables de entorno o almacenamiento local, se envía en el header
  const apiKey =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY) ||
    (typeof localStorage !== 'undefined' && (
      localStorage.getItem('aquachile_gemini_api_key') ||
      localStorage.getItem('sac_gemini_api_key') ||
      localStorage.getItem('gemini_api_key')
    )) ||
    (typeof sessionStorage !== 'undefined' && (
      sessionStorage.getItem('aquachile_gemini_api_key') ||
      sessionStorage.getItem('sac_gemini_api_key') ||
      sessionStorage.getItem('gemini_api_key')
    )) ||
    '';

  if (apiKey && apiKey.trim() !== '') {
    headers['X-Gemini-Api-Key'] = apiKey.trim();
  }

  const respuesta = await fetch(`${API_BASE}/api/entrevistas/analizar-audio`, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!respuesta.ok) {
    let errorMsg = `Error ${respuesta.status} al analizar audio con Gemini IA`;
    try {
      const errorJson = await respuesta.json();
      if (errorJson.message) errorMsg = errorJson.message;
    } catch {
      // Ignoramos error de parsing JSON
    }
    throw new Error(errorMsg);
  }

  return await respuesta.json();
}

/**
 * Guarda o actualiza la transcripción completa de la entrevista en la base de datos de Oracle.
 *
 * @param {string|number} entrevistaId - ID de la entrevista (ej: "SOL-1" o 1).
 * @param {string} transcripcionCompleta - Texto íntegro acumulado de la sesión.
 * @returns {Promise<Object>} Entrevista actualizada.
 */
export async function guardarTranscripcionCompleta(entrevistaId, transcripcionCompleta) {
  if (!entrevistaId) {
    throw new Error('ID de entrevista no proporcionado.');
  }

  const respuesta = await fetch(`${API_BASE}/api/entrevistas/${entrevistaId}/transcripcion`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcripcionCompleta: transcripcionCompleta || '' }),
  });

  if (!respuesta.ok) {
    let errorMsg = `Error ${respuesta.status} al guardar transcripción completa`;
    try {
      const errorJson = await respuesta.json();
      if (errorJson.message) errorMsg = errorJson.message;
    } catch {
      // Ignoramos error de parsing JSON
    }
    throw new Error(errorMsg);
  }

  return await respuesta.json();
}
