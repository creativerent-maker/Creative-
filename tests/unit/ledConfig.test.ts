import { describe, it, expect } from 'vitest';
import { cabinetsFor, computeScreen, quality, type LedModel } from '../../src/lib/ledConfig';

const mini: LedModel = { id: 'mini26', nombre: 'T-Rent MiniLED 2,6', referencia: 'T-RENT-M-2.6-MINILED', entorno: 'interior', pitch: 2.6, cabinet: { ancho: 500, alto: 500, pxAncho: 192, pxAlto: 192 }, brillo: '1.000–3.500 nits', esquina: { referencia: 'T-RENT-2.6-ML-VR25', ancho: 250, alto: 500, pxAncho: 96, pxAlto: 192 } };
const lx: LedModel = { id: 'lx39', nombre: 'T-Rent LX 3,9', referencia: 'T-RENT3.9-LX-B-50', entorno: 'exterior', pitch: 3.9, cabinet: { ancho: 500, alto: 500, pxAncho: 128, pxAlto: 128 }, brillo: '4.000 nits' };

describe('cabinetsFor', () => {
  it('rounds requested cm to the nearest whole cabinets, at least 1', () => {
    expect(cabinetsFor(mini, 400, 225)).toEqual({ cols: 8, rows: 5 });
    expect(cabinetsFor(mini, 10, 10)).toEqual({ cols: 1, rows: 1 });
    expect(cabinetsFor(lx, 520, 270)).toEqual({ cols: 10, rows: 5 });
  });
});

describe('computeScreen', () => {
  it('flat 8x5 MiniLED 2.6: 4 x 2.5 m, 1536 x 960 px, HD', () => {
    const s = computeScreen(mini, { cols: 8, rows: 5 });
    expect(s.anchoM).toBe(4);
    expect(s.altoM).toBe(2.5);
    expect(s.px).toEqual([1536, 960]);
    expect(s.cabinets).toBe(40);
    expect(s.esquinas).toBe(0);
    expect(s.superficie).toBe(10);
    expect(s.distMinM).toBeCloseTo(2.6);
    expect(s.distOptM).toBeCloseTo(7.8);
    expect(s.calidad).toBe('hd');
    expect(s.diagonalPulgadas).toBe(186);
  });

  it('corner screen adds one VR column between side A and side B', () => {
    const s = computeScreen(mini, { cols: 6, rows: 4, ladoB: 2 });
    expect(s.anchoM).toBe(4.25); // 6*0.5 + 0.25 + 2*0.5
    expect(s.px).toEqual([6 * 192 + 96 + 2 * 192, 768]);
    expect(s.cabinets).toBe(32); // (6+2) * 4
    expect(s.esquinas).toBe(4); // one VR per row
  });

  it('corners on both sides: two VR columns and two side panels', () => {
    const s = computeScreen(mini, { cols: 6, rows: 4, ladoB: 2, lados: 2 });
    expect(s.anchoM).toBe(5.5); // 6*0.5 + 2*(0.25 + 2*0.5)
    expect(s.px).toEqual([6 * 192 + 2 * (96 + 2 * 192), 768]);
    expect(s.cabinets).toBe(40); // (6 + 2*2) * 4
    expect(s.esquinas).toBe(8);
    expect(s.lados).toBe(2);
  });

  it('ignores the corner for a model without VR cabinets', () => {
    const s = computeScreen(lx, { cols: 10, rows: 5, ladoB: 3 });
    expect(s.esquinas).toBe(0);
    expect(s.anchoM).toBe(5);
  });
});

describe('quality', () => {
  it.each([[[3840, 2160], '4k'], [[1920, 1080], 'fullhd'], [[1536, 960], 'hd'], [[1000, 500], 'sd']] as const)('%j -> %s', (px, q) => {
    expect(quality(px[0], px[1])).toBe(q);
  });
});
