(function () {
  'use strict';

  // Carry the entry script's release key through every lazy-loaded scene dependency.
  const entry = new URL(document.currentScript.src);
  const scripts = new Map();
  const projects = {
    paper: ['paper-pro-lab-diagrams.js', 'paper-pro-test-cards.js', 'paper-pro-lab-scene.js'],
    grader: ['exhibit-grader.js'],
    phone: ['exhibit-phone.js'],
    family: ['vendor/coast.js','family-sample.js','exhibit-family.js'],
    ledger: ['exhibit-ledger.js'],
    slot: ['exhibit-slot.js']
  };
  window.researchScenes = {};
  function load(name) {
    if (scripts.has(name)) return scripts.get(name);
    const loaded = new Promise((resolve, reject) => {
      const node = document.createElement('script');
      const src = new URL(name, entry);
      src.search = entry.search;
      node.src = src.href;
      node.onload = resolve;
      node.onerror = () => {
        scripts.delete(name);
        node.remove();
        reject(new Error('Could not load ' + name));
      };
      document.head.append(node);
    });
    scripts.set(name, loaded);
    return loaded;
  }

  const openings = [
    ['paper', 'stack', .72], ['grader', 'overlay', .54], ['phone', 'sessions', .94],
    ['family', 'tree', .85], ['ledger', 'report', .74], ['slot', 'trade', .65]
  ];
  async function prepare(ids) {
    await load('vendor/three.min.js');
    await Promise.all([load('research-stage.js'), load('research-finish.js'), load('vendor/studio-light.js'), load('research-tools.js'), load('research-instrument.js'), load('research-contact.js'),
      ...ids.flatMap(key => projects[key].map(load))]);
  }
  function factory(key) {
    return key === 'paper' ? window.paperProScenes : window.researchScenes[key];
  }
  window.researchExhibits = {
    async mount(key, canvas, onFrame, { walkthrough = false } = {}) {
      if (!projects[key]) throw new Error('Unknown project exhibit');
      await prepare([key]);
      if (walkthrough) await Promise.all([load('research-walkway.js'), load('research-continuity.js'),
        load('research-transfer.js')]);
      return window.createResearchExhibit(canvas, onFrame, shared => {
        const tools = window.researchTools(shared);
        const build = factory(key)(tools);
        return walkthrough ? { walkway: parent => window.createResearchWalkway(tools, parent, {
          id: key, chapters: window.researchChapters[key], build
        }) } : build;
      }, { walkthrough });
    },
    async mountGallery(canvas, onFrame, pick, hover) {
      await Promise.all([prepare(openings.map(([id]) => id)), load('gallery-room.js'), load('research-walkway.js'),
        load('research-continuity.js'), load('research-transfer.js')]);
      return window.createResearchExhibit(canvas, onFrame, shared => {
        const tools = window.researchTools(shared);
        const exhibits = openings.map(([id, chapter, amount]) => ({
          id, chapter, amount, chapters: window.researchChapters[id], build: factory(id)(tools)
        }));
        return window.buildStudioGallery(tools, exhibits);
      }, { pick, hover });
    }
  };
})();
