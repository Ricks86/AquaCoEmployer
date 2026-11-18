/**
 * MÓDULO: rankingIa.js
 *
 * Funciones puras, validador binario de integridad de CV y cliente Google Gemini API
 * con autodescubrimiento de modelos disponibles para puntuar del 1 al 100
 * únicamente currículums reales, legibles y no corruptos.
 */

/**
 * Estandariza un puntaje de IA dentro del rango permitido (1 a 100), o 0 si no es válido / sin CV.
 *
 * @param {number|string|null|undefined} valor
 * @returns {number}
 */
export function normalizarPuntajeIa(valor) {
  const num = Number(valor);
  if (!Number.isFinite(num) || num <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(1, Math.round(num)));
}

/**
 * Determina la categoría visual y semántica según el puntaje IA (0 a 100) y el resumen.
 *
 * @param {number} puntaje
 * @param {string} [resumenIa]
 * @returns {{ etiqueta: string, nivel: string, claseBadge: string, claseBarra: string }}
 */
export function obtenerCategoriaPuntajeIa(puntaje, resumenIa = '') {
  const p = normalizarPuntajeIa(puntaje);

  if (p >= 80) {
    return {
      etiqueta: 'Ajuste Alto',
      nivel: 'alto',
      claseBadge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      claseBarra: 'bg-emerald-500',
    };
  }

  if (p >= 50) {
    return {
      etiqueta: 'Ajuste Medio',
      nivel: 'medio',
      claseBadge: 'bg-amber-50 text-amber-800 border-amber-200',
      claseBarra: 'bg-amber-500',
    };
  }

  if (p >= 1) {
    return {
      etiqueta: 'Ajuste Bajo',
      nivel: 'bajo',
      claseBadge: 'bg-rose-50 text-rose-800 border-rose-200',
      claseBarra: 'bg-rose-500',
    };
  }

  const textoResumen = (resumenIa || '').toLowerCase();
  if (
    textoResumen.includes('corrupto') ||
    textoResumen.includes('no posee') ||
    textoResumen.includes('inválido') ||
    textoResumen.includes('no se pudo evaluar') ||
    textoResumen.includes('dañado')
  ) {
    return {
      etiqueta: 'CV Inválido / Sin CV',
      nivel: 'invalido',
      claseBadge: 'bg-rose-50 text-rose-700 border-rose-200',
      claseBarra: 'bg-rose-300',
    };
  }

  return {
    etiqueta: 'Sin evaluar',
    nivel: 'pendiente',
    claseBadge: 'bg-slate-100 text-slate-600 border-slate-200',
    claseBarra: 'bg-slate-300',
  };
}

/**
 * Ordena una lista de postulantes según su puntaje de IA (de mayor a menor por defecto).
 * Los postulantes sin CV válido (puntaje 0) quedan siempre al final.
 *
 * @param {Array<Object>} listaPostulantes
 * @param {boolean} descendente
 * @returns {Array<Object>}
 */
export function ordenarPorRankingIa(listaPostulantes, descendente = true) {
  if (!Array.isArray(listaPostulantes)) {
    return [];
  }

  return [...listaPostulantes].sort((a, b) => {
    const pA = normalizarPuntajeIa(a?.puntajeIa);
    const pB = normalizarPuntajeIa(b?.puntajeIa);
    return descendente ? pB - pA : pA - pB;
  });
}

/**
 * Valida estrictamente que los bytes de un archivo CV existan, no estén vacíos
 * y posean la firma binaria real de un documento PDF (%PDF- y %%EOF), DOCX o DOC.
 *
 * @param {Uint8Array|null|undefined} bytes
 * @param {string} nombreArchivo
 * @returns {{ valido: boolean, mimeType: string|null, motivoError: string|null }}
 */
export function validarIntegridadBytesCv(bytes, nombreArchivo) {
  if (!nombreArchivo || typeof nombreArchivo !== 'string' || !bytes || !(bytes instanceof Uint8Array) || bytes.length === 0) {
    return {
      valido: false,
      mimeType: null,
      motivoError: 'No se pudo evaluar: el postulante no posee un archivo CV físico en el servidor.',
    };
  }

  if (bytes.length < 64) {
    return {
      valido: false,
      mimeType: null,
      motivoError: 'No se pudo evaluar: el archivo CV está vacío, incompleto o corrupto.',
    };
  }

  const lower = nombreArchivo.toLowerCase();

  if (lower.endsWith('.pdf')) {
    const header = String.fromCharCode(...bytes.slice(0, 5));
    if (header !== '%PDF-') {
      return {
        valido: false,
        mimeType: null,
        motivoError: 'CV corrupto: el archivo tiene extensión .pdf pero su estructura binaria es inválida o está dañada.',
      };
    }

    const tailSlice = bytes.slice(Math.max(0, bytes.length - 1024));
    let tailStr = '';
    for (let i = 0; i < tailSlice.length; i += 1) {
      tailStr += String.fromCharCode(tailSlice[i]);
    }
    if (!tailStr.includes('%%EOF')) {
      return {
        valido: false,
        mimeType: null,
        motivoError: 'CV corrupto: el documento PDF está truncado o dañado (falta marcador %%EOF).',
      };
    }

    return { valido: true, mimeType: 'application/pdf', motivoError: null };
  }

  if (lower.endsWith('.docx')) {
    if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
      return {
        valido: true,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        motivoError: null,
      };
    }
    return {
      valido: false,
      mimeType: null,
      motivoError: 'CV corrupto: el archivo .docx no tiene una estructura válida o está dañado.',
    };
  }

  if (lower.endsWith('.doc')) {
    if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
      return { valido: true, mimeType: 'application/msword', motivoError: null };
    }
    return {
      valido: false,
      mimeType: null,
      motivoError: 'CV corrupto: el archivo .doc no tiene una estructura válida o está dañado.',
    };
  }

  return {
    valido: false,
    mimeType: null,
    motivoError: 'Formato de CV no soportado o archivo inválido.',
  };
}

