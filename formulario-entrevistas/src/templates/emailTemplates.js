/**
 * PLANTILLAS DE CORREO ELECTRÓNICO (HTML con Inline CSS)
 * Sistema de Selección y Atracción de Talento (SAC) - AquaChile
 *
 * Paleta corporativa:
 * - Fondo general: #f1f5f9
 * - Contenedor: #ffffff
 * - Texto principal: #334155
 * - Azul marino / Encabezado: #0b1329
 * - Verde azulado / Acentos (Teal): #0d9488
 */

/**
 * Envoltorio base para estandarizar el header, layout y footer corporativo.
 */
function contenedorBase({ tituloEncabezado, contenidoHtml }) {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${tituloEncabezado || 'AquaChile - Selección'}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #334155; -webkit-font-smoothing: antialiased;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1f5f9; padding: 32px 12px;">
    <tr>
      <td align="center">
        <!-- Tarjeta Principal -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06); border: 1px solid #e2e8f0;">
          
          <!-- Encabezado Corporativo -->
          <tr>
            <td style="background: linear-gradient(135deg, #0b1329 0%, #0f172a 100%); padding: 28px 32px; text-align: left;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td>
                    <span style="font-size: 20px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff;">
                      Aqua<span style="color: #2dd4bf;">Chile</span>
                    </span>
                    <span style="display: block; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1.5px; color: #94a3b8; margin-top: 4px;">
                      Sistema de Selección y Atracción (SAC)
                    </span>
                  </td>
                  <td align="right">
                    <span style="display: inline-block; background-color: rgba(13, 148, 136, 0.25); border: 1px solid #0d9488; color: #2dd4bf; font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 4px 10px; border-radius: 9999px;">
                      RRHH Oficial
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Cuerpo del Correo -->
          <tr>
            <td style="padding: 32px; text-align: left;">
              ${contenidoHtml}
            </td>
          </tr>

          <!-- Pie de Página -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px 32px; text-align: center;">
              <p style="margin: 0; font-size: 11px; line-height: 18px; color: #64748b;">
                Este es un mensaje generado automáticamente por la plataforma de selección de <strong>AquaChile S.A.</strong><br>
                Por favor, no respondas directamente a este remitente. Para consultas, contacta al equipo de Selección y Desarrollo de Personas.
              </p>
              <p style="margin: 8px 0 0; font-size: 10px; color: #94a3b8;">
                © ${new Date().getFullYear()} AquaChile S.A. Todos los derechos reservados.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * 1. Plantilla: Confirmación de Postulación Recibida
 * @param {string} nombre - Nombre del postulante
 * @param {string} cargo - Cargo al que postula
 */
export function plantillaPostulacionRecibida(nombre, cargo) {
  const contenidoHtml = `
    <h1 style="margin: 0 0 16px; font-size: 20px; font-weight: 700; color: #0b1329;">
      ¡Hemos recibido tu postulación, ${nombre || 'Candidato/a'}!
    </h1>
    <p style="margin: 0 0 20px; font-size: 14px; line-height: 22px; color: #334155;">
      Muchas gracias por tu interés en integrarte al equipo de <strong>AquaChile</strong>. Confirmamos que tu currículum vitae y datos de contacto han sido registrados correctamente en nuestra base de selección.
    </p>

    <!-- Caja de Resumen -->
    <div style="background-color: #f8fafc; border-left: 4px solid #0d9488; border-radius: 6px; padding: 18px 20px; margin-bottom: 24px;">
      <p style="margin: 0 0 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #0d9488;">
        Resumen de Postulación
      </p>
      <p style="margin: 0 0 4px; font-size: 14px; font-weight: 600; color: #0b1329;">
        Cargo: <span style="font-weight: 400; color: #334155;">${cargo || 'Por definir'}</span>
      </p>
      <p style="margin: 0; font-size: 14px; font-weight: 600; color: #0b1329;">
        Estado Actual: <span style="display: inline-block; background-color: #e0f2fe; color: #0369a1; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 4px; margin-left: 4px;">En Revisión Curricular</span>
      </p>
    </div>

    <h2 style="margin: 0 0 10px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #0b1329;">
      ¿Cuáles son los siguientes pasos?
    </h2>
    <ul style="margin: 0 0 24px; padding-left: 20px; font-size: 13px; line-height: 22px; color: #475569;">
      <li>Nuestro equipo de atracción y selección evaluará la concordancia de tu perfil con los requerimientos técnicos del centro o planta.</li>
      <li>Si tu perfil avanza a la siguiente fase, te convocaremos vía correo electrónico o teléfono para una <strong>entrevista psicolaboral por competencias</strong>.</li>
    </ul>

    <p style="margin: 0; font-size: 13px; line-height: 20px; color: #64748b;">
      Te deseamos el mayor de los éxitos durante este proceso.<br>
      <strong style="color: #0b1329;">Equipo de Selección AquaChile</strong>
    </p>
  `;

  return contenedorBase({
    tituloEncabezado: `Postulación Recibida - ${cargo}`,
    contenidoHtml,
  });
}

