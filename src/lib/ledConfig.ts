/** Cálculos del configurador de pantallas LED (sin dependencias: se usa en el navegador y en los tests). */
export interface Cabinet { ancho: number; alto: number; pxAncho: number; pxAlto: number } // mm y píxeles
export interface LedModel {
  id: string;
  nombre: string;
  referencia: string;
  entorno: 'interior' | 'exterior';
  pitch: number; // mm
  cabinet: Cabinet;
  brillo: string;
  esquina?: Cabinet & { referencia: string }; // módulo de esquina 90° (VR)
}
/** ladoB: columnas de cada lateral, tras su esquina; lados: cuántas esquinas (1 = izquierda o derecha, 2 = ambas). */
export interface Layout { cols: number; rows: number; ladoB?: number; lados?: 0 | 1 | 2 }
export type Calidad = '4k' | 'fullhd' | 'hd' | 'sd';

export function cabinetsFor(m: LedModel, anchoCm: number, altoCm: number): { cols: number; rows: number } {
  const n = (cm: number, mm: number) => Math.max(1, Math.round((cm * 10) / mm));
  return { cols: n(anchoCm, m.cabinet.ancho), rows: n(altoCm, m.cabinet.alto) };
}

export function quality(w: number, h: number): Calidad {
  if (w >= 3840 && h >= 2160) return '4k';
  if (w >= 1920 && h >= 1080) return 'fullhd';
  if (w >= 1280 && h >= 720) return 'hd';
  return 'sd';
}

const r2 = (x: number) => Math.round(x * 100) / 100;

export function computeScreen(m: LedModel, l: Layout) {
  const b = m.esquina ? Math.max(0, l.ladoB ?? 0) : 0;
  const vr = b > 0 && m.esquina ? m.esquina : undefined;
  const n = vr ? (l.lados ?? 1) : 0; // número de laterales con esquina
  const c = m.cabinet;
  const anchoMm = (l.cols + n * b) * c.ancho + n * (vr ? vr.ancho : 0);
  const altoMm = l.rows * c.alto;
  const px: [number, number] = [(l.cols + n * b) * c.pxAncho + n * (vr ? vr.pxAncho : 0), l.rows * c.pxAlto];
  const anchoM = r2(anchoMm / 1000), altoM = r2(altoMm / 1000);
  return {
    anchoM, altoM,
    ladoAM: r2((l.cols * c.ancho) / 1000),
    ladoBM: r2((b * c.ancho) / 1000),
    lados: n,
    esquinaM: vr ? r2(vr.ancho / 1000) : 0,
    px,
    cabinets: (l.cols + n * b) * l.rows,
    esquinas: n * l.rows,
    superficie: r2(anchoM * altoM),
    diagonalPulgadas: Math.round(Math.hypot(anchoMm, altoMm) / 25.4),
    distMinM: m.pitch, // regla habitual: ≈ 1 m por mm de pitch
    distOptM: r2(m.pitch * 3), // visión cómoda: ≈ 3 m por mm de pitch
    calidad: quality(px[0], px[1]),
  };
}
