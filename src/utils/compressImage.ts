/**
 * Compresses an image File using an offscreen HTML5 Canvas so that
 * base64-encoded document uploads stay well within API & MongoDB size limits.
 * Non-image files (e.g. PDFs) are read directly via FileReader.
 */
export function readFileAsCompressedDataUrl(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number } = {}
): Promise<string> {
  const { maxWidth = 1400, maxHeight = 1400, quality = 0.78 } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));

    reader.onloadend = () => {
      const result = reader.result as string;

      // Skip compression for non-images (e.g., PDFs) or SVGs
      if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(result); // Fallback to original if image decode fails
      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        // Use compressed only if it is actually smaller than original
        resolve(compressed.length < result.length ? compressed : result);
      };
      img.src = result;
    };

    reader.readAsDataURL(file);
  });
}
