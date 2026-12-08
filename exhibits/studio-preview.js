(function () {
  'use strict';

  const projects = {
    paper: ['stack', .82],
    grader: ['overlay', .62],
    phone: ['sessions', .43],
    family: ['tree', .82],
    ledger: ['report', .64],
    slot: ['trade', .48]
  };

  class StudioPreview extends HTMLElement {
    connectedCallback() {
      if (this.built) return;
      this.built = true;
      const frame = document.createElement('div');
      frame.className = 'studio-object';
      const poster = document.createElement('img');
      poster.src = this.dataset.poster;
      poster.alt = this.dataset.alt;
      poster.width = 900;
      poster.height = 560;
      frame.append(poster);
      this.poster = poster;
      this.frame = frame;

      const controls = document.createElement('div');
      controls.className = 'studio-actions';
      const primary = document.createElement('a');
      primary.href = this.dataset.href;
      primary.textContent = 'Open 3D exhibit';
      const secondary = document.createElement('button');
      secondary.type = 'button';
      secondary.textContent = 'Turn model';
      secondary.addEventListener('click', () => this.turn(secondary));
      this.button = secondary;
      this.status = document.createElement('p');
      this.status.className = 'studio-note';
      this.status.setAttribute('role', 'status');
      this.status.hidden = true;
      controls.append(primary, secondary);
      this.append(frame, controls, this.status);
    }

    disconnectedCallback() {
      this.request = null;
      this.scene?.dispose();
      this.scene = null;
      this.canvas?.remove();
      this.poster.hidden = false;
      this.button.disabled = false;
      this.button.textContent = 'Turn model';
      this.status.hidden = true;
    }

    async turn(button) {
      if (this.scene) {
        this.scene.reset();
        this.canvas.focus();
        return;
      }
      const request = {};
      this.request = request;
      button.disabled = true;
      button.textContent = 'Loading…';
      this.status.hidden = true;
      const canvas = document.createElement('canvas');
      canvas.tabIndex = 0;
      canvas.setAttribute('aria-label', this.dataset.alt + '. Drag or use the arrow keys to turn.');
      this.canvas = canvas;
      this.frame.append(canvas);
      try {
        const model = await window.researchExhibits.mount(this.dataset.project, canvas, () => {});
        if (!this.isConnected || request !== this.request) { model.dispose(); return; }
        this.scene = model;
        const [opening, amount] = projects[this.dataset.project];
        model.chapter(opening);
        model.state(amount, 0);
        this.poster.hidden = true;
        button.textContent = 'Reset angle';
        this.status.textContent = 'Drag the model or use the arrow keys to turn it.';
        this.status.hidden = false;
        canvas.focus({ preventScroll: true });
      } catch {
        if (request !== this.request) return;
        this.scene?.dispose();
        this.scene = null;
        canvas.remove();
        this.poster.hidden = false;
        button.textContent = 'Turn model';
        this.status.textContent = 'This browser could not open the 3D preview.';
        this.status.hidden = false;
      } finally {
        if (request === this.request) button.disabled = false;
      }
    }
  }
  if ('customElements' in window) customElements.define('studio-project-preview', StudioPreview);
})();
