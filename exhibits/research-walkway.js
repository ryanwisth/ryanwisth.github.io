/* Station construction and chapter state shared by the gallery and case studies. */
(function () {
  'use strict';

  const wings = {
    paper:  { theme: [0x945945, 0xd5b4a1], spacing: 5.9, bend: [.08, -.45, -.65, -.30, .28, .65, .34, 0], angle: -.54 },
    grader: { theme: [0x716081, 0xb6a5c2], spacing: 5.6, bend: [0, .72, 1.02, .72, 0, -.72, -1.02], angle: 1.53 },
    phone:  { theme: [0x485c79, 0xa2b4cf], spacing: 5.6, bend: [-.25, .74, -.28, .87, -.1, .75, -.25, .48], angle: .62 },
    family: { theme: [0x986748, 0xd9b995], spacing: 5.8, bend: [.18, .8, 1.25, 1.16, .7, .22, -.25], angle: -.65 },
    ledger: { theme: [0x743c52, 0xc298a5], spacing: 5.7, bend: [0, 0, .64, .64, -.54, -.54, 0], angle: .58 },
    slot:   { theme: [0x596071, 0xb7aebc], spacing: 5.9, bend: [.2, -.65, -.65, .48, .48, -.30, -.30, .32], angle: .66 }
  };

  window.createResearchWalkway = function createResearchWalkway(tools, parent, { id, chapters, build, opening }) {
    const { T, group, plate, box, metal, polymer, typePlate, disk, plane, shadow, makeTexture } = tools;
    const { theme, spacing, bend, angle } = wings[id];
    const [accent, stone] = theme;
    const root = group(parent);

    const entries = new Map();
    const ordered = new Map(chapters.map((chapter, index) => [chapter.id, index]));

    let backing;
    let finish;
    let edge;
    let current;
    let orientation = 0;

    const columns = [];
    const handoffs = window.researchContinuity[id];
    const within = new Map(handoffs.filter(([, , kind]) => kind === 'nest' || kind === 'same')
      .map(([from, to, kind]) => [to, { source: ordered.get(from), kind }]));
    const transfer = window.createResearchTransfer(tools, parent);
    let bay = 0;
    const positions = chapters.map(({ id }, index) => {
      if (!within.has(id) && index) bay++;
      return [bend[bay - 1] || 0, 0, bay * (spacing + 1.04)];
    });
    root.visible = !opening;

    function materials() {
      if (backing) return;
      backing=metal(0x46484e,.52);
      finish=polymer(0x222326,.81);
      edge=metal(stone,.34);
    }

    function orientColumn(column) {
      column.node.rotation.y = column.heading - orientation;
    }
    function buildStation(index) {
      const chapter = chapters[index];
      const attached = within.get(chapter.id);
      if (attached) {
        const source = ensure(attached.source);
        if (attached.kind === 'same') {
          return { ...source, diagram: source.diagram.continueWith(chapter.id) };
        }
        const { anchor, scale } = source.diagram.details[chapter.id];
        const node = group(anchor);
        node.scale.setScalar(scale);
        const diagram = build[chapter.id](node);
        diagram.update({ amount: chapter.start, variant: 0 });
        const proxy = box(anchor, [4.8*scale,.026*scale,2.6*scale],
          new T.MeshBasicMaterial({ visible:false }), [0,.23*scale,0]);
        return { node, diagram, pickMesh: proxy, size: () => source.size() * scale, yaw: source.yaw };
      }
      const node = group(root, positions[index]);
      const mode = index % 3;
      const elevation = [.76,.94,.81][mode];
      const width = index === 0 ? 5.65 : 5.73;
      const depth = index === 0 ? 4.12 : 4.14;
      const number = String(index + 1).padStart(2,'0');
      const heading = angle + (mode - 1) * .085;
      const column = { node, heading };
      columns.push(column);
      orientColumn(column);

      // Same plinth language as the gallery: black reveal, charcoal painted
      // body, satin top, one engraved placard with the chapter number + tab.
      const P = tools.product;
      const reveal = polymer(P(0x0c0c0d), .9), paint = polymer(P(0x2f2e2d), .78), top = polymer(P(0x383735), .62);
      shadow(node, width + .7, depth + .7, [0,-.038,.07]);
      plate(node,width-.12,depth-.12,.06,.03,reveal,[0,-.03,0],.004);
      plate(node,width,depth,elevation-.03,.035,paint,[0,.03,0],.012);
      const pickMesh = plate(node,width-.004,depth-.004,.02,.034,top,[0,elevation,0],.006);
      const badge=group(node,[0,elevation*.6,depth*.5+.014]);
      const plaque = metal(P(0x9a958d), .38);
      const active = new T.MeshStandardMaterial({ color: 0x9a958d, metalness: .65, roughness: .42 });
      const art = makeTexture(1536, 160, (c, w, h) => {
        c.fillStyle = '#8f8a82'; c.fillRect(0, 0, w, h);
        c.font = '600 78px "Helvetica Neue", Helvetica, Arial, sans-serif';
        c.textBaseline = 'middle'; c.textAlign = 'center';
        const text = number + '   ' + chapter.tab;
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillText(text, w / 2, h / 2 + 3);
        c.fillStyle = '#1d1c1b'; c.fillText(text, w / 2, h / 2);
      });
      active.map = art.texture; active.bumpMap = art.texture; active.bumpScale = -.004;
      plate(badge,2.5,.012,.26,.02,plaque,[0,-.13,0],.006).rotation.x = Math.PI/2;
      plane(badge,2.44,.254,active,[0,0,.016],true).castShadow = false;
      const model = group(node,[0,elevation+.28,0]);
      model.scale.setScalar(.63);
      const diagram = build[chapter.id](model);
      diagram.update({ amount: chapter.start, variant: 0 });
      return { node: model, diagram, active, pickMesh, size: () => .63, yaw: () => heading };
    }

    function ensure(index) {
      if (index < 0 || index >= chapters.length) return;
      if (!entries.has(index)) entries.set(index, buildStation(index));
      return entries.get(index);
    }

    function select(name = chapters[0].id) {
      const next = ordered.get(name);
      if (next === undefined || next === current) return false;
      if (next || !opening) materials();
      const from = current ?? next;
      for (let index = Math.min(from,next) - 1; index <= Math.max(from,next) + 1; index++) ensure(index);
      entries.get(current)?.active?.emissive.setHex(0x000000);
      current = next;
      entries.get(current).active?.emissive.setHex(0x3a2414);
      return true;
    }

    if (opening) {
      current = 0;
      entries.set(0, opening);
    } else select(chapters[0].id);

    function port(entry, key) {
      const source = Array.isArray(key) ? key : entry.diagram.ports?.[key];
      const point = typeof source === 'function' ? source() : source;
      if (point?.isObject3D) return point.getWorldPosition(new T.Vector3());
      return entry.node.localToWorld(new T.Vector3(...(point || entry.diagram.shot.target)));
    }

    function component(entry) {
      const part = entry.diagram.part;
      const value = typeof part === 'function' ? part() : part;
      if (!value) return;
      const { object, anchor, accepts } = value.isObject3D ? { object: value } : value;
      for (let node = object; node; node = node.parent) {
        if (!node.visible) return;
      }
      return { object, accepts, point: object.localToWorld(new T.Vector3(...(anchor || [0, 0, 0]))) };
    }

    function connect(name) {
      const next = ordered.get(name);
      if (next === undefined || Math.abs(next - current) !== 1) return;
      const reverse = next < current;
      const [, , kind, sentence, fromPort, toPort, identity] = handoffs[Math.min(current, next)];
      const from = entries.get(current);
      const target = ensure(next);
      const fromKey = reverse ? toPort : fromPort;
      const targetKey = reverse ? fromPort : toPort;
      const begin = (!reverse && component(from)?.point) || port(from, fromKey);
      const end = () => (reverse && component(target)?.point) || port(target, targetKey);
      const artifact = from.diagram.carry?.[fromKey]?.() || target.diagram.carry?.[targetKey]?.();
      return {
        kind, reverse, begin, end,
        title: reverse ? 'Back to ' + chapters[next].tab.toLowerCase() + '.' : sentence,
        draw: (t, heading, height) => transfer.move(kind, identity, begin, end(), t, heading, height, artifact),
        clear: transfer.clear
      };
    }
    function surrounds(outer, inner) {
      for (let node = inner; node; node = node.parent) if (node === outer) return true;
      return false;
    }

    const styles = ['eye', 'macro', 'orbit', 'overhead'];
    return {
      get root() { return root; },
      get index() { return current; },
      get diagram() { return entries.get(current).diagram; },
      get startingValues() { return { amount: chapters[current].start, variant: 0 }; },
      select,
      connect,
      component() {
        const link = handoffs[current];
        if (!link) return;
        const part = component(entries.get(current));
        if (!part) return;
        return { ...part, id: link[1], label: link[7] };
      },
      isolateOrbit(enabled) {
        for(const {node} of columns) node.visible=!enabled || surrounds(node,entries.get(current).node);
      },
      section(aperture) {
        entries.get(0)?.diagram.section?.(1-Math.min(1, Math.max(0,(aperture-.27)/1.05)));
      },
      layout(position, yaw) {
        root.position.copy(position);
        orientation = yaw;
        root.rotation.y = yaw;
        columns.forEach(orientColumn);

      },
      setVisible(visible) {
        root.visible = visible;
        if (!visible) entries.get(0)?.diagram.section?.(0);
        if (visible) {
          materials();
          ensure(1);
        }
      },
      pick(ray) {
        const plinths = [];
        const viewed = entries.get(current);
        for (const entry of entries.values()) {
          if (entry.pickMesh === viewed.pickMesh || surrounds(entry.node, viewed.node)) continue;
          plinths.push(entry.pickMesh);
        }
        const mesh = ray.intersectObjects(plinths, false)[0]?.object;
        if (!mesh) return;
        for (const [index, entry] of entries) if (entry.pickMesh === mesh) return chapters[index].id;
      },
      highlight(name) {
        const hover = ordered.get(name);
        for (const [index, entry] of entries) {
          if (entry.active) entry.active.emissive.setHex(index === current || index === hover ? 0x3a2414 : 0x000000);
        }
      },
      point(position) {
        return entries.get(current).node.localToWorld(new T.Vector3(...position));
      },
      view() {
        const entry = entries.get(current);
        const shot = entry.diagram.shot;
        // X2: each chapter gets its own kind of shot — eye level, macro,
        // orbit or overhead — unless the diagram names one (shotStyle) or
        // authored a pitch range of its own (minPitch).
        const style = entry.diagram.shotStyle || (shot.minPitch ? 'authored' : styles[current % styles.length]);
        const framed = { ...shot };
        if (style === 'eye') Object.assign(framed, { pitch: Math.min(shot.pitch, .27), minPitch: .1 });
        if (style === 'macro') Object.assign(framed, { width: (shot.width || 6.55) * .64, scale: shot.scale * .64,
          pitch: .42, minPitch: .2 });
        if (style === 'orbit') Object.assign(framed, { yaw: shot.yaw + .78, pitch: .5, minPitch: .2 });
        if (style === 'overhead') Object.assign(framed, { pitch: 1.06, minPitch: .5 });
        return { ...framed, yaw: framed.yaw + entry.yaw(), minPitch: framed.minPitch || .46, maxPitch: 1.24, size: entry.size() };
      }
    };
  };
})();
