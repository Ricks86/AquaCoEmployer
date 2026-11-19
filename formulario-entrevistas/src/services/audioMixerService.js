/**
 * SERVICIO: audioMixerService.js
 *
 * Captura y mezcla en tiempo real el audio del micrófono del evaluador
 * y opcionalmente el audio de la pestaña de Google Meet (vía getDisplayMedia)
 * en un único MediaStream mediante la Web Audio API.
 */

let activeMicStream = null;
let activeDisplayStream = null;
let activeMixedStream = null;
let activeAudioContext = null;

/**
 * Inicia la captura del micrófono y opcionalmente mezcla el audio de la pestaña de Meet.
 *
 * @param {boolean} [incluirPestanaMeet=true] - Si es true, solicita compartir audio de la pestaña.
 * @returns {Promise<MediaStream>} Stream mezclado listo para MediaRecorder.
 */
export async function iniciarCapturaAudio(incluirPestanaMeet = true) {
  // 1. Detener cualquier sesión previa abierta
  detenerCapturaAudio();

  // 2. Captura del micrófono del evaluador
  try {
    activeMicStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
  } catch (err) {
    console.error('[AudioMixer] Error al acceder al micrófono:', err);
    throw new Error('No se pudo acceder al micrófono. Verifica los permisos del navegador.');
  }

  // 3. Si no se solicitó audio de Meet, retornamos directamente el stream del micrófono
  if (!incluirPestanaMeet) {
    activeMixedStream = activeMicStream;
    return activeMixedStream;
  }

  // 4. Intentar capturar audio de la pestaña (Google Meet)
  try {
    if (navigator.mediaDevices.getDisplayMedia) {
      activeDisplayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true, // Requerido por la especificación de getDisplayMedia
        audio: true, // Solicita el audio de la pestaña compartida
      });

      // Detenemos de inmediato los tracks de video para no consumir memoria ni procesar imagen
      activeDisplayStream.getVideoTracks().forEach((track) => track.stop());

      // Si el usuario compartió audio en la pestaña, mezclamos ambas fuentes
      const audioTracksMeet = activeDisplayStream.getAudioTracks();
      if (audioTracksMeet.length > 0) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        activeAudioContext = new AudioContextClass();

        const destination = activeAudioContext.createMediaStreamDestination();

        // Conectar micrófono al mezclador
        const micSource = activeAudioContext.createMediaStreamSource(activeMicStream);
        micSource.connect(destination);

        // Conectar audio de Meet al mezclador
        const displaySource = activeAudioContext.createMediaStreamSource(activeDisplayStream);
        displaySource.connect(destination);

        activeMixedStream = destination.stream;
        console.log('[AudioMixer] Micrófono y pestaña de Meet mezclados exitosamente en Web Audio API.');
        return activeMixedStream;
      }
    }
  } catch (err) {
    // Si el usuario cancela la selección de pantalla o no otorga permisos de display,
    // continuamos de manera resiliente usando únicamente el micrófono.
    console.warn(
      '[AudioMixer] No se capturó pestaña de Meet (cancelado o sin audio). Continuando solo con micrófono:',
      err.message
    );
  }

  // Fallback seguro: solo micrófono
  activeMixedStream = activeMicStream;
  return activeMixedStream;
}

/**
 * Detiene todos los tracks de audio y video activos y cierra el AudioContext.
 */
export function detenerCapturaAudio() {
  if (activeMicStream) {
    activeMicStream.getTracks().forEach((t) => t.stop());
    activeMicStream = null;
  }

  if (activeDisplayStream) {
    activeDisplayStream.getTracks().forEach((t) => t.stop());
    activeDisplayStream = null;
  }

  if (activeMixedStream && activeMixedStream !== activeMicStream) {
    activeMixedStream.getTracks().forEach((t) => t.stop());
    activeMixedStream = null;
  }

  if (activeAudioContext) {
    if (activeAudioContext.state !== 'closed') {
      activeAudioContext.close().catch(() => {});
    }
    activeAudioContext = null;
  }

  console.log('[AudioMixer] Captura de audio detenida y recursos liberados.');
}

/**
 * Retorna el MediaStream activo actual si existe.
 */
export function getStreamActivo() {
  return activeMixedStream || activeMicStream || null;
}
