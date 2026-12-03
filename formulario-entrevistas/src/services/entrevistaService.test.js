import { describe, test, expect, vi, beforeEach } from 'vitest';
import {
  analizarAudioPregunta,
  guardarTranscripcionCompleta,
} from './entrevistaService';

describe('entrevistaService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('analizarAudioPregunta valida audioBlob y retorna respuesta JSON', async () => {
    await expect(analizarAudioPregunta({ audioBlob: null })).rejects.toThrow('No se ha proporcionado');

    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ transcripcionDiarizada: 'Hola', puntajeSugerido: 0.9 }),
    });
    const blob = new Blob(['audio'], { type: 'audio/webm' });
    const res = await analizarAudioPregunta({
      audioBlob: blob,
      textoPregunta: 'P1',
      respuestaEsperada: 'R1',
      contextoPrevio: 'C1',
    });
    expect(res.puntajeSugerido).toBe(0.9);
  });

  test('guardarTranscripcionCompleta actualiza transcripción y maneja error HTTP', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 10, transcripcionCompleta: 'Texto final' }),
    });
    const tr = await guardarTranscripcionCompleta('10', 'Texto final');
    expect(tr.transcripcionCompleta).toBe('Texto final');

    globalThis.fetch = vi.fn().mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'Error' });
    await expect(guardarTranscripcionCompleta('10', 'Texto')).rejects.toThrow();
  });
});
