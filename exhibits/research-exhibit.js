(function () {
  'use strict';

  const exhibitApi = window.researchExhibits;


  window.initializeResearchExhibit = initialize;
  for (const lab of document.querySelectorAll('.pp-lab[data-exhibit]')) initialize(lab);

  function initialize(lab, embedded = {}) {
    const key = lab.dataset.exhibit;
    const chapters = window.researchChapters[key];
    if (!chapters) return;
    const anchor = '#' + lab.id;
    const find = name => {
      const selector = '[data-pp-' + name + ']';
      return lab.querySelector(selector) || embedded.stage?.querySelector(selector);
    };
    const canvas = find('canvas');
    const stage = embedded.stage || find('stage');
    const controls = find('reader');
    const notes = find('evidence');
    const mechanism = document.createElement('aside');
    mechanism.className = 'pp-lab-mechanism';
    mechanism.setAttribute('aria-label', 'Under the hood');
    const mechanismTitle = document.createElement('h4');
    mechanismTitle.textContent = 'Under the hood';
    const cause = document.createElement('p');
    const implementation = document.createElement('p');
    const source = document.createElement('a');
    const record = document.createElement('div');
    record.append(implementation, source);
    mechanism.append(mechanismTitle, cause, record);
    const details = document.createElement('details');
    details.className = 'pp-lab-notes';
    const summary = document.createElement('summary');
    summary.textContent = 'Technical notes & evidence';
    details.append(summary, find('copy'), mechanism, notes);
    controls.after(details);
    lab.classList.add('pp-visual');
    const callouts = find('callouts');
    const handle = find('grip');
    let geometry;
    let grasp;
    const clip = find('flat');
    const slider = find('range');
    const picker = find('select');
    const fullscreen = find('expand');
    const fallback = find('fallback');
    const flatToggle = find('flat-toggle');
    const stageNote = find('stage-note');
    const status = find('message');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let chapterIndex = 0;
    let amount = embedded.amount ?? chapters[0].start;
    let variant = 0;
    let flat = false;
    let scene = embedded.scene;
    let loading = false;
    let didFail = false;
    let playback = 0;
    let demonstrate = false;
    let entries = [];
    let anchorObserver;
    let selected = false;
    const chapterStates = new Map();
    const choose = (name, action, mount) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.addEventListener('click', action);
      mount.append(button);
      return button;
    };
    const zoomers = [
      ['Zoom in', 1.24], ['Zoom out', 1 / 1.24]
    ].map(([label, factor]) => choose(label, () => scene?.zoom(factor), find('reset').parentNode));
    const route = document.createElement('nav');
    route.className = 'pp-lab-route';
    route.setAttribute('aria-label', 'Move between exhibit stations');
    route.hidden = true;
    const lastStop = choose('← Previous stop', () => navigate(chapterIndex - 1), route);
    const nextStop = choose('Next stop →', () => navigate(chapterIndex + 1), route);
    lastStop.setAttribute('aria-label', 'Previous stop');
    nextStop.setAttribute('aria-label', 'Next stop');
    const connection = document.createElement('p');
    connection.className = 'pp-lab-connection';
    connection.setAttribute('role', 'status');
    connection.hidden = true;
    const marker = document.createElement('span');
    marker.className = 'pp-lab-part-marker';
    marker.dataset.ppPartBeacon = '';
    marker.setAttribute('aria-hidden', 'true');
    marker.hidden = true;
    stage.append(route, connection, marker);
    const partButton = choose('', () => {
      canvas.focus({ preventScroll: true });
      pickStation(partButton.dataset.ppPartTarget);
    }, stage);
    partButton.className = 'pp-lab-part-action';
    partButton.hidden = true;
    let travelling;
    const tabs = chapters.map(({ tab }, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = tab;
      picker.append(option);
      return choose(tab, () => navigate(index), find('chapters'));
    });

    function say(node, text) {
      if (node.textContent !== text) node.textContent = text;
    }
    function message(text) {
      say(status, text);
      status.hidden = !text;
    }
    function hidePart() {
      marker.hidden = partButton.hidden = true;
      delete partButton.dataset.ppPartTarget;
    }
    function placePart(part, width, height) {
      if (!part || canvas.hidden || flat) {
        hidePart();
        return;
      }
      const { x, y, inFrame } = part;
      say(partButton, part.label);
      partButton.dataset.ppPartTarget = part.id;
      marker.hidden = !inFrame;
      partButton.hidden = false;
      marker.style.left = x + 'px';
      marker.style.top = y + 'px';
      const buttonWidth = partButton.offsetWidth;
      const buttonHeight = partButton.offsetHeight;
      const inset = 10;
      const margin = embedded.stage ? 57 : 24;
      const rightEdge = width - buttonWidth - inset;
      const bottomEdge = height - buttonHeight - 48;
      const gap = 32;
      let left = inset;
      let top = bottomEdge;
      if (inFrame && width < 610) {
        left = Math.min(rightEdge, Math.max(inset, x - buttonWidth / 2));
        top = Math.max(margin, Math.min(bottomEdge, y < height * .52 ? y - buttonHeight - 52 : y + 44));
      } else if (inFrame) {
        const lineage = key === 'family' && ['tree','ancestry','flat'].includes(chapters[chapterIndex].id);
        if (lineage) {
          left = Math.min(rightEdge, Math.max(inset, x - buttonWidth / 2));
          top = y - buttonHeight - gap >= margin ? y - buttonHeight - gap : y + gap;
        } else if (x + gap <= rightEdge || x - buttonWidth - gap >= inset) {
          left = x + gap <= rightEdge ? x + gap : x - buttonWidth - gap;
          top = Math.min(bottomEdge, Math.max(margin, y - buttonHeight / 2));
        } else {
          left = Math.min(rightEdge, Math.max(inset, x - buttonWidth / 2));
          top = y + gap <= bottomEdge ? Math.max(margin, y + gap) : y - gap - buttonHeight;
        }
      }
      partButton.style.left = left + 'px';
      partButton.style.top = top + 'px';
    }
    function labels(data, width, height, grip, part) {
      geometry = grip;
      if (grip) {
        let { x, y } = grip.at;
        if (part?.inFrame && Math.hypot(x - part.x, y - part.y) < 42) {
          const direction = y + 48 < height - 50 ? 1 : -1;
          y = part.y + direction * 47;
        }
        handle.style.left = Math.min(width - 17, Math.max(17, x)) + 'px';
        handle.style.top = Math.min(height - 17, Math.max(17, y)) + 'px';
      }
      handle.hidden = canvas.hidden || flat || !grip;
      callouts.hidden = canvas.hidden || flat;
      placePart(part, width, height);
      if (demonstrate && grip && !flat) {
        demonstrate = false;
        play(true);
      }
      // At most two printed labels per shot (one on a phone).
      data = data.slice(0, width < 620 ? 1 : 2);
      while (callouts.children.length > data.length) callouts.lastChild.remove();
      const occupied = [];
      if (!partButton.hidden) occupied.push([parseFloat(partButton.style.left), parseFloat(partButton.style.top), partButton.offsetWidth, partButton.offsetHeight]);
      for (const [index, { x, y, text, tone }] of data.entries()) {
        const node = callouts.children[index] || callouts.appendChild(document.createElement('span'));
        say(node, text);
        node.dataset.tone = tone || 'dark';
        node.hidden = false;
        const halfWidth = node.offsetWidth / 2 + 8;
        // Printed labels start at their dot; near the right edge the text
        // runs leftward instead so it never leaves the frame.
        node.dataset.side = x + node.offsetWidth + 8 > width ? 'left' : '';
        const edge = Math.min(width - 8, Math.max(8, x));
        const margin = embedded.stage ? 72 : height < 315 ? 15 : 17;
        const nearGrip = grip && Math.abs(grip.at.x - edge) < halfWidth + 13 &&
          Math.abs(grip.at.y - y) < node.offsetHeight / 2 + 15;
        const nearPart = part?.inFrame && Math.abs(part.x - edge) < halfWidth + 23 && Math.abs(part.y - y) < 27;
        const labelY = nearGrip || nearPart ? y + (y - 32 < margin ? 32 : -32) : y;
        node.style.left = edge + 'px';
        const boxHeight = node.offsetHeight;
        const bound = value => Math.min(height - 21, Math.max(margin, value));
        const room = [labelY, labelY - 29, labelY + 29, labelY - 58, labelY + 58].map(bound);
        const left = edge - node.offsetWidth / 2;
        const top = room.find(y => occupied.every(([a,b,w,h]) =>
          left + node.offsetWidth + 5 < a || left > a + w + 5 || y + boxHeight / 2 + 4 < b || y - boxHeight / 2 > b + h + 4));
        node.hidden = top === undefined;
        if (top !== undefined) {
          node.style.top = top + 'px';
          occupied.push([left, top - boxHeight / 2, node.offsetWidth, boxHeight]);
        }
      }
    }
    function setView() {
      const active = chapters[chapterIndex];
      const comparison = key === 'paper' && active.id === 'compare';
      if (clip) clip.hidden = !comparison || (!flat && !didFail);
      const showFlat = clip && !clip.hidden;
      if (!scene || showFlat || !geometry) hidePart();
      if (didFail) details.open = true;
      lab.classList.toggle('pp-interactive', Boolean(scene) && !showFlat);
      if (!embedded.scene) canvas.hidden = !scene || showFlat;
      handle.hidden = callouts.hidden = !scene || showFlat || !geometry;
      if (fallback) fallback.hidden = !canvas.hidden || showFlat;
      if (flatToggle) {
        flatToggle.hidden = !clip || !comparison || !scene;
        flatToggle.textContent = flat ? 'Return to 3D' : 'View flat comparison';
        flatToggle.setAttribute('aria-pressed', String(flat));
      }
      find('reset').hidden = !scene || flat;
      zoomers.forEach(button => { button.hidden = !scene || flat; });
      route.hidden = !scene || Boolean(showFlat);
      stage.classList.toggle('pp-mounted', Boolean(scene) && !showFlat);
      // The drag instruction is shown once per visit and leaves after the
      // first drag; chapter-specific notes that are not instructions stay.
      const instruction = /^Drag /.test(active.note || '');
      let seen = false;
      try { seen = sessionStorage.getItem('studio-drag-seen') === '1'; } catch (error) {}
      stageNote.hidden = (!scene && !showFlat) || (instruction && seen) || !active.note;
      say(stageNote, active.note);
    }
    async function start() {
      if (loading || scene || didFail) return;
      loading = true;
      message('Loading the 3D exhibit…');
      try {
        scene = await exhibitApi.mount(key, canvas, labels, { walkthrough: true });
        scene.onChapterPick(pickStation, instrumentState);
        canvas.addEventListener('webglcontextlost', (event) => {
          event.preventDefault();
          scene = undefined;
          didFail = true;
          message('The 3D view was interrupted. Reload the page to reopen it.');
          setView();
        });
        message('');
        showChapter(chapterIndex, true);
      } catch {
        didFail = true;
        message(key === 'paper'
          ? 'This browser could not open the 3D view. The chapter explanations and flat color comparison are available below.'
          : 'This browser could not open the 3D view. You can still read every chapter’s technical explanation.');
        setView();
      }
    }
    // Small synchronized plots reveal ratios and missing pieces that can be hard
    // to judge in perspective. Counts follow the same thresholds as the meshes.
    const plot = document.createElement('div');
    plot.className = 'pp-lab-plot';
    plot.setAttribute('aria-hidden', 'true');
    find('outcome').before(plot);
    function readout(id, v, k) {
      switch (id) {
        case 'pixel': {
          const absorbed = ['R','G','B','GB','RB','RG','RGB',''][k];
          const colors = ['#ff887f','#86daae','#8faeff'];
          return ['Red','Green','Blue'].map((name,i) => {
            const blocked = absorbed.includes(name[0]);
            const returned = blocked ? 1 - v*v*(3-2*v) : 1;
            return [name, returned, returned < .01 ? 'Absorbed' : returned < .99 ? 'Fading' : 'Reflected', colors[i]];
          });
        }
        case 'decode': return [['Verified',Math.floor(v*314)/314,Math.floor(v*314)+' / 314']];
        case 'timing': {
          const frame = Math.round(v*86);
          return [11,86].map((last,i) => {
            const elapsed = Math.min(last,frame);
            return [i ? 'Color' : 'A2',elapsed/86,(elapsed/85).toFixed(2)+' s'];
          });
        }
        case 'batch': {
          const count = [1,6,24,24][k];
          const checked = k === 3 ? 0 : Math.floor(count*v);
          return [['Selected',count/24,count],['Reviewed',checked/24,checked]];
        }
        case 'checks':
          if (k === 2) break;
          const total = Math.floor((k ? 17 : 14)*v);
          return [['Target',14/17,14],['Counted', total/17,total,total>14?'#ff897b':null]];
        case 'stream': {
          const lines = Math.floor(v*6);
          return [['Mac',lines/6,lines+' / 6'],['iPhone',k?0:lines/6,k?'Offline':lines+' / 6']];
        }
        case 'views': return [['East',v<.5?.75:.5,v<.5?3:2],['West',v<.5?.25:.5,v<.5?1:2]];
        case 'rates': {
          const late = Math.round(27-20*v);
          return [['Early',1,'27%'],['Late',late/27,late+'%']];
        }
        case 'priority': return ['A','B'].map((claim,i) =>
          ['Claim '+claim, (k===i?1:.5)*v, k===i?'3 × 2':'3 × 1']);
        case 'numbers': return [['Proposed',(5+k)/6,5+k],['Counted',5/6,'3 + 2 = 5']];
        case 'send': {
          const interrupted = v>=.46 && (k || v<.66);
          const transferred = v<.46 ? v/.92 : interrupted ? .5 : .5+.5*(v-.66)/.34;
          const saved = v<.16 ? 0 : Math.floor(8*transferred+.00001);
          return [['Stored',saved/8,saved+' / 8',interrupted?'#ff897b':null]];
        }
        case 'results': return [['Passed',Math.round(28*v)/28,Math.round(28*v)+' / 28']];
      }
      return [];
    }
    function drawPlot(id) {
      const rows = readout(id, amount, variant);
      plot.hidden = !rows.length;
      while (plot.childElementCount > rows.length) plot.lastChild.remove();
      rows.forEach(([name, fraction, value, color], index) => {
        let row = plot.children[index];
        if (!row) {
          row = document.createElement('div');
          row.append(document.createElement('span'), document.createElement('i'), document.createElement('span'));
          plot.append(row);
        }
        say(row.firstChild, name);
        say(row.lastChild, String(value));
        row.style.setProperty('--fill', fraction);
        row.style.setProperty('--hue', color || (index ? '#99b8f9' : '#ffc88e'));
      });
    }
    function instrumentState() {
      const chapter = chapters[chapterIndex];
      return { key, index:chapterIndex, total:chapters.length, id:chapter.id, title:chapter.title,
        modes:chapter.modes || [], amount, variant, playing:Boolean(playback),
        range:find('range-label').textContent, outcome:chapter.outcome(amount,variant),
        rows:readout(chapter.id,amount,variant) };
    }
    function update() {
      const active = chapters[chapterIndex];
      slider.value = String(Math.round(amount * 100));
      drawPlot(active.id);
      say(find('outcome'), active.outcome(amount, variant));
      clip?.style.setProperty('--split', slider.value + '%');
      if (!canvas.hidden) scene?.state(amount, variant);
      entries.forEach((button, i) => button.setAttribute('aria-pressed', String(i === variant)));
    }
    function stop() {
      demonstrate = false;
      if (playback) cancelAnimationFrame(playback);
      if (playback) scene?.refreshInstrument();
      playback = 0;
      say(find('play'), 'Run demo');
    }
    function configureMode() {
      const chapter = chapters[chapterIndex];
      const label = typeof chapter.range === 'function' ? chapter.range(variant) : chapter.range;
      say(find('range-label'), label);
      handle.setAttribute('aria-label', label + ' on the 3D model');
      handle.title = label;
    }
    function showChapter(index, preserve = false) {
      if (index < 0 || index >= chapters.length) return;
      if (!preserve && selected) chapterStates.set(chapterIndex, { amount, variant });
      stop();
      geometry = undefined;
      chapterIndex = index;
      selected = true;
      const chapter = chapters[index];
      lab.dataset.lesson = chapter.id;
      if (!preserve) {
        ({ amount, variant } = chapterStates.get(index) || { amount: chapter.start, variant: 0 });
        flat = false;
      }
      picker.value = String(index);
      tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
      say(find('title'), chapter.title);
      embedded.chapter?.(chapter.title, index, chapters.length);
      say(find('copy'), chapter.copy);
      say(notes, chapter.evidence);
      const technical = window.researchTechnical?.[key]?.[chapter.id];
      mechanism.hidden = !technical;
      if (technical) {
        say(cause, technical.cause);
        say(implementation, technical.implementation);
        source.textContent = technical.source[0] + ' ↗';
        source.href = technical.source[1];
      }
      lastStop.disabled = find('prev').disabled = index === 0;
      nextStop.disabled = find('next').disabled = index === chapters.length - 1;
      find('modes').replaceChildren();
      find('modes').hidden = !chapter.modes?.length;
      entries = (chapter.modes || []).map((name, n) => choose(name, () => {
        stop();
        variant = n;
        amount = chapter.modeStart ?? chapter.start;
        demonstrate = Boolean(scene) && chapter.id !== 'batch' && !flat;
        if (demonstrate && (reduced.matches || document.documentElement.dataset.motion === 'paused')) amount = 1;
        configureMode();
        update();
      }, find('modes')));
      if (chapter.id === 'pixel') {
        const colors = ['#39adc0','#c05b9f','#f1c543','#ea6556','#72b574','#767de0','#201c27','#fff9ec'];
        entries.forEach((button, i) => {
          button.style.setProperty('--sample', colors[i]);
          button.title = chapter.modes[i];
        });
      }
      demonstrate = Boolean(scene) && !chapterStates.has(index) && !flat &&
        chapter.id !== 'batch' && chapter.id !== 'compare' && (!preserve || !embedded.scene);
      if (demonstrate && index && !reduced.matches && document.documentElement.dataset.motion !== 'paused') amount = 0;
      configureMode();
      travelling = scene?.chapter(chapter.id);
      connection.hidden = !travelling;
      if (travelling) {
        const move = travelling;
        say(connection, move.title);
        move.settled.then(() => {
          if (travelling === move) {
            connection.hidden = true;
            say(connection, '');
          }
        });
      }
      setView();
      update();
    }
    function navigate(index) {
      if (index === chapterIndex || index < 0 || index >= chapters.length) return;
      if (scene) {
        const bounds = stage.getBoundingClientRect();
        const visible = Math.min(bounds.bottom, innerHeight) - Math.max(0, bounds.top);
        if (visible < Math.min(bounds.height * .71, innerHeight * .71)) {
          stage.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
      }
      showChapter(index);
    }
    function pickStation(id) {
      if (typeof id === 'object' && id !== null) {
        if (id.action === 'scrub') {
          stop();
          amount = id.value;
          update();
        } else if (id.action === 'play') {
          play(false);
          update();
        } else if (id.action === 'next' || id.action === 'previous') {
          navigate(chapterIndex + (id.action === 'next' ? 1 : -1));
        } else if (id.action === 'zoom') scene.zoom(id.factor);
        else if (id.action === 'reset') scene.reset();
        else if (id.toggle) entries[variant===id.toggle ? 0 : id.toggle]?.click();
        else entries[id.mode ?? ((variant + id.cycle + entries.length) % entries.length)]?.click();
        return;
      }
      navigate(chapters.findIndex(chapter => chapter.id === id));
    }
    const dismissNote = () => {
      try { sessionStorage.setItem('studio-drag-seen', '1'); } catch (error) {}
      if (/^Drag /.test(stageNote.textContent)) stageNote.hidden = true;
    };
    canvas.addEventListener('pointerdown', () => setTimeout(dismissNote, 600), { once: true });
    handle.addEventListener('pointerdown', dismissNote, { once: true });
    handle.addEventListener('pointerdown', event => {
      if (!geometry || grasp || event.button !== 0) return;
      const { from, to } = geometry;
      grasp = { id: event.pointerId, x: event.clientX, y: event.clientY, amount,
        dx: to.x - from.x, dy: to.y - from.y };
      handle.setPointerCapture(event.pointerId);
      stop();
    });
    handle.addEventListener('pointermove', event => {
      if (!grasp || event.pointerId !== grasp.id) return;
      const { x, y, amount: initial, dx, dy } = grasp;
      const distance = dx * dx + dy * dy;
      if (distance < 4) return;
      amount = Math.max(0, Math.min(1, initial + ((event.clientX - x) * dx + (event.clientY - y) * dy) / distance));
      update();
    });
    for (const name of ['lostpointercapture', 'pointercancel', 'pointerup']) {
      handle.addEventListener(name, event => { if (grasp?.id === event.pointerId) grasp = undefined; });
    }
    handle.addEventListener('keydown', event => {
      const step = { ArrowDown: -.05, ArrowLeft: -.05, ArrowUp: .05, ArrowRight: .05 }[event.key];
      if (step === undefined) return;
      event.preventDefault();
      stop();
      amount = Math.max(0, Math.min(1, amount + step));
      update();
    });
    handle.addEventListener('click', event => {
      // Keyboard activation moves the part to its other endpoint.
      if (event.detail !== 0) return;
      stop();
      amount = amount >= .5 ? 0 : 1;
      update();
    });
    slider.addEventListener('input', () => {
      const value = Number(slider.value) / 100;
      stop();
      amount = value;
      update();
    });
    function play(intro) {
      demonstrate = false;
      if (playback) { stop(); return; }
      if (reduced.matches || document.documentElement.dataset.motion === 'paused') {
        if (!intro) {
          amount = amount >= .98 ? 0 : 1;
          update();
        }
        return;
      }
      const from = intro && chapterIndex === 0 ? amount : 0;
      amount = from;
      update();
      const started = performance.now();
      const length = chapters[chapterIndex].id === 'timing' ? 4100 : Math.max(1200, 2950 * (1 - from));
      say(find('play'), 'Pause demo');
      function tick(now) {
        if (reduced.matches || document.documentElement.dataset.motion === 'paused') return stop();
        const progress = Math.max(0, Math.min(1, (now - started) / length));
        amount = from + (1 - from) * progress;
        update();
        if (amount < 1) playback = requestAnimationFrame(tick);
        else stop();
      }
      playback = requestAnimationFrame(tick);
    }
    find('play').addEventListener('click', () => play(false));
    find('next').addEventListener('click', () => navigate(chapterIndex + 1));
    find('prev').addEventListener('click', () => navigate(chapterIndex - 1));
    find('reset').addEventListener('click', () => scene?.reset());
    picker.addEventListener('change', () => navigate(Number(picker.value)));
    flatToggle?.addEventListener('click', () => {
      flat = !flat;
      setView();
      update();
    });

    let splitPointer = null;
    function moveSplit(event) {
      const bounds = clip.getBoundingClientRect();
      amount = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
      stop();
      update();
    }
    clip?.addEventListener('pointerdown', (event) => {
      if (splitPointer !== null || event.button !== 0) return;
      splitPointer = event.pointerId;
      clip.setPointerCapture(event.pointerId);
      moveSplit(event);
    });
    clip?.addEventListener('pointermove', (event) => {
      if (event.pointerId === splitPointer) moveSplit(event);
    });
    for (const event of ['lostpointercapture', 'pointercancel', 'pointerup']) {
      clip?.addEventListener(event, e => { if (e.pointerId === splitPointer) splitPointer = null; });
    }
    if (fullscreen && document.fullscreenEnabled && lab.requestFullscreen) {
      fullscreen.hidden = false;
      fullscreen.addEventListener('click', () => {
        const state = document.fullscreenElement === lab ? document.exitFullscreen() : lab.requestFullscreen();
        state?.catch(() => message('Full screen is unavailable in this browser.'));
      });
      document.addEventListener('fullscreenchange', () => {
        say(fullscreen, document.fullscreenElement === lab ? 'Exit full screen' : 'Full screen');
      });
    }

    // Follow the deep link after Studio has moved the exhibit into its wide row.
    // Outside of #screen, initialize just before the exhibit scrolls into view.
    function openAnchor() {
      if (location.hash !== anchor) return;
      start();
      const align = () => requestAnimationFrame(() => lab.scrollIntoView({ block: 'start', behavior: 'instant' }));
      align();
      if (document.documentElement.dataset.look === 'history' && !document.documentElement.classList.contains('vh-ready')) {
        anchorObserver?.disconnect();
        anchorObserver = new MutationObserver(() => {
          if (document.documentElement.classList.contains('vh-ready')) {
            anchorObserver.disconnect();
            if (location.hash === anchor) align();
          }
        });
        anchorObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      }
    }
    controls.hidden = find('foot').hidden = find('nav').hidden = false;
    if (embedded.scene) {
      scene.onChapterPick(pickStation, instrumentState);
      showChapter(0, true);
      return {
        labels,
        dispose() {
          stop();
          scene.onChapterPick();
          stage.classList.remove('pp-mounted');
          for (const node of [route, connection, marker, partButton]) node.remove();
        },
        preview: () => play(true)
      };
    }
    showChapter(0);
    addEventListener('hashchange', openAnchor);
    openAnchor();
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        start();
      }
    }, { rootMargin: '260px' });
    observer.observe(lab);
  }
})();
