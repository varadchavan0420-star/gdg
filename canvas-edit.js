/**
 * PixelFold - Canvas Editing & Image Transformation Engine
 * 100% Client-side HTML5 Canvas manipulation, Convolution Matrices,
 * Scan Presets, Color Grading, and Geometric Transformations.
 */

const CanvasEditEngine = (() => {
  /**
   * Helper: Load an image from a source (URL or dataURL) into an HTMLImageElement
   */
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(new Error('Failed to load image source: ' + err));
      img.src = src;
    });
  }

  /**
   * Apply 3x3 Convolution Matrix for Sharpness / Clarity
   * Kernel:
   * [  0, -k,  0 ]
   * [ -k, 1+4k, -k ]
   * [  0, -k,  0 ]
   */
  function applySharpness(ctx, width, height, sharpnessValue) {
    if (!sharpnessValue || sharpnessValue <= 0) return;
    const factor = Math.min(1.5, (sharpnessValue / 100) * 0.75);
    const k = factor;
    const center = 1 + 4 * k;

    const imgData = ctx.getImageData(0, 0, width, height);
    const src = imgData.data;
    const output = ctx.createImageData(width, height);
    const dst = output.data;

    const w = width;
    const h = height;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dstIdx = (y * w + x) * 4;

        // Keep edge pixels intact
        if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
          dst[dstIdx] = src[dstIdx];
          dst[dstIdx + 1] = src[dstIdx + 1];
          dst[dstIdx + 2] = src[dstIdx + 2];
          dst[dstIdx + 3] = src[dstIdx + 3];
          continue;
        }

        const top = ((y - 1) * w + x) * 4;
        const bottom = ((y + 1) * w + x) * 4;
        const left = (y * w + (x - 1)) * 4;
        const right = (y * w + (x + 1)) * 4;
        const mid = dstIdx;

        for (let c = 0; c < 3; c++) {
          const val =
            center * src[mid + c] -
            k * (src[top + c] + src[bottom + c] + src[left + c] + src[right + c]);
          dst[dstIdx + c] = Math.min(255, Math.max(0, Math.round(val)));
        }
        dst[dstIdx + 3] = src[dstIdx + 3]; // Preserve Alpha
      }
    }

    ctx.putImageData(output, 0, 0);
  }

  /**
   * Apply Document Scan & Color Grading Presets
   */
  function applyScanPreset(ctx, width, height, preset) {
    if (!preset || preset === 'original') return;

    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;
    const len = d.length;

    if (preset === 'scan') {
      // High-Contrast B&W Scan for clean documents/receipts
      for (let i = 0; i < len; i += 4) {
        // Luminance BT.709
        const luma = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        // Dynamic adaptive threshold with contrast steepening
        let val;
        if (luma > 140) {
          val = Math.min(255, luma * 1.25);
        } else if (luma < 90) {
          val = Math.max(0, luma * 0.55);
        } else {
          val = luma > 115 ? 240 : 25;
        }
        d[i] = val;
        d[i + 1] = val;
        d[i + 2] = val;
      }
    } else if (preset === 'grayscale') {
      // Clean Grayscale
      for (let i = 0; i < len; i += 4) {
        const luma = Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
        d[i] = luma;
        d[i + 1] = luma;
        d[i + 2] = luma;
      }
    } else if (preset === 'vibrant') {
      // Boost Vibrancy & Saturation with micro-contrast
      for (let i = 0; i < len; i += 4) {
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        const avg = (r + g + b) / 3;
        const max = Math.max(r, g, b);
        const amt = ((max - avg) / 255) * 0.4;
        d[i] = Math.min(255, Math.max(0, r + (r - avg) * (0.35 + amt)));
        d[i + 1] = Math.min(255, Math.max(0, g + (g - avg) * (0.35 + amt)));
        d[i + 2] = Math.min(255, Math.max(0, b + (b - avg) * (0.35 + amt)));
      }
    } else if (preset === 'vintage') {
      // Warm Amber / Parchment Sepia Tone
      for (let i = 0; i < len; i += 4) {
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        d[i] = Math.min(255, Math.round(r * 0.393 + g * 0.769 + b * 0.189) + 15);
        d[i + 1] = Math.min(255, Math.round(r * 0.349 + g * 0.686 + b * 0.168) + 8);
        d[i + 2] = Math.min(255, Math.round(r * 0.272 + g * 0.534 + b * 0.131));
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  /**
   * Generates a CSS Filter String for real-time smooth hardware-accelerated preview
   */
  function getCSSFilterString(filters = {}, preset = 'original') {
    const brightness = 100 + (filters.brightness || 0);
    const contrast = 100 + (filters.contrast || 0);
    const saturation = 100 + (filters.saturation || 0);
    const exposure = 100 + (filters.exposure || 0);

    let parts = [
      `brightness(${Math.max(0, (brightness * exposure) / 100)}%)`,
      `contrast(${Math.max(0, contrast)}%)`,
      `saturate(${Math.max(0, saturation)}%)`
    ];

    if (preset === 'scan') {
      parts.push('grayscale(100%)', 'contrast(180%)', 'brightness(110%)');
    } else if (preset === 'grayscale') {
      parts.push('grayscale(100%)');
    } else if (preset === 'vibrant') {
      parts.push('saturate(140%)', 'contrast(110%)');
    } else if (preset === 'vintage') {
      parts.push('sepia(50%)', 'contrast(95%)', 'brightness(102%)');
    }

    return parts.join(' ');
  }

  /**
   * Main Transformation Pipeline:
   * Takes an image, applies rotation, flips, color filters, sharpness, and presets.
   * Returns a Canvas ready for export or rendering.
   */
  async function processToCanvas(imageSource, config = {}) {
    const img = typeof imageSource === 'string' ? await loadImage(imageSource) : imageSource;

    const rotation = (config.rotation || 0) % 360;
    const flipH = !!config.flipH;
    const flipV = !!config.flipV;
    const filters = config.filters || {};
    const preset = config.preset || 'original';
    const sharpness = filters.sharpness || 0;

    // Determine target canvas dimensions based on 90 / 270 degree rotation
    const isRotated90 = rotation === 90 || rotation === 270;
    const width = isRotated90 ? img.naturalHeight || img.height : img.naturalWidth || img.width;
    const height = isRotated90 ? img.naturalWidth || img.width : img.naturalHeight || img.height;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    ctx.save();

    // Geometric positioning
    ctx.translate(width / 2, height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

    // Apply color filters natively through canvas context
    const bVal = 100 + (filters.brightness || 0);
    const cVal = 100 + (filters.contrast || 0);
    const sVal = 100 + (filters.saturation || 0);
    const expVal = 100 + (filters.exposure || 0);

    const filterString = `brightness(${Math.max(0, (bVal * expVal) / 100)}%) contrast(${Math.max(0, cVal)}%) saturate(${Math.max(0, sVal)}%)`;
    if (ctx.filter) {
      ctx.filter = filterString;
    }

    // Draw the image centered
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    ctx.drawImage(img, -origW / 2, -origH / 2, origW, origH);
    ctx.restore();

    // Reset filter
    if (ctx.filter) {
      ctx.filter = 'none';
    }

    // Apply Pixel Presets (Scan, Grayscale, Vibrant, Vintage)
    if (preset && preset !== 'original') {
      applyScanPreset(ctx, width, height, preset);
    }

    // Apply Sharpness Convolution Matrix
    if (sharpness > 0) {
      applySharpness(ctx, width, height, sharpness);
    }

    return { canvas, width, height };
  }

  /**
   * Process and return high-fidelity Data URL
   */
  async function processToDataURL(imageSource, config = {}, mimeType = 'image/jpeg', quality = 0.95) {
    const { canvas, width, height } = await processToCanvas(imageSource, config);
    const dataUrl = canvas.toDataURL(mimeType, quality);
    return { dataUrl, width, height };
  }

  /**
   * Crop an image given bounding coordinates
   */
  async function cropImage(imageSource, cropRect) {
    const img = typeof imageSource === 'string' ? await loadImage(imageSource) : imageSource;
    const { x, y, width, height } = cropRect;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    const ctx = canvas.getContext('2d');

    ctx.drawImage(img, x, y, width, height, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.96);
  }

  return {
    loadImage,
    processToCanvas,
    processToDataURL,
    cropImage,
    getCSSFilterString
  };
})();

window.CanvasEditEngine = CanvasEditEngine;
