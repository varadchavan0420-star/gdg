/**
 * PixelFold - UI Utilities, Toast Notifications, Modal Engine, and Pan-Zoom Controller
 */

const UIUtils = (() => {
  /**
   * Format bytes into readable string (e.g. "1.45 MB")
   */
  function formatBytes(bytes, decimals = 2) {
    if (!bytes || bytes === 0) return '0 KB';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }

  /**
   * Safely refresh Lucide vector icons
   */
  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  /**
   * Toast Notification System
   */
  function showToast({ type = 'info', title = 'Notice', message = '', duration = 4000 }) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle-2';
    if (type === 'error') iconName = 'alert-circle';
    if (type === 'warning') iconName = 'alert-triangle';

    toast.innerHTML = `
      <div class="toast-icon">
        <i data-lucide="${iconName}" style="width: 20px; height: 20px;"></i>
      </div>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        ${message ? `<div class="toast-msg">${message}</div>` : ''}
      </div>
      <button class="btn-icon" style="width: 24px; height: 24px; margin-left: 4px;" aria-label="Close">
        <i data-lucide="x" style="width: 14px; height: 14px;"></i>
      </button>
    `;

    const closeBtn = toast.querySelector('button');
    closeBtn.addEventListener('click', () => removeToast(toast));

    container.appendChild(toast);
    refreshIcons();

    // Trigger enter animation
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    let autoTimer = setTimeout(() => {
      removeToast(toast);
    }, duration);

    function removeToast(el) {
      clearTimeout(autoTimer);
      el.classList.remove('show');
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 300);
    }
  }

  /**
   * Modal Management
   */
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    refreshIcons();
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('open');
    // Check if any other modal is still open
    if (!document.querySelector('.modal-overlay.open')) {
      document.body.style.overflow = '';
    }
  }

  function initModals() {
    // Backdrop click dismiss
    document.querySelectorAll('.modal-overlay').forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('open');
          if (!document.querySelector('.modal-overlay.open')) {
            document.body.style.overflow = '';
          }
        }
      });

      // Close buttons inside modal
      modal.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => {
          modal.classList.remove('open');
          if (!document.querySelector('.modal-overlay.open')) {
            document.body.style.overflow = '';
          }
        });
      });
    });

    // Escape key closes open modal
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const openModalEl = document.querySelector('.modal-overlay.open');
        if (openModalEl) {
          openModalEl.classList.remove('open');
          document.body.style.overflow = '';
        }
      }
    });
  }

  /**
   * Interactive Pan & Zoom Controller for Main Canvas Viewport
   */
  class CanvasViewportController {
    constructor({ stageEl, wrapperEl, sheetEl, zoomLabelEl }) {
      this.stage = stageEl;
      this.wrapper = wrapperEl;
      this.sheet = sheetEl;
      this.zoomLabel = zoomLabelEl;

      this.scale = 1;
      this.minScale = 0.2;
      this.maxScale = 3.5;
      this.panX = 0;
      this.panY = 0;

      this.isPanning = false;
      this.startX = 0;
      this.startY = 0;

      this.initEvents();
    }

    updateTransform() {
      if (!this.wrapper) return;
      this.wrapper.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.scale})`;
      if (this.zoomLabel) {
        this.zoomLabel.textContent = `${Math.round(this.scale * 100)}%`;
      }
    }

    zoom(delta) {
      const newScale = Math.min(this.maxScale, Math.max(this.minScale, this.scale + delta));
      this.scale = Number(newScale.toFixed(2));
      this.updateTransform();
    }

    setZoom(value) {
      this.scale = Math.min(this.maxScale, Math.max(this.minScale, value));
      this.updateTransform();
    }

    reset() {
      this.scale = 1;
      this.panX = 0;
      this.panY = 0;
      this.updateTransform();
    }

    fitToScreen() {
      if (!this.stage || !this.sheet) return;
      const stageRect = this.stage.getBoundingClientRect();
      const sheetRect = this.sheet.getBoundingClientRect();

      // Measure unscaled sheet dimensions
      const unscaledWidth = this.sheet.offsetWidth || 500;
      const unscaledHeight = this.sheet.offsetHeight || 700;

      const padding = 60;
      const availWidth = stageRect.width - padding;
      const availHeight = stageRect.height - padding;

      const scaleW = availWidth / unscaledWidth;
      const scaleH = availHeight / unscaledHeight;
      const targetScale = Math.min(scaleW, scaleH, 1.25);

      this.scale = Number(Math.max(0.3, targetScale).toFixed(2));
      this.panX = 0;
      this.panY = 0;
      this.updateTransform();
    }

    initEvents() {
      if (!this.stage) return;

      // Mouse drag pan
      this.stage.addEventListener('mousedown', (e) => {
        // Only trigger on primary mouse button and not on interactive child buttons
        if (e.button !== 0 || e.target.closest('button, input, .no-pan')) return;
        this.isPanning = true;
        this.startX = e.clientX - this.panX;
        this.startY = e.clientY - this.panY;
        this.stage.classList.add('panning');
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.isPanning) return;
        this.panX = e.clientX - this.startX;
        this.panY = e.clientY - this.startY;
        this.updateTransform();
      });

      window.addEventListener('mouseup', () => {
        if (this.isPanning) {
          this.isPanning = false;
          this.stage.classList.remove('panning');
        }
      });

      // Wheel zoom (Ctrl + wheel or standard wheel)
      this.stage.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        this.zoom(delta);
      }, { passive: false });
    }
  }

  /**
   * SortableJS drag-and-drop initialization
   */
  function initSortableList(containerEl, onReorderCallback) {
    if (!window.Sortable || !containerEl) return null;

    return new window.Sortable(containerEl, {
      animation: 200,
      handle: '.drag-handle',
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      dragClass: 'sortable-drag',
      onEnd: (evt) => {
        if (typeof onReorderCallback === 'function' && evt.oldIndex !== evt.newIndex) {
          onReorderCallback(evt.oldIndex, evt.newIndex);
        }
      }
    });
  }

  return {
    formatBytes,
    refreshIcons,
    showToast,
    openModal,
    closeModal,
    initModals,
    CanvasViewportController,
    initSortableList
  };
})();

window.UIUtils = UIUtils;
