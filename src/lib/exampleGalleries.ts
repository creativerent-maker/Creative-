import type { ImageMetadata } from 'astro';
declare const __ALLOW_EXAMPLES__: boolean;

// Fotos de muestra por servicio (src/assets/ejemplo/servicios/ejemplo-<servicio>-<n>.jpg).
// Carga diferida: con __ALLOW_EXAMPLES__ = false (producción) el empaquetador elimina las importaciones.
const files: Record<string, () => Promise<{ default: ImageMetadata }>> = __ALLOW_EXAMPLES__
  ? import.meta.glob<{ default: ImageMetadata }>('../assets/ejemplo/servicios/*.jpg')
  : {};

export async function exampleGallery(servicioId: string): Promise<ImageMetadata[]> {
  const keys = Object.keys(files).filter((p) => p.includes(`/ejemplo-${servicioId}-`)).sort();
  return Promise.all(keys.map(async (k) => (await files[k]()).default));
}