function uint8ArrayToBase64(bytes) {
  let binary = '';
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

function extraerTextoDeBytesPdf(bytes) {
  if (!bytes || !(bytes instanceof Uint8Array)) return '';
  let raw = '';
  for (let i = 0; i < bytes.length; i += 1) {
    raw += String.fromCharCode(bytes[i]);
  }
  const regex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
  const lineas = [];
  let match = regex.exec(raw);
  while (match !== null) {
    const limpio = match[1]
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\');
    lineas.push(limpio);
    match = regex.exec(raw);
  }
  return lineas.join('\n').trim();
}

async function obtenerModelosGeminiDisponibles(cleanKey) {
  const modelosBase = [
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-flash-latest',
    'gemini-1.5-flash',
    'gemini-1.5-pro',
    'gemini-pro',
  ];

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`
    );
    if (!resp.ok) return modelosBase;
    const data = await resp.json();
    const descubiertos = (data.models || [])
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
      )
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter((name) => name && !name.includes('embedding') && !name.includes('vision'));

    descubiertos.sort((a, b) => {
      const aFlash = a.includes('flash');
      const bFlash = b.includes('flash');
      if (aFlash !== bFlash) return aFlash ? -1 : 1;
      return a.localeCompare(b);
    });

    return [...new Set([...descubiertos, ...modelosBase])];
  } catch {
    return modelosBase;
  }
}

/**
 * Evalúa un postulante consultando a Google Gemini API
 * ÚNICAMENTE si posee un archivo CV real y binario íntegro. Si no tiene CV o está corrupto,
 * retorna puntaje 0 sin inventar calificaciones.
 *
 * @param {Object} postulante
 * @param {string} apiKey
 * @param {Uint8Array|null} cvBytes
 * @returns {Promise<{ puntajeIa: number, resumenIa: string }>}
 */
export async function evaluarPostulanteConGemini(postulante, apiKey, cvBytes) {
  const validacion = validarIntegridadBytesCv(cvBytes, postulante?.cv);
  if (!validacion.valido) {
    return {
      puntajeIa: 0,
      resumenIa: validacion.motivoError,
    };
  }

  const cleanKey = (apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Debes configurar tu Gemini API Key para analizar el documento CV.');
  }

  const textoExtraido = extraerTextoDeBytesPdf(cvBytes);
  const bloqueTextoExtraido = textoExtraido
    ? `\nCONTENIDO EXTRAÍDO DEL DOCUMENTO CV:\n${textoExtraido}\n\n`
    : '';

  const prompt = `Eres un Psicólogo Laboral Senior de Recursos Humanos en AquaChile.
Analiza EXCLUSIVAMENTE el documento de Currículum Vitae para evaluar al candidato del 1 al 100 según su idoneidad real para el cargo "${postulante.cargo || 'General'}" (Área/Familia: "${postulante.familia || 'General'}").
${bloqueTextoExtraido}REGLA ESTRICTA DE INTEGRIDAD:
- Si el archivo adjunto está en blanco, ilegible, dañado, contiene texto sin sentido o NO es un currículum vitae real, devuelve obligatoriamente puntaje 0 y explica el motivo en "resumen".
- NO inventes ni supongas experiencia que no esté explícitamente escrita en el documento.

Responde ÚNICAMENTE con un objeto JSON válido con esta estructura exacta (sin bloques markdown):
{"puntaje": 80, "resumen": "Fortalezas reales encontradas en el CV y nivel de ajuste al cargo en máximo 240 caracteres."}`;

  const base64Data = uint8ArrayToBase64(cvBytes);
  const modelos = await obtenerModelosGeminiDisponibles(cleanKey);

  let ultimoStatus = 404;

  for (const modelo of modelos) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(cleanKey)}`;

    const intentosParts = [
      [
        { text: prompt },
        {
          inline_data: {
            mime_type: validacion.mimeType,
            data: base64Data,
          },
        },
      ],
    ];

    if (textoExtraido) {
      intentosParts.push([{ text: prompt }]);
    }

    for (const parts of intentosParts) {
      try {
        const respuesta = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              temperature: 0.1,
            },
          }),
        });

        if (!respuesta.ok) {
          ultimoStatus = respuesta.status;
          continue;
        }

        const data = await respuesta.json();
        const rawText = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        const jsonLimpio = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/, '')
          .trim();

        const resultado = JSON.parse(jsonLimpio);
        const puntajeRaw = Number(resultado.puntaje);

        return {
          puntajeIa: puntajeRaw > 0 ? normalizarPuntajeIa(puntajeRaw) : 0,
          resumenIa:
            resultado.resumen ||
            'El documento no pudo ser evaluado por no contener información curricular suficiente.',
        };
      } catch {
        // Probar siguiente configuración o modelo disponible
      }
    }
  }

  throw new Error(`Error HTTP ${ultimoStatus} al consultar Google Gemini API. Verifica tu API Key.`);
}
