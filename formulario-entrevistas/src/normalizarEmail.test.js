import { expect, test, describe } from 'vitest';
import { normalizarEmail } from './normalizarEmail';

describe('normalizarEmail', () => {
  // a) Manejo de espacios al inicio/final del correo
  test('elimina espacios en blanco al inicio y al final del correo', () => {
    expect(normalizarEmail('  usuario@ejemplo.com')).toBe('usuario@ejemplo.com');
    expect(normalizarEmail('usuario@ejemplo.com  ')).toBe('usuario@ejemplo.com');
    expect(normalizarEmail('   contacto@aquachile.com   ')).toBe('contacto@aquachile.com');
  });

  // b) Conversión de letras mayúsculas a minúsculas
  test('convierte letras mayúsculas a minúsculas', () => {
    expect(normalizarEmail('USUARIO@EJEMPLO.COM')).toBe('usuario@ejemplo.com');
    expect(normalizarEmail('Usuario.Aqua@Empresa.Cl')).toBe('usuario.aqua@empresa.cl');
    expect(normalizarEmail('Postulante_2026@AquaChile.com')).toBe('postulante_2026@aquachile.com');
  });

  // c) Manejo de una entrada vacía o inválida
  test('maneja entradas vacías o valores inválidos retornando una cadena vacía', () => {
    expect(normalizarEmail('')).toBe('');
    expect(normalizarEmail('   ')).toBe('');
    expect(normalizarEmail(null)).toBe('');
    expect(normalizarEmail(undefined)).toBe('');
    expect(normalizarEmail(12345)).toBe('');
    expect(normalizarEmail({})).toBe('');
  });

  // Caso combinado adicional
  test('maneja simultáneamente mayúsculas y espacios en blanco', () => {
    expect(normalizarEmail('   Valeria.Lagos@AquaChile.COM   ')).toBe('valeria.lagos@aquachile.com');
  });
});
