import { normalizarEmail } from '../normalizarEmail';

/**
 * SERVICIO CENTRALIZADO DE ENVÍO DE CORREOS TRANSACCIONALES CON RESEND
 *
 * Utiliza el proxy de desarrollo configurado en Vite (/resend-proxy) para:
 * 1. Evitar bloqueos de CORS generados por llamadas directas desde el navegador a la API de Resend.
 * 2. Permitir el uso de un buzón de prueba (Sandbox) en cuentas gratuitas sin dominio verificado.
 * 3. Ejecutar de forma no bloqueante con manejo silencioso de errores para garantizar
 *    que los flujos de la aplicación (postulación, evaluación, etc.) nunca se interrumpan.
 *
 * @param {Object} params
 * @param {string} params.to - Correo destinatario del candidato o evaluador.
 * @param {string} params.subject - Asunto del correo.
 * @param {string} params.html - Cuerpo del correo en formato HTML.
 * @returns {Promise<Object|boolean>} Objeto de resultado no bloqueante.
 */
export const enviarCorreo = async ({ to, subject, html }) => {
  const apiKey = import.meta.env.VITE_RESEND_API_KEY;
  const remitente =
    import.meta.env.VITE_RESEND_FROM || 'AquaChile Seleccion <onboarding@resend.dev>';
  const testTo = import.meta.env.VITE_RESEND_TEST_TO;

  // 1. Manejo de Fallback y Modo Sandbox (Cuentas gratuitas de Resend)
  // Si se define un correo de prueba en .env, se sobrescribe el destinatario para evitar el error HTTP 403
  let destinatarioFinal = to;
  if (testTo && testTo.trim() !== '' && !testTo.includes('tu_correo@ejemplo.com')) {
    destinatarioFinal = testTo.trim();
  }

  // Normalizar el correo destinatario final
  destinatarioFinal = normalizarEmail(destinatarioFinal);

  // 2. Validación preventiva si no hay API Key configurada
  if (!apiKey || apiKey.trim() === '') {
    console.warn(
      '[Resend Service] VITE_RESEND_API_KEY no está configurada en .env. Se simula el envío del correo en consola:',
      {
        para: destinatarioFinal || '(sin destinatario)',
        asunto: subject,
      }
    );
    return { success: true, simulated: true, message: 'Simulado por falta de API Key' };
  }

  // Si no hay correo destinatario válido, avisamos y salimos sin romper la ejecución
  if (!destinatarioFinal) {
    console.warn('[Resend Service] No se proporcionó una dirección de correo válida para el envío.');
    return { success: true, simulated: true, message: 'Dirección de correo vacía' };
  }

  // 3. Petición HTTP al proxy local de Vite
  try {
    const respuesta = await fetch('/resend-proxy/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: remitente,
        to: [destinatarioFinal],
        subject: subject || 'Notificación - AquaChile SAC',
        html: html || '<p>Notificación del sistema AquaChile.</p>',
      }),
    });

    if (!respuesta.ok) {
      const errorData = await respuesta.json().catch(() => ({}));
      console.warn(
        `[Resend Service Warning] La API de Resend retornó un estado ${respuesta.status}:`,
        errorData
      );
      // Retornamos éxito aparente para proteger la experiencia de usuario
      return { success: true, status: respuesta.status, simulated: true, error: errorData };
    }

    const data = await respuesta.json();
    console.log('[Resend Service] Correo enviado exitosamente:', data);
    return { success: true, id: data.id };
  } catch (error) {
    // Manejo Silencioso de Errores: registramos advertencia pero nunca lanzamos excepción (throw)
    console.warn('[Resend Service Error] No se pudo enviar el correo vía Resend:', error.message);
    return { success: true, simulated: true, error: error.message };
  }
};

/* =========================================================================================
 * 📘 GUÍA DE PRUEBA Y CONFIGURACIÓN PARA EL DESARROLLADOR:
 * =========================================================================================
 *
 * 1. OBTENER TU API KEY GRATUITA:
 *    - Ingresa a https://resend.com y crea una cuenta gratuita.
 *    - Ve a la sección "API Keys" (https://resend.com/api-keys) y genera una nueva clave (ej. re_12345...).
 *
 * 2. CONFIGURAR EL ARCHIVO LOCAL:
 *    - En la carpeta "formulario-entrevistas", asegúrate de tener tu archivo ".env" (ignorado por Git).
 *    - Agrega tu clave:
 *         VITE_RESEND_API_KEY=re_tu_clave_aqui
 *         VITE_RESEND_FROM=AquaChile Seleccion <onboarding@resend.dev>
 *         VITE_RESEND_TEST_TO=tu_mismo_correo_de_registro@gmail.com
 *
 * 3. RESTRICCIÓN DE CUENTAS GRATUITAS (MODO SANDBOX):
 *    - Si tu dominio no está verificado en DNS, Resend únicamente permite enviar correos a la MISMA
 *      dirección de correo con la que te registraste en la plataforma.
 *    - Por ello, VITE_RESEND_TEST_TO redirige automáticamente todos los correos de prueba hacia tu cuenta
 *      para evitar el error HTTP 403 Forbidden.
 *
 * 4. COMPROBACIÓN EN VIVO:
 *    - Inicia el frontend con: npm run dev
 *    - Completa una postulación en /postular o aprueba un candidato en /solicitudes/:id.
 *    - Revisa la bandeja de entrada o la pestaña "Emails" en tu dashboard de resend.com.
 * ========================================================================================= */