/**
 * 2. Plantilla: Citación a Entrevista Psicolaboral
 * @param {string} nombre - Nombre del candidato
 * @param {string} cargo - Cargo postulado
 * @param {string} fecha - Fecha asignada (YYYY-MM-DD)
 * @param {string} evaluador - Psicólogo o evaluador responsable
 */
export function plantillaCitacionEntrevista(nombre, cargo, fecha, evaluador) {
  const contenidoHtml = `
    <h1 style="margin: 0 0 16px; font-size: 20px; font-weight: 700; color: #0b1329;">
      Invitación a Entrevista Psicolaboral
    </h1>
    <p style="margin: 0 0 20px; font-size: 14px; line-height: 22px; color: #334155;">
      Estimado/a <strong>${nombre || 'Candidato/a'}</strong>,<br>
      Nos complace comunicarte que tus antecedentes han sido preseleccionados favorablemente para el cargo de <strong>${cargo || 'Posición en evaluación'}</strong> en AquaChile.
    </p>

    <!-- Ficha de Citación -->
    <div style="background-color: #f0fdfa; border: 1px solid #99f6e4; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
      <p style="margin: 0 0 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #0f766e;">
        Detalles de la Cita
      </p>
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size: 13px; color: #1e293b;">
        <tr>
          <td style="padding: 4px 0; font-weight: 700; width: 140px; color: #0f766e;">Fecha de Sesión:</td>
          <td style="padding: 4px 0;">${fecha || 'A coordinar'}</td>
        </tr>
        <tr>
          <td style="padding: 4px 0; font-weight: 700; color: #0f766e;">Evaluador/a:</td>
          <td style="padding: 4px 0;">${evaluador || 'Psic. Valeria Lagos'}</td>
        </tr>
        <tr>
          <td style="padding: 4px 0; font-weight: 700; color: #0f766e;">Modalidad:</td>
          <td style="padding: 4px 0;">Videoconferencia (Google Meet / Remota)</td>
        </tr>
      </table>
    </div>

    <h2 style="margin: 0 0 10px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #0b1329;">
      Recomendaciones para tu Entrevista:
    </h2>
    <ul style="margin: 0 0 24px; padding-left: 20px; font-size: 13px; line-height: 22px; color: #475569;">
      <li>Conéctate desde un lugar tranquilo y con buena conexión a internet.</li>
      <li>Ten a mano tu cédula de identidad vigente y tu currículum actualizado.</li>
      <li>La sesión contempla una entrevista por competencias e incidentes críticos con duración aproximada de 30 a 45 minutos.</li>
    </ul>

    <p style="margin: 0; font-size: 13px; line-height: 20px; color: #64748b;">
      ¡Nos vemos pronto!<br>
      <strong style="color: #0b1329;">Gerencia de Personas AquaChile</strong>
    </p>
  `;

  return contenedorBase({
    tituloEncabezado: `Citación a Entrevista - ${cargo}`,
    contenidoHtml,
  });
}

