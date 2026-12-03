import { describe, test, expect } from 'vitest';
import {
  normalizarPuntajeIa,
  obtenerCategoriaPuntajeIa,
  ordenarPorRankingIa,
  validarIntegridadBytesCv,
  evaluarPostulanteConGemini,
} from './rankingIa';

describe('rankingIa - Evaluación y Ranking Estricto de CVs con IA (1 a 100)', () => {
  test('normalizarPuntajeIa acota los valores entre 1 y 100 o retorna 0 para entradas vacías', () => {
    expect(normalizarPuntajeIa(85)).toBe(85);
    expect(normalizarPuntajeIa('92.4')).toBe(92);
    expect(normalizarPuntajeIa(150)).toBe(100);
    expect(normalizarPuntajeIa(0)).toBe(0);
    expect(normalizarPuntajeIa(-5)).toBe(0);
    expect(normalizarPuntajeIa(null)).toBe(0);
    expect(normalizarPuntajeIa(undefined)).toBe(0);
  });

  test('obtenerCategoriaPuntajeIa clasifica en Ajuste Alto, Medio, Bajo, CV Inválido o Sin evaluar', () => {
    expect(obtenerCategoriaPuntajeIa(90).etiqueta).toBe('Ajuste Alto');
    expect(obtenerCategoriaPuntajeIa(68).etiqueta).toBe('Ajuste Medio');
    expect(obtenerCategoriaPuntajeIa(35).etiqueta).toBe('Ajuste Bajo');
    expect(obtenerCategoriaPuntajeIa(0, 'CV corrupto: estructura dañada').etiqueta).toBe('CV Inválido / Sin CV');
    expect(obtenerCategoriaPuntajeIa(0, '').etiqueta).toBe('Sin evaluar');
  });

  test('ordenarPorRankingIa ordena los candidatos de mayor a menor dejando en 0 al final', () => {
    const candidatos = [
      { id: '1', nombre: 'Rodrigo', puntajeIa: 72 },
      { id: '2', nombre: 'Camila', puntajeIa: 94 },
      { id: '3', nombre: 'Sin CV', puntajeIa: 0 },
      { id: '4', nombre: 'Ignacio', puntajeIa: 61 },
    ];

    const ordenados = ordenarPorRankingIa(candidatos);
    expect(ordenados.map((c) => c.nombre)).toEqual([
      'Camila',
      'Rodrigo',
      'Ignacio',
      'Sin CV',
    ]);
  });

  test('validarIntegridadBytesCv rechaza archivos nulos, vacíos o PDFs corruptos sin inventar puntaje', async () => {
    // 1. Sin archivo en el servidor
    const sinArchivo = validarIntegridadBytesCv(null, 'CV_Inexistente.pdf');
    expect(sinArchivo.valido).toBe(false);

    // 2. Archivo con extensión .pdf pero bytes corruptos (no empieza con %PDF-)
    const bytesCorruptos = new Uint8Array(120).fill(65); // 'AAAA...'
    const pdfCorrupto = validarIntegridadBytesCv(bytesCorruptos, 'CV_Corrupto.pdf');
    expect(pdfCorrupto.valido).toBe(false);
    expect(pdfCorrupto.motivoError).toContain('corrupto');

    // 3. evaluarPostulanteConGemini devuelve puntajeIa = 0 sin llamar a la API cuando el CV es inválido
    const resultado = await evaluarPostulanteConGemini(
      { nombre: 'Candidato Prueba', cv: 'CV_Corrupto.pdf', cargo: 'Analista' },
      'clave-ficticia',
      bytesCorruptos
    );
    expect(resultado.puntajeIa).toBe(0);
    expect(resultado.resumenIa).toContain('corrupto');
  });

  test('evaluarPostulanteConGemini evalúa PDF válido con Gemini API mockeada y maneja errores', async () => {
    const pdfStr = '%PDF-1.4\n' + ' '.repeat(60) + '(Ingeniero Full Stack React Java)\nTj\n%%EOF';
    const pdfBytes = new Uint8Array(Array.from(pdfStr, (c) => c.charCodeAt(0)));

    await expect(
      evaluarPostulanteConGemini({ nombre: 'Camila', cv: 'cv.pdf', cargo: 'Dev' }, '', pdfBytes)
    ).rejects.toThrow('API Key');

    const origFetch = globalThis.fetch;
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: '{"puntaje": 92, "resumen": "Excelente perfil"}' }] } }],
      }),
    });

    const ok = await evaluarPostulanteConGemini(
      { nombre: 'Camila', cv: 'cv.pdf', cargo: 'Dev', familia: 'TI' },
      'AIzaFakeKey',
      pdfBytes
    );
    expect(ok.puntajeIa).toBe(92);
    expect(ok.resumenIa).toContain('Excelente perfil');

    globalThis.fetch = async () => ({ ok: false, status: 500, text: async () => 'Error' });
    await expect(
      evaluarPostulanteConGemini({ nombre: 'Camila', cv: 'cv.pdf', cargo: 'Dev' }, 'AIzaFakeKey', pdfBytes)
    ).rejects.toThrow();

    // Validar formatos DOCX y DOC
    const docx = new Uint8Array(80);
    docx[0] = 0x50; docx[1] = 0x4b; docx[2] = 0x03; docx[3] = 0x04;
    expect(validarIntegridadBytesCv(docx, 'cv.docx').valido).toBe(true);
    const doc = new Uint8Array(80);
    doc[0] = 0xd0; doc[1] = 0xcf; doc[2] = 0x11; doc[3] = 0xe0;
    expect(validarIntegridadBytesCv(doc, 'cv.doc').valido).toBe(true);
    expect(validarIntegridadBytesCv(doc, 'cv.txt').valido).toBe(false);

    globalThis.fetch = origFetch;
  });
});
