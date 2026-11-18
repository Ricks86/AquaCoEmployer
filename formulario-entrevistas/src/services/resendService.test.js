import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { enviarCorreo } from './resendService';

describe('resendService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('retorna simulación exitosa sin lanzar errores cuando VITE_RESEND_API_KEY no está configurada', async () => {
    vi.stubEnv('VITE_RESEND_API_KEY', '');
    const resultado = await enviarCorreo({
      to: 'candidato@correo.cl',
      subject: 'Prueba',
      html: '<p>Hola</p>',
    });

    expect(resultado.success).toBe(true);
    expect(resultado.simulated).toBe(true);
  });

  it('ejecuta la llamada a /resend-proxy/emails con los headers correctos y normaliza el correo', async () => {
    vi.stubEnv('VITE_RESEND_API_KEY', 're_test_key_123');
    vi.stubEnv('VITE_RESEND_TEST_TO', '');

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'email_abc_123' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const resultado = await enviarCorreo({
      to: '   Postulante@AquaChile.cl   ',
      subject: 'Bienvenido',
      html: '<p>Contenido</p>',
    });

    expect(resultado.success).toBe(true);
    expect(resultado.id).toBe('email_abc_123');
    expect(fetchMock).toHaveBeenCalledWith(
      '/resend-proxy/emails',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer re_test_key_123',
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({
          from: 'AquaChile Seleccion <onboarding@resend.dev>',
          to: ['postulante@aquachile.cl'],
          subject: 'Bienvenido',
          html: '<p>Contenido</p>',
        }),
      })
    );
  });

  it('sobrescribe el destinatario con VITE_RESEND_TEST_TO en modo Sandbox', async () => {
    vi.stubEnv('VITE_RESEND_API_KEY', 're_test_key_123');
    vi.stubEnv('VITE_RESEND_TEST_TO', 'admin_pruebas@gmail.com');

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'email_sandbox_456' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const resultado = await enviarCorreo({
      to: 'candidato_real@empresa.com',
      subject: 'Entrevista',
      html: '<p>Detalles</p>',
    });

    expect(resultado.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      '/resend-proxy/emails',
      expect.objectContaining({
        body: expect.stringContaining('"to":["admin_pruebas@gmail.com"]'),
      })
    );
  });

  it('maneja errores de red de forma silenciosa sin romper el flujo de la aplicación', async () => {
    vi.stubEnv('VITE_RESEND_API_KEY', 're_test_key_123');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Fallo de conexión en el servidor'))
    );

    const resultado = await enviarCorreo({
      to: 'prueba@test.com',
      subject: 'Error test',
      html: '<p>Error</p>',
    });

    expect(resultado.success).toBe(true);
    expect(resultado.simulated).toBe(true);
    expect(resultado.error).toBe('Fallo de conexión en el servidor');
  });
});
