import { describe, it, expect } from 'vitest';
import {
  plantillaPostulacionRecibida,
  plantillaCitacionEntrevista,
  plantillaDictamenEvaluacion,
} from './emailTemplates';

describe('emailTemplates', () => {
  it('genera la plantilla de postulación recibida con los datos del candidato y estilos corporativos', () => {
    const html = plantillaPostulacionRecibida('Carlos Mendoza', 'Operario de Planta');

    expect(html).toContain('Carlos Mendoza');
    expect(html).toContain('Operario de Planta');
    expect(html).toContain('AquaChile');
    expect(html).toContain('#0b1329'); // Azul primario
    expect(html).toContain('#0d9488'); // Teal
  });

  it('genera la plantilla de citación a entrevista con fecha y evaluador', () => {
    const html = plantillaCitacionEntrevista(
      'Camila Soto',
      'Desarrollador Java',
      '2026-11-20',
      'Psic. Valeria Lagos'
    );

    expect(html).toContain('Camila Soto');
    expect(html).toContain('Desarrollador Java');
    expect(html).toContain('2026-11-20');
    expect(html).toContain('Psic. Valeria Lagos');
  });

  it('genera la plantilla de dictamen para candidato Aprobado', () => {
    const html = plantillaDictamenEvaluacion(
      'Felipe Díaz',
      'Analista TI',
      'Aprobado',
      'Excelente fit cultural'
    );

    expect(html).toContain('Felipe Díaz');
    expect(html).toContain('APTO');
    expect(html).toContain('Aprobado');
    expect(html).toContain('Excelente fit cultural');
  });

  it('genera la plantilla de dictamen para candidato Rechazado', () => {
    const html = plantillaDictamenEvaluacion(
      'Juan Pérez',
      'Técnico Acuícola',
      'Rechazado',
      'Requiere mayor experiencia en terreno'
    );

    expect(html).toContain('Juan Pérez');
    expect(html).toContain('Rechazado');
    expect(html).toContain('Requiere mayor experiencia en terreno');
  });
});
