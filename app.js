/**
 * PixelFold - Central Application Controller & State Orchestrator
 */

const PixelFoldApp = (() => {
  // Global State
  const state = {
    view: 'landing', // 'landing' | 'studio'
    pages: [],
    activePageIndex: 0,
    docSettings: {
      title: 'PixelFold_Document',
      pageSize: 'a4',
      orientation: 'portrait',
      margin: 'medium',
      fitMode: 'fit',
      bgColor: '#ffffff',
      mode: 'document', // 'document' | 'photo'
      photoLayout: 1, // 1, 2, 4, 9
      applyToAll: true
    },
    currentCropper: null,
    cropperAspectRatio: NaN,
    viewportController: null,
    sortableInstance: null,
    lastExportResult: null
  };

  // DOM Element Cache
  const dom = {};

  function cacheDom() {
    dom.landingView = document.getElementById('landing-view');
    dom.studioWorkspace = document.getElementById('studio-workspace');

    dom.landingUploadBtn = document.getElementById('landing-upload-btn');
    dom.landingDemoBtn = document.getElementById('landing-demo-btn');
    dom.landingDropzone = document.getElementById('landing-dropzone');
    dom.landingFileInput = document.getElementById('landing-file-input');

    dom.openStudioNavBtn = document.getElementById('nav-open-studio-btn');
    dom.newProjectBtn = document.getElementById('topbar-new-project-btn');
    dom.exportPdfBtn = document.getElementById('topbar-export-btn');
    dom.docTitleInput = document.getElementById('doc-title-input');
    dom.pageCountBadge = document.getElementById('page-count-badge');
    dom.modeBadge = document.getElementById('mode-badge');

    dom.pagesContainer = document.getElementById('pages-container');
    dom.sidebarAddFilesBtn = document.getElementById('sidebar-add-files-btn');
    dom.sidebarFileInput = document.getElementById('sidebar-file-input');
    dom.sidebarClearAllBtn = document.getElementById('sidebar-clear-all-btn');

    // Main Canvas Elements
    dom.stageViewport = document.getElementById('canvas-stage-viewport');
    dom.documentSheetTransform = document.getElementById('document-sheet-transform');
    dom.documentSheet = document.getElementById('document-sheet');
    dom.sheetContentContainer = document.getElementById('sheet-content-container');
    dom.zoomLevelText = document.getElementById('zoom-level-text');
    dom.btnZoomIn = document.getElementById('btn-zoom-in');
    dom.btnZoomOut = document.getElementById('btn-zoom-out');
    dom.btnZoomReset = document.getElementById('btn-zoom-reset');
    dom.btnZoomFit = document.getElementById('btn-zoom-fit');

    // Bottom Pagination
    dom.paginationPrevBtn = document.getElementById('btn-page-prev');
    dom.paginationNextBtn = document.getElementById('btn-page-next');
    dom.paginationCurrentLabel = document.getElementById('pagination-current-label');

    // Right Sidebar Suite Tabs
    dom.suiteTabBtns = document.querySelectorAll('.suite-tab-btn');
    dom.tabPanes = document.querySelectorAll('.tab-pane');

    // Tab 1: Image Editing Controls
    dom.sliderBrightness = document.getElementById('slider-brightness');
    dom.sliderContrast = document.getElementById('slider-contrast');
    dom.sliderSaturation = document.getElementById('slider-saturation');
    dom.sliderExposure = document.getElementById('slider-exposure');
    dom.sliderSharpness = document.getElementById('slider-sharpness');
    dom.valBrightness = document.getElementById('val-brightness');
    dom.valContrast = document.getElementById('val-contrast');
    dom.valSaturation = document.getElementById('val-saturation');
    dom.valExposure = document.getElementById('val-exposure');
    dom.valSharpness = document.getElementById('val-sharpness');
    dom.btnResetSliders = document.getElementById('btn-reset-sliders');

    dom.btnRotateCw = document.getElementById('btn-rotate-cw');
    dom.btnRotateCcw = document.getElementById('btn-rotate-ccw');
    dom.btnFlipH = document.getElementById('btn-flip-h');
    dom.btnFlipV = document.getElementById('btn-flip-v');
    dom.btnResetTransform = document.getElementById('btn-reset-transform');
    dom.btnOpenCropper = document.getElementById('btn-open-cropper');

    // Presets
    dom.presetBtns = document.querySelectorAll('.preset-pill-btn');

    // Tab 2: Document & Page Settings
    dom.pageSizeChips = document.querySelectorAll('[data-page-size]');
    dom.orientationSegments = document.querySelectorAll('[data-orientation]');
    dom.marginSegments = document.querySelectorAll('[data-margin]');
    dom.fitModeSegments = document.querySelectorAll('[data-fit-mode]');
    dom.colorSwatches = document.querySelectorAll('.color-swatch-btn');
    dom.customColorInput = document.getElementById('custom-bg-color');
    dom.applyAllToggle = document.getElementById('apply-all-toggle');

    // Tab 3: Photo Mode Layouts
    dom.docModeSegment = document.querySelectorAll('[data-doc-mode]');
    dom.layoutCards = document.querySelectorAll('.layout-card');

    // Modals
    dom.cropperModal = document.getElementById('cropper-modal');
    dom.cropperImageEl = document.getElementById('cropper-image-element');
    dom.cropperAspectBtns = document.querySelectorAll('[data-crop-aspect]');
    dom.btnApplyCrop = document.getElementById('btn-apply-crop');
    dom.btnCancelCrop = document.getElementById('btn-cancel-crop');

    dom.progressModal = document.getElementById('export-progress-modal');
    dom.progressSteps = document.querySelectorAll('.export-step-row');

    dom.successModal = document.getElementById('export-success-modal');
    dom.metaFilename = document.getElementById('meta-filename');
    dom.metaPageCount = document.getElementById('meta-page-count');
    dom.metaFileSize = document.getElementById('meta-file-size');
    dom.btnDownloadPdf = document.getElementById('btn-download-pdf');
    dom.btnPreviewPdf = document.getElementById('btn-preview-pdf');

    dom.unsavedModal = document.getElementById('unsaved-modal');
    dom.btnConfirmNewProject = document.getElementById('btn-confirm-new-project');

    // Mobile Navigation & Sheets
    dom.mobileNavItems = document.querySelectorAll('.mobile-nav-item');
    dom.mobileBackdrop = document.getElementById('mobile-drawer-backdrop');
    dom.sidebarLeft = document.querySelector('.studio-sidebar-left');
    dom.sidebarRight = document.querySelector('.studio-sidebar-right');
  }

  /**
   * Initialize Application
   */
  function init() {
    cacheDom();
    UIUtils.initModals();

    // Initialize Viewport Pan/Zoom Controller
    state.viewportController = new UIUtils.CanvasViewportController({
      stageEl: dom.stageViewport,
      wrapperEl: dom.documentSheetTransform,
      sheetEl: dom.documentSheet,
      zoomLabelEl: dom.zoomLevelText
    });

    // Initialize Sortable list for left sequence manager
    state.sortableInstance = UIUtils.initSortableList(dom.pagesContainer, (oldIdx, newIdx) => {
      const movedItem = state.pages.splice(oldIdx, 1)[0];
      state.pages.splice(newIdx, 0, movedItem);
      state.activePageIndex = newIdx;
      renderThumbnails();
      renderActiveCanvasPage();
    });

    bindEvents();
    UIUtils.refreshIcons();
  }

  /**
   * Bind DOM Events
   */
  function bindEvents() {
    // Navigation & View Toggles
    if (dom.openStudioNavBtn) {
      dom.openStudioNavBtn.addEventListener('click', () => {
        if (state.pages.length === 0) {
          loadDemoAssets();
        } else {
          switchView('studio');
        }
      });
    }

    if (dom.newProjectBtn) {
      dom.newProjectBtn.addEventListener('click', () => {
        if (state.pages.length > 0) {
          UIUtils.openModal('unsaved-modal');
        } else {
          switchView('landing');
        }
      });
    }

    if (dom.btnConfirmNewProject) {
      dom.btnConfirmNewProject.addEventListener('click', () => {
        state.pages = [];
        state.activePageIndex = 0;
        UIUtils.closeModal('unsaved-modal');
        switchView('landing');
        UIUtils.showToast({ type: 'info', title: 'New Project', message: 'Workspace reset successfully.' });
      });
    }

    // Document Title Input
    if (dom.docTitleInput) {
      dom.docTitleInput.addEventListener('input', (e) => {
        state.docSettings.title = e.target.value.trim() || 'PixelFold_Document';
      });
    }

    // File Ingestion Handlers
    if (dom.landingUploadBtn && dom.landingFileInput) {
      dom.landingUploadBtn.addEventListener('click', () => dom.landingFileInput.click());
      dom.landingFileInput.addEventListener('change', handleFileInput);
    }

    if (dom.landingDropzone && dom.landingFileInput) {
      dom.landingDropzone.addEventListener('click', () => dom.landingFileInput.click());
      UploadEngine.bindDropzone(dom.landingDropzone, handleDroppedFiles);
    }

    if (dom.sidebarAddFilesBtn && dom.sidebarFileInput) {
      dom.sidebarAddFilesBtn.addEventListener('click', () => dom.sidebarFileInput.click());
      dom.sidebarFileInput.addEventListener('change', handleFileInput);
    }

    if (dom.sidebarClearAllBtn) {
      dom.sidebarClearAllBtn.addEventListener('click', () => {
        if (confirm('Clear all pages from project?')) {
          state.pages = [];
          state.activePageIndex = 0;
          renderThumbnails();
          renderActiveCanvasPage();
        }
      });
    }

    // "Try Demo" Buttons
    if (dom.landingDemoBtn) {
      dom.landingDemoBtn.addEventListener('click', () => loadDemoAssets());
    }

    // Zoom Controls
    if (dom.btnZoomIn) dom.btnZoomIn.addEventListener('click', () => state.viewportController.zoom(0.15));
    if (dom.btnZoomOut) dom.btnZoomOut.addEventListener('click', () => state.viewportController.zoom(-0.15));
    if (dom.btnZoomReset) dom.btnZoomReset.addEventListener('click', () => state.viewportController.reset());
    if (dom.btnZoomFit) dom.btnZoomFit.addEventListener('click', () => state.viewportController.fitToScreen());

    // Bottom Pagination
    if (dom.paginationPrevBtn) {
      dom.paginationPrevBtn.addEventListener('click', () => {
        if (state.activePageIndex > 0) {
          state.activePageIndex--;
          renderThumbnails();
          renderActiveCanvasPage();
        }
      });
    }

    if (dom.paginationNextBtn) {
      dom.paginationNextBtn.addEventListener('click', () => {
        if (state.activePageIndex < state.pages.length - 1) {
          state.activePageIndex++;
          renderThumbnails();
          renderActiveCanvasPage();
        }
      });
    }

    // Right Suite Tab Switching
    dom.suiteTabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetTab = btn.getAttribute('data-tab');
        dom.suiteTabBtns.forEach((b) => b.classList.remove('active'));
        dom.tabPanes.forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        const targetPane = document.getElementById(`tab-pane-${targetTab}`);
        if (targetPane) targetPane.classList.add('active');
        UIUtils.refreshIcons();
      });
    });

    // Image Sliders
    const sliders = [
      { el: dom.sliderBrightness, valEl: dom.valBrightness, key: 'brightness' },
      { el: dom.sliderContrast, valEl: dom.valContrast, key: 'contrast' },
      { el: dom.sliderSaturation, valEl: dom.valSaturation, key: 'saturation' },
      { el: dom.sliderExposure, valEl: dom.valExposure, key: 'exposure' },
      { el: dom.sliderSharpness, valEl: dom.valSharpness, key: 'sharpness' }
    ];

    sliders.forEach(({ el, valEl, key }) => {
      if (!el) return;
      el.addEventListener('input', () => {
        const val = parseInt(el.value, 10);
        valEl.textContent = (val > 0 ? '+' : '') + val;
        const activePage = getActivePage();
        if (activePage) {
          activePage.filters[key] = val;
          updateCanvasLiveFilter();
        }
      });
    });

    if (dom.btnResetSliders) {
      dom.btnResetSliders.addEventListener('click', () => {
        const activePage = getActivePage();
        if (activePage) {
          activePage.filters = { brightness: 0, contrast: 0, saturation: 0, exposure: 0, sharpness: 0 };
          activePage.preset = 'original';
          syncSlidersWithPage(activePage);
          updateCanvasLiveFilter();
          renderThumbnails();
        }
      });
    }

    // Scan Presets
    dom.presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.getAttribute('data-preset');
        dom.presetBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        const activePage = getActivePage();
        if (activePage) {
          activePage.preset = preset;
          updateCanvasLiveFilter();
          renderThumbnails();
        }
      });
    });

    // Transforms (Rotate CW/CCW, Flip H/V)
    if (dom.btnRotateCw) {
      dom.btnRotateCw.addEventListener('click', () => rotateActivePage(90));
    }
    if (dom.btnRotateCcw) {
      dom.btnRotateCcw.addEventListener('click', () => rotateActivePage(-90));
    }
    if (dom.btnFlipH) {
      dom.btnFlipH.addEventListener('click', () => {
        const page = getActivePage();
        if (page) {
          page.flipH = !page.flipH;
          renderActiveCanvasPage();
          renderThumbnails();
        }
      });
    }
    if (dom.btnFlipV) {
      dom.btnFlipV.addEventListener('click', () => {
        const page = getActivePage();
        if (page) {
          page.flipV = !page.flipV;
          renderActiveCanvasPage();
          renderThumbnails();
        }
      });
    }
    if (dom.btnResetTransform) {
      dom.btnResetTransform.addEventListener('click', () => {
        const page = getActivePage();
        if (page) {
          page.rotation = 0;
          page.flipH = false;
          page.flipV = false;
          renderActiveCanvasPage();
          renderThumbnails();
        }
      });
    }

    // Cropper Trigger & Modal
    if (dom.btnOpenCropper) {
      dom.btnOpenCropper.addEventListener('click', () => openCropperModalForActivePage());
    }

    dom.cropperAspectBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        dom.cropperAspectBtns.forEach((b) => b.classList.remove('btn-primary'));
        dom.cropperAspectBtns.forEach((b) => b.classList.add('btn-secondary'));
        btn.classList.remove('btn-secondary');
        btn.classList.add('btn-primary');

        const aspectStr = btn.getAttribute('data-crop-aspect');
        let ratio = NaN;
        if (aspectStr === '1:1') ratio = 1;
        else if (aspectStr === '4:3') ratio = 4 / 3;
        else if (aspectStr === '16:9') ratio = 16 / 9;
        else if (aspectStr === 'a4') ratio = 210 / 297;

        state.cropperAspectRatio = ratio;
        if (state.currentCropper) {
          state.currentCropper.setAspectRatio(ratio);
        }
      });
    });

    if (dom.btnApplyCrop) {
      dom.btnApplyCrop.addEventListener('click', async () => {
        if (!state.currentCropper) return;
        const croppedCanvas = state.currentCropper.getCroppedCanvas();
        if (croppedCanvas) {
          const croppedDataUrl = croppedCanvas.toDataURL('image/jpeg', 0.95);
          const activePage = getActivePage();
          if (activePage) {
            activePage.src = croppedDataUrl;
            activePage.width = croppedCanvas.width;
            activePage.height = croppedCanvas.height;
            activePage.rotation = 0;
            activePage.flipH = false;
            activePage.flipV = false;
          }
        }
        destroyCropper();
        UIUtils.closeModal('cropper-modal');
        renderActiveCanvasPage();
        renderThumbnails();
        UIUtils.showToast({ type: 'success', title: 'Crop Applied', message: 'Image cropped successfully.' });
      });
    }

    if (dom.btnCancelCrop) {
      dom.btnCancelCrop.addEventListener('click', () => {
        destroyCropper();
        UIUtils.closeModal('cropper-modal');
      });
    }

    // Document Settings: Page Size
    dom.pageSizeChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        dom.pageSizeChips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        state.docSettings.pageSize = chip.getAttribute('data-page-size');
        updateSheetDimensions();
      });
    });

    // Orientation Segments
    dom.orientationSegments.forEach((seg) => {
      seg.addEventListener('click', () => {
        dom.orientationSegments.forEach((s) => s.classList.remove('active'));
        seg.classList.add('active');
        state.docSettings.orientation = seg.getAttribute('data-orientation');
        updateSheetDimensions();
      });
    });

    // Margins
    dom.marginSegments.forEach((seg) => {
      seg.addEventListener('click', () => {
        dom.marginSegments.forEach((s) => s.classList.remove('active'));
        seg.classList.add('active');
        state.docSettings.margin = seg.getAttribute('data-margin');
        updateSheetMargins();
      });
    });

    // Image Fit Modes
    dom.fitModeSegments.forEach((seg) => {
      seg.addEventListener('click', () => {
        dom.fitModeSegments.forEach((s) => s.classList.remove('active'));
        seg.classList.add('active');
        state.docSettings.fitMode = seg.getAttribute('data-fit-mode');
        renderActiveCanvasPage();
      });
    });

    // Background Colors
    dom.colorSwatches.forEach((swatch) => {
      swatch.addEventListener('click', () => {
        dom.colorSwatches.forEach((s) => s.classList.remove('active'));
        swatch.classList.add('active');
        const color = swatch.getAttribute('data-color');
        state.docSettings.bgColor = color;
        if (dom.documentSheet) dom.documentSheet.style.backgroundColor = color;
      });
    });

    if (dom.customColorInput) {
      dom.customColorInput.addEventListener('input', (e) => {
        dom.colorSwatches.forEach((s) => s.classList.remove('active'));
        state.docSettings.bgColor = e.target.value;
        if (dom.documentSheet) dom.documentSheet.style.backgroundColor = e.target.value;
      });
    }

    // Photo Mode Switcher
    dom.docModeSegment.forEach((seg) => {
      seg.addEventListener('click', () => {
        dom.docModeSegment.forEach((s) => s.classList.remove('active'));
        seg.classList.add('active');
        const mode = seg.getAttribute('data-doc-mode');
        state.docSettings.mode = mode;
        if (dom.modeBadge) {
          dom.modeBadge.textContent = mode === 'photo' ? 'Photo Album Mode' : 'Document Mode';
        }
        renderActiveCanvasPage();
      });
    });

    // Photo Layouts
    dom.layoutCards.forEach((card) => {
      card.addEventListener('click', () => {
        dom.layoutCards.forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        state.docSettings.photoLayout = parseInt(card.getAttribute('data-layout'), 10);
        renderActiveCanvasPage();
      });
    });

    // Export PDF Button
    if (dom.exportPdfBtn) {
      dom.exportPdfBtn.addEventListener('click', handleExportPdf);
    }

    // Download & Preview PDF from Success Modal
    if (dom.btnDownloadPdf) {
      dom.btnDownloadPdf.addEventListener('click', () => {
        if (state.lastExportResult && state.lastExportResult.blobUrl) {
          const a = document.createElement('a');
          a.href = state.lastExportResult.blobUrl;
          a.download = state.lastExportResult.filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          UIUtils.showToast({ type: 'success', title: 'Downloaded', message: `${state.lastExportResult.filename} saved.` });
        }
      });
    }

    if (dom.btnPreviewPdf) {
      dom.btnPreviewPdf.addEventListener('click', () => {
        if (state.lastExportResult && state.lastExportResult.blobUrl) {
          window.open(state.lastExportResult.blobUrl, '_blank');
        }
      });
    }

    // Keyboard navigation (Arrow keys for prev/next page)
    window.addEventListener('keydown', (e) => {
      if (state.view !== 'studio') return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.key === 'ArrowLeft') {
        if (state.activePageIndex > 0) {
          state.activePageIndex--;
          renderThumbnails();
          renderActiveCanvasPage();
        }
      } else if (e.key === 'ArrowRight') {
        if (state.activePageIndex < state.pages.length - 1) {
          state.activePageIndex++;
          renderThumbnails();
          renderActiveCanvasPage();
        }
      }
    });

    // Mobile Bottom Navigation Tabs
    dom.mobileNavItems.forEach((item) => {
      item.addEventListener('click', () => {
        const action = item.getAttribute('data-mobile-sheet');
        dom.mobileNavItems.forEach((i) => i.classList.remove('active'));

        if (action === 'canvas') {
          closeMobileSheets();
          item.classList.add('active');
        } else if (action === 'pages') {
          toggleMobileSheet(dom.sidebarLeft, item);
        } else if (action === 'tools') {
          toggleMobileSheet(dom.sidebarRight, item);
        }
      });
    });

    if (dom.mobileBackdrop) {
      dom.mobileBackdrop.addEventListener('click', closeMobileSheets);
    }
  }

  function toggleMobileSheet(sheetEl, navItem) {
    const isOpen = sheetEl.classList.contains('sheet-open');
    closeMobileSheets();
    if (!isOpen) {
      sheetEl.classList.add('sheet-open');
      if (dom.mobileBackdrop) dom.mobileBackdrop.classList.add('active');
      navItem.classList.add('active');
    }
  }

  function closeMobileSheets() {
    if (dom.sidebarLeft) dom.sidebarLeft.classList.remove('sheet-open');
    if (dom.sidebarRight) dom.sidebarRight.classList.remove('sheet-open');
    if (dom.mobileBackdrop) dom.mobileBackdrop.classList.remove('active');
  }

  /**
   * View Switching: Landing Page <--> Studio Workspace
   */
  function switchView(viewName) {
    state.view = viewName;
    if (viewName === 'studio') {
      dom.landingView.classList.add('hidden');
      dom.studioWorkspace.classList.remove('hidden');
      updateSheetDimensions();
      updateSheetMargins();
      renderThumbnails();
      renderActiveCanvasPage();
      setTimeout(() => {
        if (state.viewportController) state.viewportController.fitToScreen();
      }, 50);
    } else {
      dom.studioWorkspace.classList.add('hidden');
      dom.landingView.classList.remove('hidden');
    }
    UIUtils.refreshIcons();
  }

  function getActivePage() {
    return state.pages[state.activePageIndex] || null;
  }

  /**
   * Handle File Ingestion
   */
  async function handleFileInput(e) {
    const files = e.target.files;
    if (files && files.length > 0) {
      await processAndAppendFiles(files);
      e.target.value = ''; // Reset input
    }
  }

  async function handleDroppedFiles(files) {
    if (files && files.length > 0) {
      await processAndAppendFiles(files);
    }
  }

  async function processAndAppendFiles(files) {
    UIUtils.showToast({ type: 'info', title: 'Processing', message: `Importing ${files.length} image(s)...` });
    const newPages = await UploadEngine.processFiles(files);

    if (newPages.length > 0) {
      const wasEmpty = state.pages.length === 0;
      state.pages.push(...newPages);
      if (wasEmpty) {
        state.activePageIndex = 0;
        switchView('studio');
      } else {
        renderThumbnails();
        renderActiveCanvasPage();
      }
      UIUtils.showToast({
        type: 'success',
        title: 'Images Ingested',
        message: `Successfully loaded ${newPages.length} new page(s).`
      });
    }
  }

  /**
   * Rotate Active Page
   */
  function rotateActivePage(deg) {
    const page = getActivePage();
    if (!page) return;
    page.rotation = (page.rotation + deg + 360) % 360;
    renderActiveCanvasPage();
    renderThumbnails();
  }

  /**
   * Update Sheet Dimensions (Aspect Ratio) based on page size and orientation
   */
  function updateSheetDimensions() {
    if (!dom.documentSheet) return;
    const sizes = PDFEngine.PAGE_SIZES[state.docSettings.pageSize] || PDFEngine.PAGE_SIZES.a4;
    const isPortrait = state.docSettings.orientation === 'portrait';

    const mmW = isPortrait ? sizes.w : sizes.h;
    const mmH = isPortrait ? sizes.h : sizes.w;
    const ratio = mmW / mmH;

    // We base the default display height on ~640px, scaling width accordingly
    const baseHeight = 640;
    const baseWidth = Math.round(baseHeight * ratio);

    dom.documentSheet.style.width = `${baseWidth}px`;
    dom.documentSheet.style.height = `${baseHeight}px`;

    if (state.viewportController) {
      state.viewportController.fitToScreen();
    }
  }

  /**
   * Update Sheet Margins
   */
  function updateSheetMargins() {
    if (!dom.documentSheet) return;
    const marginMm = PDFEngine.MARGINS[state.docSettings.margin] || 0;
    // Scale mm to display px roughly (e.g. 1mm ≈ 2.15px on a 640px sheet)
    const pxMargin = Math.round(marginMm * 2.15);
    dom.documentSheet.style.padding = `${pxMargin}px`;
  }

  /**
   * Render Sidebar Page Thumbnails
   */
  function renderThumbnails() {
    if (!dom.pagesContainer) return;

    if (dom.pageCountBadge) {
      dom.pageCountBadge.textContent = `${state.pages.length} Pages`;
    }

    if (dom.paginationCurrentLabel) {
      dom.paginationCurrentLabel.textContent =
        state.pages.length > 0 ? `Page ${state.activePageIndex + 1} of ${state.pages.length}` : 'No Pages';
    }

    dom.pagesContainer.innerHTML = '';

    if (state.pages.length === 0) {
      dom.pagesContainer.innerHTML = `
        <div style="padding: 30px 10px; text-align: center; color: var(--text-muted); font-size: 13px;">
          <i data-lucide="image" style="width: 32px; height: 32px; margin: 0 auto 12px; opacity: 0.4;"></i>
          <div>No pages in project.</div>
          <div style="font-size: 11px; margin-top: 4px;">Click "+ Add" to import images.</div>
        </div>
      `;
      UIUtils.refreshIcons();
      return;
    }

    state.pages.forEach((page, index) => {
      const card = document.createElement('div');
      card.className = `page-thumbnail-card ${index === state.activePageIndex ? 'active' : ''}`;
      card.setAttribute('data-index', index);

      const filterCss = CanvasEditEngine.getCSSFilterString(page.filters, page.preset);
      const transformCss = `rotate(${page.rotation}deg) scale(${page.flipH ? -1 : 1}, ${page.flipV ? -1 : 1})`;

      card.innerHTML = `
        <div class="page-card-top">
          <div class="page-index-pill">#${index + 1}</div>
          <div class="drag-handle" title="Drag to reorder">
            <i data-lucide="grip-vertical" style="width: 16px; height: 16px;"></i>
          </div>
        </div>
        <div class="page-preview-box">
          <img src="${page.src}" alt="Page ${index + 1}" style="filter: ${filterCss}; transform: ${transformCss};" />
        </div>
        <div class="thumb-quick-actions">
          <button class="thumb-action-btn btn-crop" title="Crop Image">
            <i data-lucide="crop" style="width: 13px; height: 13px;"></i>
          </button>
          <button class="thumb-action-btn btn-rotate" title="Rotate 90°">
            <i data-lucide="rotate-cw" style="width: 13px; height: 13px;"></i>
          </button>
          <button class="thumb-action-btn btn-duplicate" title="Duplicate Page">
            <i data-lucide="copy" style="width: 13px; height: 13px;"></i>
          </button>
          <button class="thumb-action-btn btn-delete" title="Delete Page">
            <i data-lucide="trash-2" style="width: 13px; height: 13px;"></i>
          </button>
        </div>
        <div class="page-card-meta">
          <span class="page-card-name" title="${page.name}">${page.name}</span>
          <span>${page.width}x${page.height}</span>
        </div>
      `;

      // Card selection
      card.addEventListener('click', (e) => {
        if (e.target.closest('.thumb-action-btn, .drag-handle')) return;
        state.activePageIndex = index;
        renderThumbnails();
        renderActiveCanvasPage();
      });

      // Quick Actions
      card.querySelector('.btn-crop').addEventListener('click', (e) => {
        e.stopPropagation();
        state.activePageIndex = index;
        renderThumbnails();
        renderActiveCanvasPage();
        openCropperModalForActivePage();
      });

      card.querySelector('.btn-rotate').addEventListener('click', (e) => {
        e.stopPropagation();
        page.rotation = (page.rotation + 90) % 360;
        renderThumbnails();
        renderActiveCanvasPage();
      });

      card.querySelector('.btn-duplicate').addEventListener('click', (e) => {
        e.stopPropagation();
        const clone = JSON.parse(JSON.stringify(page));
        clone.id = UploadEngine.generateId();
        clone.name = page.name.replace(/(\.[^.]+)$/, '_copy$1');
        state.pages.splice(index + 1, 0, clone);
        state.activePageIndex = index + 1;
        renderThumbnails();
        renderActiveCanvasPage();
        UIUtils.showToast({ type: 'success', title: 'Duplicated', message: `Page #${index + 1} duplicated.` });
      });

      card.querySelector('.btn-delete').addEventListener('click', (e) => {
        e.stopPropagation();
        state.pages.splice(index, 1);
        if (state.activePageIndex >= state.pages.length) {
          state.activePageIndex = Math.max(0, state.pages.length - 1);
        }
        renderThumbnails();
        renderActiveCanvasPage();
        UIUtils.showToast({ type: 'info', title: 'Page Removed', message: `Page was removed.` });
      });

      dom.pagesContainer.appendChild(card);
    });

    UIUtils.refreshIcons();
  }

  /**
   * Render Main Viewport Canvas Stage
   */
  function renderActiveCanvasPage() {
    if (!dom.sheetContentContainer) return;
    dom.sheetContentContainer.innerHTML = '';

    const activePage = getActivePage();
    if (!activePage) {
      dom.sheetContentContainer.innerHTML = `
        <div style="color: #94a3b8; font-size: 14px; text-align: center;">
          <i data-lucide="file-plus" style="width: 40px; height: 40px; margin: 0 auto 10px; opacity: 0.5;"></i>
          <div>No page selected</div>
        </div>
      `;
      UIUtils.refreshIcons();
      return;
    }

    syncSlidersWithPage(activePage);

    const isPhotoAlbum = state.docSettings.mode === 'photo';
    const photoLayout = state.docSettings.photoLayout;
    const fitMode = state.docSettings.fitMode;

    if (!isPhotoAlbum || photoLayout === 1) {
      // Single Page Document Mode
      const img = document.createElement('img');
      img.id = 'active-sheet-img';
      img.src = activePage.src;
      img.className = 'sheet-image-element';

      const isRotated90 = activePage.rotation === 90 || activePage.rotation === 270;
      if (isRotated90) {
        const containerW = dom.sheetContentContainer.clientWidth || 450;
        const containerH = dom.sheetContentContainer.clientHeight || 640;
        img.style.maxWidth = `${containerH}px`;
        img.style.maxHeight = `${containerW}px`;
      } else {
        img.style.maxWidth = '100%';
        img.style.maxHeight = '100%';
      }

      img.style.objectFit = fitMode === 'fill' ? 'cover' : 'contain';
      img.style.width = fitMode === 'fill' ? '100%' : 'auto';
      img.style.height = fitMode === 'fill' ? '100%' : 'auto';
      img.style.transform = `rotate(${activePage.rotation}deg) scale(${activePage.flipH ? -1 : 1}, ${activePage.flipV ? -1 : 1})`;
      img.style.filter = CanvasEditEngine.getCSSFilterString(activePage.filters, activePage.preset);

      dom.sheetContentContainer.appendChild(img);
    } else {
      // Photo Album Multi-Image Grid
      const grid = document.createElement('div');
      grid.className = `sheet-photo-grid grid-${photoLayout}-photo`;

      // Determine items in current page grouping
      const itemsPerPage = photoLayout;
      const pageBlock = Math.floor(state.activePageIndex / itemsPerPage);
      const startIdx = pageBlock * itemsPerPage;
      const pageItems = state.pages.slice(startIdx, startIdx + itemsPerPage);

      pageItems.forEach((p) => {
        const cell = document.createElement('div');
        cell.className = 'grid-photo-cell';
        const img = document.createElement('img');
        img.src = p.src;
        img.style.objectFit = fitMode === 'fill' ? 'cover' : 'contain';
        img.style.transform = `rotate(${p.rotation}deg) scale(${p.flipH ? -1 : 1}, ${p.flipV ? -1 : 1})`;
        img.style.filter = CanvasEditEngine.getCSSFilterString(p.filters, p.preset);
        cell.appendChild(img);
        grid.appendChild(cell);
      });

      dom.sheetContentContainer.appendChild(grid);
    }

    UIUtils.refreshIcons();
  }

  /**
   * Fast real-time slider/preset update without rebuilding DOM
   */
  function updateCanvasLiveFilter() {
    const activePage = getActivePage();
    if (!activePage) return;

    const img = document.getElementById('active-sheet-img');
    const filterCss = CanvasEditEngine.getCSSFilterString(activePage.filters, activePage.preset);
    if (img) {
      img.style.filter = filterCss;
    }

    // Update active thumbnail card as well
    const activeCard = dom.pagesContainer.querySelector(`.page-thumbnail-card[data-index="${state.activePageIndex}"] img`);
    if (activeCard) {
      activeCard.style.filter = filterCss;
    }
  }

  /**
   * Sync slider values and presets with active page model
   */
  function syncSlidersWithPage(page) {
    if (!page) return;
    const f = page.filters || {};
    if (dom.sliderBrightness) {
      dom.sliderBrightness.value = f.brightness || 0;
      dom.valBrightness.textContent = (f.brightness > 0 ? '+' : '') + (f.brightness || 0);
    }
    if (dom.sliderContrast) {
      dom.sliderContrast.value = f.contrast || 0;
      dom.valContrast.textContent = (f.contrast > 0 ? '+' : '') + (f.contrast || 0);
    }
    if (dom.sliderSaturation) {
      dom.sliderSaturation.value = f.saturation || 0;
      dom.valSaturation.textContent = (f.saturation > 0 ? '+' : '') + (f.saturation || 0);
    }
    if (dom.sliderExposure) {
      dom.sliderExposure.value = f.exposure || 0;
      dom.valExposure.textContent = (f.exposure > 0 ? '+' : '') + (f.exposure || 0);
    }
    if (dom.sliderSharpness) {
      dom.sliderSharpness.value = f.sharpness || 0;
      dom.valSharpness.textContent = (f.sharpness > 0 ? '+' : '') + (f.sharpness || 0);
    }

    // Sync presets
    dom.presetBtns.forEach((btn) => {
      const p = btn.getAttribute('data-preset');
      if (p === (page.preset || 'original')) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  /**
   * Cropper Modal
   */
  async function openCropperModalForActivePage() {
    const activePage = getActivePage();
    if (!activePage || !window.Cropper) return;

    destroyCropper();

    let sourceForCropper = activePage.src;
    if (activePage.rotation !== 0 || activePage.flipH || activePage.flipV) {
      try {
        const baked = await CanvasEditEngine.processToDataURL(activePage.src, {
          rotation: activePage.rotation,
          flipH: activePage.flipH,
          flipV: activePage.flipV
        });
        sourceForCropper = baked.dataUrl;
      } catch (err) {
        console.warn('Could not pre-bake image for cropper:', err);
      }
    }

    dom.cropperImageEl.src = sourceForCropper;

    UIUtils.openModal('cropper-modal');

    // Wait for modal transition to finish before initializing Cropper
    setTimeout(() => {
      state.currentCropper = new window.Cropper(dom.cropperImageEl, {
        aspectRatio: state.cropperAspectRatio,
        viewMode: 1,
        dragMode: 'move',
        autoCropArea: 0.9,
        restore: false,
        guides: true,
        center: true,
        highlight: false,
        cropBoxMovable: true,
        cropBoxResizable: true,
        toggleDragModeOnDblclick: false
      });
    }, 200);
  }

  function destroyCropper() {
    if (state.currentCropper) {
      state.currentCropper.destroy();
      state.currentCropper = null;
    }
  }

  /**
   * Export PDF Flow Orchestration
   */
  async function handleExportPdf() {
    if (state.pages.length === 0) {
      UIUtils.showToast({ type: 'warning', title: 'Export Failed', message: 'Add at least one image to export.' });
      return;
    }

    // Open step progress modal
    UIUtils.openModal('export-progress-modal');
    resetProgressSteps();

    try {
      const result = await PDFEngine.generatePDF(state.pages, state.docSettings, (step, total, text) => {
        updateProgressStep(step, text);
      });

      state.lastExportResult = result;

      // Small delay for luxury feel
      await new Promise((r) => setTimeout(r, 600));

      UIUtils.closeModal('export-progress-modal');

      // Populate Success Modal
      if (dom.metaFilename) dom.metaFilename.textContent = result.filename;
      if (dom.metaPageCount) dom.metaPageCount.textContent = `${result.pageCount} Pages`;
      if (dom.metaFileSize) dom.metaFileSize.textContent = UIUtils.formatBytes(result.size);

      UIUtils.openModal('export-success-modal');
    } catch (err) {
      UIUtils.closeModal('export-progress-modal');
      UIUtils.showToast({ type: 'error', title: 'PDF Synthesis Error', message: err.message });
    }
  }

  function resetProgressSteps() {
    dom.progressSteps.forEach((stepEl, idx) => {
      stepEl.classList.remove('active', 'done');
      if (idx === 0) stepEl.classList.add('active');
    });
  }

  function updateProgressStep(stepIndex, text) {
    dom.progressSteps.forEach((stepEl, idx) => {
      if (idx + 1 < stepIndex) {
        stepEl.classList.remove('active');
        stepEl.classList.add('done');
      } else if (idx + 1 === stepIndex) {
        stepEl.classList.add('active');
        stepEl.classList.remove('done');
      } else {
        stepEl.classList.remove('active', 'done');
      }
    });
  }

  /**
   * "Try Demo" Suite Generator:
   * Generates 4 rich synthetic canvas documents with zero network latency.
   */
  async function loadDemoAssets() {
    UIUtils.showToast({ type: 'info', title: 'Loading Demo', message: 'Generating 4 executive sample documents...' });

    const demoPages = [];

    // Helper: Create offscreen canvas
    function createDemoCanvas(width, height) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      return { canvas, ctx };
    }

    // Asset 1: Executive Service Agreement & NDA (Scanned Document)
    {
      const { canvas, ctx } = createDemoCanvas(1000, 1400);
      // Textured paper
      ctx.fillStyle = '#faf8f5';
      ctx.fillRect(0, 0, 1000, 1400);

      // Letterhead
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('PIXELFOLD GLOBAL CORP', 80, 100);

      ctx.fillStyle = '#64748b';
      ctx.font = '14px sans-serif';
      ctx.fillText('EXECUTIVE STRATEGY & CONFIDENTIAL MASTER AGREEMENT', 80, 130);
      ctx.fillText('Document Ref: PF-2026-09A | Classification: Strictly Confidential', 80, 155);

      // Divider line
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(80, 180);
      ctx.lineTo(920, 180);
      ctx.stroke();

      // Simulated paragraphs
      ctx.fillStyle = '#334155';
      for (let y = 220; y < 1050; y += 28) {
        const lineW = y % 80 === 0 ? 500 : (y % 120 === 0 ? 750 : 840);
        ctx.fillRect(80, y, lineW, 9);
      }

      // Executive Seal & Badge
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(820, 1180, 60, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#4f46e5';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VERIFIED SEAL', 820, 1175);
      ctx.fillText('2026', 820, 1195);
      ctx.textAlign = 'left';

      // Signature line
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(80, 1220);
      ctx.lineTo(340, 1220);
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.font = '14px sans-serif';
      ctx.fillText('Authorized Signature / Executive Board', 80, 1245);

      demoPages.push({
        id: UploadEngine.generateId(),
        name: 'Executive_Master_Agreement.pdf_scan.jpg',
        size: 245000,
        type: 'image/jpeg',
        src: canvas.toDataURL('image/jpeg', 0.95),
        width: 1000,
        height: 1400,
        rotation: 0,
        flipH: false,
        flipV: false,
        filters: { brightness: 0, contrast: 15, saturation: 0, exposure: 0, sharpness: 25 },
        preset: 'scan',
        cropData: null
      });
    }

    // Asset 2: Luxury Architectural Photography
    {
      const { canvas, ctx } = createDemoCanvas(1400, 1000);
      // Twilight Sky Gradient
      const grad = ctx.createLinearGradient(0, 0, 0, 1000);
      grad.addColorStop(0, '#090d16');
      grad.addColorStop(0.4, '#1e1b4b');
      grad.addColorStop(0.8, '#4338ca');
      grad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1400, 1000);

      // Architectural Glass Structure
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(350, 800);
      ctx.lineTo(700, 250);
      ctx.lineTo(1050, 800);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Interior warm glow
      const interiorGrad = ctx.createRadialGradient(700, 600, 20, 700, 600, 300);
      interiorGrad.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
      interiorGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = interiorGrad;
      ctx.beginPath();
      ctx.arc(700, 600, 300, 0, Math.PI * 2);
      ctx.fill();

      // Architectural Watermark
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('THE OBSIDIAN PAVILION — REYKJAVIK', 70, 920);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '14px sans-serif';
      ctx.fillText('Medium Format Hasselblad • 35mm f/1.4 • ISO 64', 70, 950);

      demoPages.push({
        id: UploadEngine.generateId(),
        name: 'Architectural_Pavilion_Twilight.jpg',
        size: 380000,
        type: 'image/jpeg',
        src: canvas.toDataURL('image/jpeg', 0.95),
        width: 1400,
        height: 1000,
        rotation: 0,
        flipH: false,
        flipV: false,
        filters: { brightness: 5, contrast: 20, saturation: 25, exposure: 0, sharpness: 10 },
        preset: 'vibrant',
        cropData: null
      });
    }

    // Asset 3: Architectural Blueprint & Structural Draft
    {
      const { canvas, ctx } = createDemoCanvas(1200, 900);
      // Blueprint Cyan
      ctx.fillStyle = '#0f3a68';
      ctx.fillRect(0, 0, 1200, 900);

      // Grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      for (let x = 0; x < 1200; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 900);
        ctx.stroke();
      }
      for (let y = 0; y < 900; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1200, y);
        ctx.stroke();
      }

      // Structural Walls
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeRect(180, 150, 840, 600);
      ctx.strokeRect(180, 150, 400, 320);
      ctx.strokeRect(580, 150, 440, 320);
      ctx.strokeRect(180, 470, 500, 280);

      // Room Text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('STUDIO CHAMBER (42.5 m²)', 220, 300);
      ctx.fillText('EXECUTIVE SUITE (54.0 m²)', 640, 300);
      ctx.fillText('CONFERENCE ATRIUM (68.2 m²)', 260, 620);

      // Compass Rose
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(1080, 120, 40, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('N', 1075, 95);

      demoPages.push({
        id: UploadEngine.generateId(),
        name: 'Structural_Blueprint_Schematic.png',
        size: 310000,
        type: 'image/png',
        src: canvas.toDataURL('image/png'),
        width: 1200,
        height: 900,
        rotation: 0,
        flipH: false,
        flipV: false,
        filters: { brightness: 0, contrast: 30, saturation: 0, exposure: 0, sharpness: 15 },
        preset: 'original',
        cropData: null
      });
    }

    // Asset 4: Fintech Mobile Design Spec Draft
    {
      const { canvas, ctx } = createDemoCanvas(1000, 1400);
      ctx.fillStyle = '#0b0f19';
      ctx.fillRect(0, 0, 1000, 1400);

      // Title
      ctx.fillStyle = '#8b5cf6';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('PIXELFOLD PAY — MOBILE UI WIREFRAME SPEC', 80, 90);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.fillText('Design System v3.2 • High Fidelity Component Sheet', 80, 120);

      // Device Frame
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 3;
      ctx.roundRect(260, 180, 480, 950, 44);
      ctx.stroke();

      // Phone screen content
      ctx.fillStyle = '#111827';
      ctx.roundRect(275, 200, 450, 910, 36);
      ctx.fill();

      // Card element
      const cardGrad = ctx.createLinearGradient(310, 320, 690, 520);
      cardGrad.addColorStop(0, '#4f46e5');
      cardGrad.addColorStop(1, '#7c3aed');
      ctx.fillStyle = cardGrad;
      ctx.roundRect(310, 300, 380, 200, 20);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('•••• 8842', 340, 450);
      ctx.font = '14px sans-serif';
      ctx.fillText('PORTFOLIO BALANCE: $128,450.00', 340, 350);

      // Transactions
      ctx.fillStyle = '#374151';
      ctx.roundRect(310, 540, 380, 70, 14);
      ctx.roundRect(310, 630, 380, 70, 14);
      ctx.roundRect(310, 720, 380, 70, 14);
      ctx.fill();

      // Color Swatches
      const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];
      colors.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(320 + idx * 75, 1240, 24, 0, Math.PI * 2);
        ctx.fill();
      });

      demoPages.push({
        id: UploadEngine.generateId(),
        name: 'Fintech_Mobile_Design_Spec.png',
        size: 340000,
        type: 'image/png',
        src: canvas.toDataURL('image/png'),
        width: 1000,
        height: 1400,
        rotation: 0,
        flipH: false,
        flipV: false,
        filters: { brightness: 0, contrast: 10, saturation: 15, exposure: 0, sharpness: 10 },
        preset: 'original',
        cropData: null
      });
    }

    state.pages = demoPages;
    state.activePageIndex = 0;
    switchView('studio');
    UIUtils.showToast({
      type: 'success',
      title: 'Demo Loaded',
      message: '4 luxury demo assets are ready to organize, edit, and export.'
    });
  }

  // Public API
  return {
    init,
    state,
    switchView,
    loadDemoAssets
  };
})();

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  PixelFoldApp.init();
});
