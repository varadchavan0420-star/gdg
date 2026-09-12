/**
 * PixelFold - Real-time Client-side PDF Synthesis Engine
 * Powered by jsPDF, Canvas Processing, Multi-Image Layouts, and Margin Matrix.
 */

const PDFEngine = (() => {
  // Dimension definitions in millimeters (width x height in portrait)
  const PAGE_SIZES = {
    a4: { w: 210, h: 297 },
    a5: { w: 148, h: 210 },
    letter: { w: 215.9, h: 279.4 },
    legal: { w: 215.9, h: 355.6 }
  };

  const MARGINS = {
    none: 0,
    small: 6,
    medium: 14,
    executive: 22
  };

  /**
   * Helper: Parse hex color to RGB tuple
   */
  function hexToRgb(hex) {
    let clean = hex.replace('#', '');
    if (clean.length === 3) {
      clean = clean.split('').map((c) => c + c).join('');
    }
    const num = parseInt(clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  /**
   * Calculate dimension and position for fitting an image in a bounding box
   */
  function calculateFit(imgW, imgH, boxW, boxH, mode = 'fit') {
    const imgRatio = imgW / imgH;
    const boxRatio = boxW / boxH;

    let targetW, targetH;

    if (mode === 'fill') {
      // Cover the bounding box
      if (imgRatio > boxRatio) {
        targetH = boxH;
        targetW = boxH * imgRatio;
      } else {
        targetW = boxW;
        targetH = boxW / imgRatio;
      }
    } else {
      // 'fit' (Contain)
      if (imgRatio > boxRatio) {
        targetW = boxW;
        targetH = boxW / imgRatio;
      } else {
        targetH = boxH;
        targetW = boxH * imgRatio;
      }
    }

    const x = (boxW - targetW) / 2;
    const y = (boxH - targetH) / 2;

    return { x, y, width: targetW, height: targetH };
  }

  /**
   * Main PDF Generator
   * @param {Array} pages - list of page model objects
   * @param {Object} docSettings - global settings { title, pageSize, orientation, margin, fitMode, bgColor, mode, photoLayout }
   * @param {Function} onProgress - progress callback (step, total, text)
   */
  async function generatePDF(pages, docSettings, onProgress = null) {
    if (!pages || pages.length === 0) {
      throw new Error('No images available to generate PDF.');
    }

    const jsPDFClass = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
    if (!jsPDFClass) {
      throw new Error('jsPDF library is not loaded.');
    }

    const jsPDF = jsPDFClass;

    const pageSizeKey = (docSettings.pageSize || 'a4').toLowerCase();
    const orientation = (docSettings.orientation || 'portrait').toLowerCase();
    const marginKey = (docSettings.margin || 'medium').toLowerCase();
    const fitMode = docSettings.fitMode || 'fit';
    const bgColor = docSettings.bgColor || '#ffffff';
    const isPhotoAlbum = docSettings.mode === 'photo';
    const photoLayout = parseInt(docSettings.photoLayout, 10) || 1;

    const baseDim = PAGE_SIZES[pageSizeKey] || PAGE_SIZES.a4;
    const pageW = orientation === 'portrait' ? baseDim.w : baseDim.h;
    const pageH = orientation === 'portrait' ? baseDim.h : baseDim.w;
    const margin = MARGINS[marginKey] !== undefined ? MARGINS[marginKey] : MARGINS.medium;

    const contentW = pageW - margin * 2;
    const contentH = pageH - margin * 2;

    // Step 1: Pre-render and bake all pages
    if (onProgress) onProgress(1, 3, 'Applying Color Grading, Presets & Transforms...');

    const processedPages = [];
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const result = await CanvasEditEngine.processToDataURL(page.src, {
        rotation: page.rotation,
        flipH: page.flipH,
        flipV: page.flipV,
        filters: page.filters,
        preset: page.preset
      }, 'image/jpeg', 0.95);

      processedPages.push({
        dataUrl: result.dataUrl,
        width: result.width,
        height: result.height,
        name: page.name
      });
    }

    // Step 2: Initialize jsPDF
    if (onProgress) onProgress(2, 3, 'Synthesizing Page Matrices & Layouts...');

    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: [pageW, pageH],
      compress: true
    });

    // Helper: Draw background color
    function drawPageBackground() {
      if (bgColor && bgColor !== 'transparent') {
        const rgb = hexToRgb(bgColor);
        pdf.setFillColor(rgb.r, rgb.g, rgb.b);
        pdf.rect(0, 0, pageW, pageH, 'F');
      }
    }

    if (!isPhotoAlbum || photoLayout === 1) {
      // -------------------------------------------------------------
      // DOCUMENT MODE (1 Image per PDF Page)
      // -------------------------------------------------------------
      for (let i = 0; i < processedPages.length; i++) {
        if (i > 0) {
          pdf.addPage([pageW, pageH], orientation);
        }

        drawPageBackground();

        const p = processedPages[i];
        const fit = calculateFit(p.width, p.height, contentW, contentH, fitMode);

        const posX = margin + fit.x;
        const posY = margin + fit.y;

        pdf.addImage(p.dataUrl, 'JPEG', posX, posY, fit.width, fit.height, undefined, 'FAST');
      }
    } else {
      // -------------------------------------------------------------
      // PHOTO ALBUM MODE (Multi-Image Grids)
      // -------------------------------------------------------------
      let cols = 1;
      let rows = 1;
      if (photoLayout === 2) {
        if (orientation === 'portrait') {
          cols = 1;
          rows = 2;
        } else {
          cols = 2;
          rows = 1;
        }
      } else if (photoLayout === 4) {
        cols = 2;
        rows = 2;
      } else if (photoLayout === 9) {
        cols = 3;
        rows = 3;
      }

      const itemsPerPage = cols * rows;
      const cellGap = 4; // 4mm spacing between photos
      const totalGapW = cellGap * (cols - 1);
      const totalGapH = cellGap * (rows - 1);
      const cellW = (contentW - totalGapW) / cols;
      const cellH = (contentH - totalGapH) / rows;

      const totalPdfPages = Math.ceil(processedPages.length / itemsPerPage);

      for (let pIdx = 0; pIdx < totalPdfPages; pIdx++) {
        if (pIdx > 0) {
          pdf.addPage([pageW, pageH], orientation);
        }

        drawPageBackground();

        const startIndex = pIdx * itemsPerPage;
        const pageItems = processedPages.slice(startIndex, startIndex + itemsPerPage);

        for (let itemIdx = 0; itemIdx < pageItems.length; itemIdx++) {
          const item = pageItems[itemIdx];
          const col = itemIdx % cols;
          const row = Math.floor(itemIdx / cols);

          const cellX = margin + col * (cellW + cellGap);
          const cellY = margin + row * (cellH + cellGap);

          const fit = calculateFit(item.width, item.height, cellW, cellH, fitMode);
          const posX = cellX + fit.x;
          const posY = cellY + fit.y;

          pdf.addImage(item.dataUrl, 'JPEG', posX, posY, fit.width, fit.height, undefined, 'FAST');
        }
      }
    }

    // Step 3: Synthesis & Blob Export
    if (onProgress) onProgress(3, 3, 'Synthesizing PDF Binary Blob...');

    const pdfBlob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);
    const pageCount = pdf.getNumberOfPages();

    return {
      pdfInstance: pdf,
      blob: pdfBlob,
      blobUrl: blobUrl,
      size: pdfBlob.size,
      pageCount: pageCount,
      filename: `${docSettings.title || 'PixelFold_Document'}.pdf`
    };
  }

  return {
    PAGE_SIZES,
    MARGINS,
    generatePDF
  };
})();

window.PDFEngine = PDFEngine;
