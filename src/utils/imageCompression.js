/**
 * Scales and compresses an HTMLVideoElement, HTMLImageElement, or File
 * to a storage-safe JPEG data URL.
 */
export function compressMediaToDataUrl(source, sourceWidth, sourceHeight, maxDim = 1200, quality = 0.85) {
  let targetW = sourceWidth;
  let targetH = sourceHeight;

  if (targetW > maxDim || targetH > maxDim) {
    if (targetW >= targetH) {
      targetH = Math.round((targetH * maxDim) / targetW);
      targetW = maxDim;
    } else {
      targetW = Math.round((targetW * maxDim) / targetH);
      targetH = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  canvas.getContext('2d').drawImage(source, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}

export function readAndCompressImageFile(file, maxDim = 1200, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const img = new Image();
      img.onload = () => {
        resolve(compressMediaToDataUrl(img, img.width, img.height, maxDim, quality));
      };
      img.onerror = () => {
        resolve(reader.result);
      };
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}
