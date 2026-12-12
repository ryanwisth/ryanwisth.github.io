(function () {
  'use strict';

  const prefix = '#exhibit-';
  const overviewLabel = 'Six models in one gallery. Drag or use the arrow keys to turn the room. Select a model or its label to begin.';
  const lessonLabel = 'Interactive exhibit model. Select a highlighted part to follow it. Drag or use the arrow keys to turn the model. Use plus and minus to zoom. Escape returns to the gallery.';

  class StudioGallery extends HTMLElement {
    connectedCallback() {
      if (this.connection) return;
      const connection = new AbortController();
      this.connection = connection;
      const { signal } = connection;
      const get = selector => this.querySelector(selector);
      const canvas = get('canvas');
      const room = get('.studio-gallery-room');
      const message = get('[role="status"]');
      const reset = get('[data-gallery-reset]');
      const signsPanel = get('.studio-gallery-signs');
      const signs = new Map([...signsPanel.querySelectorAll('a')].map(link => [link.dataset.galleryLabel, link]));
      const modelTitle = get('[data-model-title]');
      const modelNumber = get('[data-model-number]');
      const modelOpen = get('[data-model-open]');
      const previous = get('[data-model-prev]');
      const next = get('[data-model-next]');
      const order = [...signs.keys()];
      const overlay = get('.studio-gallery-lesson-bar');
      const heading = get('[data-gallery-lesson-title]');
      const back = get('[data-gallery-back]');
      const controlsButton = get('[data-gallery-controls]');
      const lesson = get('[data-gallery-lesson]');
      let reader;
      let stageElements = [];
      let active;
      let savedScroll;
      let sequence = 0;
      let failed = false;
      let closeRequested = false;

      function currentLink() {
        return location.hash.startsWith(prefix) ? location.hash.slice(prefix.length) : null;
      }
      function addOverlay(template) {
        const content = template.content.cloneNode(true);
        stageElements.push(...content.children);
        room.append(content);
      }
      function clearLesson() {
        reader?.dispose();
        reader = undefined;
        stageElements.forEach(node => node.remove());
        stageElements = [];
        lesson.replaceChildren();
        lesson.closest('studio-gallery')?.removeAttribute('data-panel');
        controlsButton.hidden = true;
      }
      const hover = id => {
        signs.forEach((link, key) => link.classList.toggle('active', key === id));
      };
      const position = (labels, width, height, grip, component) => {
        if (failed) return;
        if (reader || grip) {
          reader?.labels(labels, width, height, grip, component);
          return;
        }
        const compact = width < 700;
        this.toggleAttribute('data-compact', compact);
        if (compact && labels.length) {
          const distance = p => Math.abs(p.x-width/2);
          const { id } = labels.reduce((near, p) => distance(p) < distance(near) ? p : near);
          if (modelOpen.dataset.modelOpen !== id) {
            const index = order.indexOf(id);
            modelOpen.dataset.modelOpen = id;
            modelNumber.textContent = 'Model ' + (index+1) + ' of ' + order.length;
            modelTitle.textContent = window.researchChapters[id][0].title;
            modelOpen.setAttribute('aria-label','Explore ' + signs.get(id).textContent);
            previous.disabled = index === 0;
            next.disabled = index === order.length-1;
          }
        }
        // The visible name is the engraved placard in the scene; the link is a
        // hit area over it (shown on keyboard focus). Off-screen plinths on a
        // phone keep their link out of the way instead of piling at the edge.
        for (const { id, x, y } of labels) {
          const link = signs.get(id);
          const outside = x < -40 || x > width + 40;
          link.classList.toggle('is-offstage', outside);
          link.style.left = Math.max(0, Math.min(width, x)) + 'px';
          link.style.top = Math.max(15, Math.min(height - 22, y)) + 'px';
        }
        if (!this.hasAttribute('data-live')) {
          this.setAttribute('data-live', '');
          message.hidden = true;
          reset.hidden = false;
          if (signs.has(currentLink())) open(currentLink(), false);
        }
      };

      const open = async (id, push = true) => {
        if (active || !this.hasAttribute('data-live') || !signs.has(id)) return;
        const link = signs.get(id);
        const token = ++sequence;
        active = id;
        closeRequested = false;
        savedScroll = window.scrollY;
        if (push) history.pushState({ studioExhibit: id }, '', prefix + id);
        this.dataset.mode = 'entering';
        signsPanel.hidden = true;
        overlay.hidden = false;
        heading.textContent = link.textContent;
        delete heading.dataset.chapter;
        room.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        back.focus({ preventScroll: true });

        const amount = await this.scene.enter(id);
        if (signal.aborted || token !== sequence || amount === null) return;
        this.dataset.mode = 'lesson';
        canvas.setAttribute('aria-label', lessonLabel);
        addOverlay(get('[data-gallery-overlays]'));
        if (id === 'paper') addOverlay(get('[data-gallery-flat]'));
        const lab = get('[data-gallery-reader]').content.firstElementChild.cloneNode(true);
        lab.dataset.exhibit = id;
        lab.querySelector('[data-gallery-case-study]').href = link.href;
        lab.querySelector('[data-gallery-reader-back]').addEventListener('click', returnToRoom);
        lesson.append(lab);
        reader = window.initializeResearchExhibit(lab, {
          stage: room, scene: this.scene, amount,
          chapter(_, index, total) {
            heading.dataset.chapter = window.researchChapters[id][index].tab;
            room.style.setProperty('--lesson-progress', ((index + 1) / total).toFixed(3));
            const progress = lab.querySelector('[data-gallery-progress]');
            progress.textContent = 'Chapter ' + (index + 1) + ' of ' + total;
          }
        });
        controlsButton.hidden = false;
        this.removeAttribute('data-panel');
        controlsButton.textContent = 'Controls & notes';
        controlsButton.setAttribute('aria-controls',lab.id);
        controlsButton.setAttribute('aria-expanded','false');
        reader.preview();
      };

      const close = async () => {
        if (!active || this.dataset.mode === 'returning') return;
        const token = ++sequence;
        const link = signs.get(active);
        this.dataset.mode = 'returning';
        clearLesson();
        room.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        const restored = await this.scene.leave();
        if (!restored || signal.aborted || token !== sequence) return;
        active = undefined;
        this.dataset.mode = 'gallery';
        signsPanel.hidden = false;
        overlay.hidden = true;
        canvas.setAttribute('aria-label', overviewLabel);
        window.scrollTo({ top: savedScroll, behavior: 'instant' });
        link.focus({ preventScroll: true });
        if (signs.has(currentLink())) open(currentLink(), false);
      };
      const returnToRoom = () => {
        if (!active || closeRequested) return;
        closeRequested = true;
        if (history.state?.studioExhibit === active && currentLink() === active) history.back();
        else {
          if (currentLink()) history.replaceState(null, '', '#gallery');
          close();
        }
      };

      const unavailable = () => {
        ++sequence;
        failed = true;
        active = undefined;
        clearLesson();
        this.dataset.mode = 'gallery';
        this.removeAttribute('data-live');
        signsPanel.hidden = false;
        overlay.hidden = true;
        reset.hidden = true;
        message.hidden = false;
        message.textContent = 'Open an exhibit using the links below.';
      };

      canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        unavailable();
      }, { signal });
      previous.addEventListener('click', () => this.scene?.stepGallery(-1), { signal });
      next.addEventListener('click', () => this.scene?.stepGallery(1), { signal });
      modelOpen.addEventListener('click', () => open(modelOpen.dataset.modelOpen), { signal });
      reset.addEventListener('click', () => this.scene?.reset(), { signal });
      back.addEventListener('click', returnToRoom, { signal });
      controlsButton.addEventListener('click', () => {
        const expanded = this.toggleAttribute('data-panel');
        controlsButton.setAttribute('aria-expanded',String(expanded));
        controlsButton.textContent = expanded ? 'Close panel' : 'Controls & notes';
        if (expanded) {
          lesson.querySelector('[data-pp-select]').focus();
        } else {
          lesson.querySelector('[data-pp-flat-toggle][aria-pressed="true"]')?.click();
          room.scrollIntoView({block:'nearest',behavior:'instant'});
        }
      }, { signal });
      this.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !active) return;
        event.preventDefault();
        returnToRoom();
      }, { signal });
      window.addEventListener('popstate', () => {
        const desired = currentLink();
        if (active && desired !== active) close();
        else if (!active && signs.has(desired)) open(desired, false);
      }, { signal });
      for (const [id, link] of signs) {
        link.addEventListener('click', event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !this.hasAttribute('data-live')) return;
          event.preventDefault();
          open(id);
        }, { signal });
        for (const event of ['pointerenter', 'focus']) link.addEventListener(event, () => this.scene?.highlight(id), { signal });
        for (const event of ['pointerleave', 'blur']) link.addEventListener(event, () => this.scene?.highlight(), { signal });
      }

      this.pending = window.researchExhibits.mountGallery(canvas, position, open, hover);
      this.pending.then(scene => {
        if (signal.aborted) { scene.dispose(); return; }
        this.scene = scene;
        scene.chapter('gallery');
      }).catch(error => {
        if (!signal.aborted) {
          console.error('Could not open the gallery', error);
          unavailable();
        }
      });
      signal.addEventListener('abort', clearLesson, { once: true });
    }

    disconnectedCallback() {
      this.connection?.abort();
      this.connection = undefined;
      this.scene?.dispose();
      this.scene = null;
    }
  }

  if ('customElements' in window) customElements.define('studio-gallery', StudioGallery);
})();
