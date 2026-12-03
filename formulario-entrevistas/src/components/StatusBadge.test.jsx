import React from 'react';
import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import StatusBadge from './StatusBadge';

describe('StatusBadge', () => {
  test('renderiza todos los estados conocidos y alias heredados', () => {
    const casos = [
      ['Por agendar', 'Por agendar'],
      ['Pendiente', 'Por agendar'],
      ['Agendado', 'Agendado'],
      ['En evaluación', 'En evaluación'],
      ['En proceso', 'En evaluación'],
      ['Finalizado', 'Finalizado'],
      ['Aprobado', 'Aprobado'],
      ['Rechazado', 'Rechazado'],
      ['Desconocido', 'Desconocido'],
      ['', 'Sin estado'],
    ];

    for (const [entrada, esperado] of casos) {
      const { unmount } = render(<StatusBadge estado={entrada} />);
      expect(screen.getByText(esperado)).toBeTruthy();
      unmount();
    }
  });
});
