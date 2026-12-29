/**
 * Achica y convierte la foto a WebP antes de subirla.
 * Una foto de celular de 4 MB queda en ~120-250 KB (1280px alcanza para verla nítida en celular y compu).
 */
export async function compressImage(file: Blob, maxSize = 1280, quality = 0.78): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo procesar la imagen.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const exportar = (tipo: string) =>
    new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo comprimir la imagen.'))), tipo, quality);
    });

  const webp = await exportar('image/webp');
  if (webp.type === 'image/webp') return webp;

  // Safari (iPhone) no sabe crear WebP y devuelve un PNG de casi 2 MB: ahí usamos JPG, con fondo blanco por si había transparencia
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  return exportar('image/jpeg');
}