/**
 * 3. Plantilla: Dictamen y Resultado de Evaluación
 * @param {string} nombre - Nombre del candidato
 * @param {string} cargo - Cargo postulado
 * @param {string} estado - "Aprobado" | "Rechazado" | otro estado
 * @param {string} comentarios - Retroalimentación u observaciones opcionales
 */
export function plantillaDictamenEvaluacion(nombre, cargo, estado, comentarios) {
  const esAprobado = String(estado).toLowerCase().includes('aprobado');

  const titulo = esAprobado
    ? '¡Felicitaciones! Has sido calificado como APTO'
    : 'Actualización sobre tu proceso de selección';

  const badgeColor = esAprobado ? '#059669' : '#e11d48';
  const badgeBg = esAprobado ? '#ecfdf5' : '#fff1f2';
  const badgeBorder = esAprobado ? '#a7f3d0' : '#fecdd3';

  const contenidoHtml = `
    <h1 style="margin: 0 0 16px; font-size: 20px; font-weight: 700; color: #0b1329;">
      ${titulo}
    </h1>
    <p style="margin: 0 0 20px; font-size: 14px; line-height: 22px; color: #334155;">
      Estimado/a <strong>${nombre || 'Candidato/a'}</strong>,<br>
      Te informamos que ha concluido la etapa de evaluación psicolaboral para el cargo de <strong>${cargo || 'Posición en postulación'}</strong>.
    </p>

    <!-- Indicador de Dictamen -->
    <div style="background-color: ${badgeBg}; border: 1px solid ${badgeBorder}; border-radius: 8px; padding: 18px 20px; margin-bottom: 24px;">
      <p style="margin: 0 0 4px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: ${badgeColor};">
        Dictamen de Selección Psicolaboral
      </p>
      <p style="margin: 0; font-size: 18px; font-weight: 800; color: ${badgeColor};">
        ${estado || 'Evaluado'}
      </p>
    </div>

    ${
      comentarios
        ? `
        <div style="background-color: #f8fafc; border-left: 3px solid #94a3b8; border-radius: 4px; padding: 12px 16px; margin-bottom: 24px;">
          <p style="margin: 0 0 4px; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">
            Observaciones del Evaluador:
          </p>
          <p style="margin: 0; font-size: 13px; line-height: 20px; color: #334155; font-style: italic;">
            "${comentarios}"
          </p>
        </div>
      `
        : ''
    }

    ${
      esAprobado
        ? `
        <h2 style="margin: 0 0 10px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #0b1329;">
          Próximos Pasos:
        </h2>
        <p style="margin: 0 0 20px; font-size: 13px; line-height: 22px; color: #475569;">
          El equipo de Recursos Humanos se pondrá en contacto contigo en los próximos días hábiles para coordinar los exámenes médicos ocupacionales y la documentación requerida para la formalización del contrato.
        </p>
      `
        : `
        <p style="margin: 0 0 20px; font-size: 13px; line-height: 22px; color: #475569;">
          Agradecemos sinceramente el tiempo y dedicación puestos en cada una de las instancias de este proceso. Tus antecedentes permanecerán en nuestra base de talentos para futuros requerimientos acordes a tu perfil.
        </p>
      `
    }

    <p style="margin: 0; font-size: 13px; line-height: 20px; color: #64748b;">
      Atentamente,<br>
      <strong style="color: #0b1329;">Equipo de Atracción y Selección - AquaChile</strong>
    </p>
  `;

  return contenedorBase({
    tituloEncabezado: `Dictamen de Selección - ${cargo}`,
    contenidoHtml,
  });
}
