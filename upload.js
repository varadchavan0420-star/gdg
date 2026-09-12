/**
 * PixelFold - Ingestion Engine, Drag-and-Drop Processing, and File Validation
 */

const UploadEngine = (() => {
  const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif', '.heic'];
  const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif', 'image/heic', 'image/heif'];
  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB max per file

  function generateId() {
    return 'page_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
  }

  /**
   * Validate a single file
   */
  function validateFile(file) {
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    const isAcceptedExt = ACCEPTED_EXTENSIONS.includes(ext);
    const isAcceptedType = ACCEPTED_TYPES.includes(file.type) || file.type.startsWith('image/');

    if (!isAcceptedExt && !isAcceptedType) {
      return { valid: false, reason: `"${file.name}" is not a supported image format.` };
    }

    if (file.size > MAX_FILE_SIZE) {
      return { valid: false, reason: `"${file.name}" exceeds the 50MB limit (${UIUtils.formatBytes(file.size)}).` };
    }

    return { valid: true };
  }

  /**
   * Read file as Data URL with Image dimension extraction
   */
  function readFileAsPage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        const dataUrl = reader.result;
        const img = new Image();

        img.onload = () => {
          const pageObj = {
            id: generateId(),
            name: file.name,
            size: file.size,
            type: file.type || 'image/jpeg',
            src: dataUrl,
            width: img.naturalWidth || 800,
            height: img.naturalHeight || 1100,
            rotation: 0,
            flipH: false,
            flipV: false,
            filters: {
              brightness: 0,
              contrast: 0,
              saturation: 0,
              exposure: 0,
              sharpness: 0
            },
            preset: 'original',
            cropData: null
          };
          resolve(pageObj);
        };

        img.onerror = () => {
          // If browser cannot decode HEIC directly
          if (file.name.toLowerCase().endsWith('.heic')) {
            reject(new Error(`"${file.name}" is in HEIC format. Please convert to JPG/PNG for browser preview.`));
          } else {
            reject(new Error(`Failed to decode image data for "${file.name}".`));
          }
        };

        img.src = dataUrl;
      };

      reader.onerror = () => reject(new Error(`Error reading "${file.name}".`));
      reader.readAsDataURL(file);
    });
  }

  /**
   * Process multiple files in parallel
   */
  async function processFiles(fileList, onProgress = null) {
    const files = Array.from(fileList);
    if (files.length === 0) return [];

    const validFiles = [];
    const rejectedReasons = [];

    for (const file of files) {
      const check = validateFile(file);
      if (check.valid) {
        validFiles.push(file);
      } else {
        rejectedReasons.push(check.reason);
      }
    }

    if (rejectedReasons.length > 0) {
      UIUtils.showToast({
        type: 'warning',
        title: 'Some files were skipped',
        message: rejectedReasons.join('<br>')
      });
    }

    const loadedPages = [];
    let processedCount = 0;

    for (const file of validFiles) {
      try {
        const page = await readFileAsPage(file);
        loadedPages.push(page);
      } catch (err) {
        UIUtils.showToast({
          type: 'error',
          title: 'File Error',
          message: err.message
        });
      }
      processedCount++;
      if (typeof onProgress === 'function') {
        onProgress(processedCount, validFiles.length);
      }
    }

    return loadedPages;
  }

  /**
   * Bind drag and drop events to an element
   */
  function bindDropzone(dropzoneEl, onFilesReceived) {
    if (!dropzoneEl) return;

    ['dragenter', 'dragover'].forEach((eventName) => {
      dropzoneEl.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzoneEl.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach((eventName) => {
      dropzoneEl.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzoneEl.classList.remove('drag-over');
      });
    });

    dropzoneEl.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files && files.length > 0 && typeof onFilesReceived === 'function') {
        onFilesReceived(files);
      }
    });
  }

  return {
    generateId,
    validateFile,
    readFileAsPage,
    processFiles,
    bindDropzone
  };
})();

window.UploadEngine = UploadEngine;
