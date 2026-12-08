/* Paper Pro lessons. Each chapter is a physical object whose motion is the
   lesson: a microscope view of one pigment cell, a charged test cell, a card
   file, a bench oscilloscope, a checkpoint machine and a frame timeline.
   The drag segment of every chapter carries a knurled knob on a rail and a
   lit readout that repeats only what the chapter already shows. */
window.paperProKit = function paperProKit(tools) {
  'use strict';
  const { T, group, box, disk, rod, mesh, metal, polymer, makeTexture, display, product: real, clamp } = tools;
  const yAxis = new T.Vector3(0, 1, 0);
  const steel = metal(real(0xc9cbcf), .22);
  const anodised = metal(real(0x34363a), .4);
  const lit = hex => new T.MeshBasicMaterial({ color: new T.Color(hex), toneMapped: false });
  const band = lit(0xffb56b);
  const chapter = id => (window.researchChapters?.paper || []).find(c => c.id === id) || {};

  let knurled;
  // Diamond knurl: two crossing helices pressed into a cylinder.
  function knurlGeometry() {
    if (knurled) return knurled;
    const g = new T.CylinderGeometry(1, 1, 1, 180, 18, false);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (Math.hypot(x, z) < .999) continue;
      const a = Math.atan2(z, x);
      const k = .92 + .08 * Math.max(Math.abs(Math.sin(a * 30 + y * 26)), Math.abs(Math.sin(a * 30 - y * 26)));
      p.setXYZ(i, x * k, y, z * k);
    }
    g.computeVertexNormals();
    return knurled = g;
  }
  function knob(parent, radius = .07, length = radius * 2.6) {
    const k = new T.Group();
    parent.add(k);
    const sleeve = mesh(k, knurlGeometry(), anodised);
    sleeve.scale.set(radius, length, radius);
    for (const s of [-1, 1]) {
      mesh(k, new T.CylinderGeometry(radius * .84, radius * .97, length * .14, 48), steel, 0, s * length * .57, 0)
        .rotation.x = s < 0 ? Math.PI : 0;
    }
    const ring = mesh(k, new T.TorusGeometry(radius * .99, radius * .075, 10, 72), band);
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = false;
    return k;
  }
  // A rail between the two ends of the drag segment with a knob riding it.
  function control(parent, from, to, { radius = .07, length = radius * 2.6, rail = true, posts = null } = {}) {
    const a = new T.Vector3(...from), b = new T.Vector3(...to);
    const dir = b.clone().sub(a).normalize();
    const q = new T.Quaternion().setFromUnitVectors(yAxis, dir);
    if (rail) {
      const pad = dir.clone().multiplyScalar(length * .8);
      const s = a.clone().sub(pad), e = b.clone().add(pad);
      rod(parent, s.toArray(), e.toArray(), radius * .3, steel);
      for (const end of [s, e]) {
        const stop = mesh(parent, new T.CylinderGeometry(radius * .62, radius * .62, radius * .5, 40), anodised);
        stop.position.copy(end);
        stop.quaternion.copy(q);
        if (posts !== null && end.y > posts + .01) {
          rod(parent, end.toArray(), [end.x, posts, end.z], radius * .26, anodised);
          disk(parent, radius * .75, .025, anodised, [end.x, posts + .012, end.z], 40);
        }
      }
    }
    const k = knob(parent, radius, length);
    const spin = new T.Quaternion();
    return {
      knob: k,
      set(amount) {
        k.position.lerpVectors(a, b, clamp(amount));
        k.quaternion.copy(q).multiply(spin.setFromAxisAngle(yAxis, amount * 7));
      }
    };
  }
  // Backlit segment-style readout in an anodised bezel.
  function readout(parent, p, w, h, { tilt = 0, yaw = 0, color = '#ffc27a' } = {}) {
    const holder = group(parent, p);
    holder.rotation.set(-tilt, yaw, 0, 'YXZ');
    box(holder, [w + .07, h + .07, .05], anodised, [0, 0, -.028]);
    const px = 768, py = Math.max(96, Math.round(768 * h / w));
    const art = makeTexture(px, py);
    const material = display(art.texture, 'lcd');
    material.emissive = new T.Color(0xffffff);
    material.emissiveMap = art.texture;
    material.emissiveIntensity = .9;
    mesh(holder, new T.PlaneGeometry(w, h), material, 0, 0, .0008);
    let key = '';
    function set(lines, { bar = null, swatch = null } = {}) {
      const next = JSON.stringify([lines, bar === null ? null : Math.round(bar * 240), swatch]);
      if (next === key) return;
      key = next;
      const c = art.context;
      c.fillStyle = '#0a0d0c';
      c.fillRect(0, 0, px, py);
      const glass = c.createLinearGradient(0, 0, 0, py);
      glass.addColorStop(0, 'rgba(255,190,120,.07)');
      glass.addColorStop(1, 'rgba(255,190,120,0)');
      c.fillStyle = glass;
      c.fillRect(0, 0, px, py);
      let x = px * .05;
      if (swatch) {
        c.fillStyle = swatch;
        c.fillRect(x, py * .16, py * .68, py * .68);
        c.strokeStyle = 'rgba(255,220,180,.5)';
        c.lineWidth = 3;
        c.strokeRect(x, py * .16, py * .68, py * .68);
        x += py * .68 + px * .04;
      }
      const room = px * .95 - x;
      const bottom = bar === null ? py * .9 : py * .74;
      const n = lines.length;
      lines.forEach((text, i) => {
        const big = i === n - 1;
        const size = big ? (bottom - py * .1) * (n > 1 ? .5 : .62) : (bottom - py * .1) * .26;
        c.font = (big ? '600 ' : '500 ') + Math.round(size) + 'px ui-monospace, Menlo, monospace';
        c.textBaseline = 'middle';
        c.shadowColor = color;
        c.shadowBlur = big ? size * .45 : 0;
        c.fillStyle = big ? color : 'rgba(255,214,170,.66)';
        const y = n > 1 ? (big ? bottom - size * .62 : py * .1 + size * .7) : (py * .1 + bottom) / 2;
        c.fillText(String(text), x, y, room);
      });
      c.shadowBlur = 0;
      if (bar !== null) {
        const y = py * .82, hh = py * .08;
        c.fillStyle = 'rgba(255,190,120,.16)';
        c.fillRect(x, y, room, hh);
        c.fillStyle = color;
        c.shadowColor = color;
        c.shadowBlur = 10;
        c.fillRect(x, y, room * clamp(bar), hh);
        c.shadowBlur = 0;
      }
      art.texture.needsUpdate = true;
    }
    return { holder, set };
  }

  let soft;
  function bokehTexture() {
    if (soft) return soft;
    soft = makeTexture(96, 96, (c, w) => {
      const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,.55)');
      g.addColorStop(.72, 'rgba(255,255,255,.7)');
      g.addColorStop(.86, 'rgba(255,255,255,.82)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
    }).texture;
    soft.colorSpace = T.NoColorSpace;
    return soft;
  }
  // Pigment grains with ±40 % size jitter. Grains outside the focal slab are
  // drawn as soft out-of-focus discs, like a shallow microscope objective.
  function pigments(parent, colors, count, size, { seed = 913, blur = true, slab = .3 } = {}) {
    let s = seed;
    const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    const shape = new T.SphereGeometry(size, 18, 12);
    const pos = shape.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / size, y = pos.getY(i) / size, z = pos.getZ(i) / size;
      const v = 1 + .1 * Math.sin(x * 3.1 + z * 1.7) * Math.cos(y * 2.3) + .05 * Math.sin(z * 5.2 + y * 1.3);
      pos.setXYZ(i, x * v * size, y * v * size * .9, z * v * size);
    }
    shape.computeVertexNormals();
    const o = new T.Object3D();
    const blurred = [];
    const sets = colors.map((hex, band) => {
      const material = new T.MeshStandardMaterial({ color: new T.Color(hex), roughness: .74, metalness: 0 });
      const cloud = new T.InstancedMesh(shape, material, count);
      cloud.frustumCulled = false;
      const seeds = [];
      for (let i = 0; i < count; i++) {
        const g = { x: rand() - .5, z: rand() - .5, dx: rand() * 2 - 1, dy: rand() * 2 - 1, delay: rand() };
        o.rotation.set(rand() * 6, rand() * 6, rand() * 6);
        const out = blur && Math.abs(g.z) > slab;
        o.scale.setScalar(out ? 0 : .6 + rand() * .8);
        o.updateMatrix();
        cloud.setMatrixAt(i, o.matrix);
        cloud.setColorAt(i, new T.Color().setScalar(.84 + rand() * .24));
        if (out) { g.k = blurred.length; blurred.push(hex); }
        seeds.push(g);
      }
      parent.add(cloud);
      return { cloud, seeds, band };
    });
    let points = null;
    if (blurred.length) {
      const geometry = new T.BufferGeometry();
      const tint = new Float32Array(blurred.length * 3);
      blurred.forEach((hex, k) => { const c = new T.Color(hex); tint.set([c.r, c.g, c.b], k * 3); });
      geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(blurred.length * 3), 3));
      geometry.setAttribute('color', new T.BufferAttribute(tint, 3));
      points = new T.Points(geometry, new T.PointsMaterial({ size: size * 6, map: bokehTexture(), transparent: true,
        opacity: .42, depthWrite: false, vertexColors: true, sizeAttenuation: true }));
      points.frustumCulled = false;
      // Keep each disc under ~60 px on screen so a close camera (the nested
      // drive lesson) does not fill the frame with overlapping sprites.
      const centre = new T.Vector3(), buffer = new T.Vector2();
      points.onBeforeRender = (renderer, scene, camera) => {
        if (!camera.isPerspectiveCamera) { points.material.size = 10; return; }
        const d = camera.position.distanceTo(points.getWorldPosition(centre));
        const half = renderer.getDrawingBufferSize(buffer).y / 2;
        points.material.size = Math.min((points.userData.size || 0) * camera.zoom, 60 * d / Math.max(1, half));
      };
      parent.add(points);
    }
    const world = new T.Vector3();
    return function place(position) {
      const buffer = points?.geometry.attributes.position.array;
      for (const { cloud, seeds, band } of sets) {
        const m = cloud.instanceMatrix.array;
        seeds.forEach((g, i) => {
          const p = position(band, g);
          m[16 * i + 12] = p[0]; m[16 * i + 13] = p[1]; m[16 * i + 14] = p[2];
          if (g.k !== undefined) buffer.set(p, g.k * 3);
        });
        cloud.instanceMatrix.needsUpdate = true;
      }
      if (points) {
        points.geometry.attributes.position.needsUpdate = true;
        points.getWorldScale(world);
        points.userData.size = points.material.size = size * 6 * world.x;
      }
    };
  }
  // Soft volumetric light: bright along the axis, fading at the rim and ends.
  function beamMaterial(color) {
    return new T.ShaderMaterial({
      uniforms: { tint: { value: new T.Color(color) }, opacity: { value: 1 } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying float vU;
        void main(){ vU=uv.y; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 tint; uniform float opacity; varying vec3 vN; varying vec3 vV; varying float vU;
        void main(){ float f=abs(dot(normalize(vN),normalize(vV)));
          float a=opacity*(.08+.62*pow(f,2.4))*smoothstep(0.,.16,vU)*smoothstep(1.,.9,vU);
          gl_FragColor=vec4(tint*a*1.5,a); }`,
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
    });
  }
  function beam(parent, a, b, r0, r1, material) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b);
    const axis = B.clone().sub(A);
    const m = mesh(parent, new T.CylinderGeometry(r1, r0, axis.length(), 40, 1, true), material);
    m.position.copy(A).add(B).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(yAxis, axis.normalize());
    m.castShadow = m.receiveShadow = false;
    return m;
  }
  // Engraved type on a machined plate (flat on the bench unless upright).
  function engrave(parent, p, w, h, text, { upright = false } = {}) {
    const art = makeTexture(1024, Math.round(1024 * h / w), (c, cw, ch) => {
      c.fillStyle = '#34373b';
      c.fillRect(0, 0, cw, ch);
      for (let i = 0; i < ch; i += 2) {
        c.fillStyle = 'rgba(255,255,255,' + (.012 + .02 * ((i * 7919) % 13) / 13) + ')';
        c.fillRect(0, i, cw, 1);
      }
      c.font = '600 ' + Math.round(ch * .46) + 'px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(0,0,0,.55)';
      c.fillText(text, cw / 2 + 2, ch / 2 + 3, cw - 40);
      c.fillStyle = '#cfccc4';
      c.fillText(text, cw / 2, ch / 2, cw - 40);
    });
    const material = new T.MeshStandardMaterial({ map: art.texture, metalness: .55, roughness: .42 });
    const plateMesh = mesh(parent, new T.PlaneGeometry(w, h), material, ...p);
    if (!upright) plateMesh.rotation.x = -Math.PI / 2;
    return plateMesh;
  }
  // A sheet of paper with thickness and a printed face.
  function printed(parent, p, w, d, draw, { thick = .012, px = 512 } = {}) {
    const sheet = group(parent, p);
    const paper = polymer(real(0xe8e3d6), .92);
    box(sheet, [w, thick, d], paper, [0, 0, 0]);
    const art = makeTexture(px, Math.round(px * d / w), (c, cw, ch) => {
      c.fillStyle = '#ebe6d9';
      c.fillRect(0, 0, cw, ch);
      draw(c, cw, ch);
    });
    const face = mesh(sheet, new T.PlaneGeometry(w * .995, d * .995),
      new T.MeshStandardMaterial({ map: art.texture, roughness: .9, metalness: 0 }), 0, thick / 2 + .0015, 0);
    face.rotation.x = -Math.PI / 2;
    return sheet;
  }
  return { knob, control, readout, pigments, beamMaterial, beam, engrave, printed, lit, chapter, steel, anodised };
};

window.paperProDiagrams = function paperProDiagrams(tools) {
  'use strict';

  const { T, box, disk, bead, glass, group, mesh, metal, plate, plane, ring, rod, shadow, tube,
    polymer, traceTexture, decal, chip, makeTexture, display, clamp, smooth, mix, product: real } = tools;
  const kit = window.paperProKit(tools);
  const annotation = (point, text, tone = 'dark') => ({ point, text, tone });
  const hexOf = color => '#' + color.getHexString();

  // One pigment cell under the microscope: a microcup with clear walls, the
  // transparent top electrode and the pixel electrode underneath. Grains in
  // the focal slab are sharp; grains in front of and behind it blur.
  function pixel(parent) {
    const W = 4.6, D = 3.2, H = 1.55;
    const modes = kit.chapter('pixel').modes || [];
    const back = group(parent, [0, -.33, 0]);
    tools.chassis(back, W + .95, D + .4, .22, .15, metal(real(0x2a2b2e), .46), [0, -.18, 0]);
    plate(back, W + .55, D + .3, .095, .08, polymer(real(0x1b2624), .5), [0, .065, 0]);
    plane(back, W + .45, D + .2, decal(traceTexture(1000, 700, 260, 13)), [0, .187, 0]);
    const cell = group(parent, [0, .08, 0]);
    // Pixel electrode pad: the floor of the cell.
    plate(cell, W + .1, D + .1, .19, .05, metal(real(0xb3a58d), .3), [0, -.2, 0], .012);
    const wall = glass(real(0xdfe7e4), .34);
    for (const s of [-1, 1]) box(cell, [.06, H, D + .12], wall, [s * (W / 2 + .03), H / 2, 0]);
    box(cell, [W + .12, H, .06], wall, [0, H / 2, -(D / 2 + .03)]);
    plate(cell, W + .2, D + .2, .06, .05, glass(real(0xd2e3ea), .18), [0, H + .005, 0], .012);
    const cut = metal(real(0xe4e7ea), .2);
    for (const s of [-1, 1]) rod(cell, [s * (W / 2 + .03), 0, D / 2 + .06], [s * (W / 2 + .03), H, D / 2 + .06], .012, cut);
    rod(cell, [-(W / 2 + .1), H + .04, D / 2 + .1], [W / 2 + .1, H + .04, D / 2 + .1], .01, cut);
    rod(cell, [-(W / 2 + .1), H + .04, -(D / 2 + .1)], [W / 2 + .1, H + .04, -(D / 2 + .1)], .01, cut);
    // Pass 3: fewer, larger grains (a microscope field, not a ball pit) and a
    // viewing surface that takes on the colour of the light that comes back.
    const place = kit.pigments(cell, [0xe9e4d6, 0x4f8f9c, 0x9a4f6a, 0xc8a24f], 46, .088, { seed: 913, slab: .22 });
    const viewMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: 0, transparent: true,
      opacity: .12, emissive: new T.Color(0xffffff), emissiveIntensity: .0, depthWrite: false, side: T.DoubleSide });
    const view = plane(cell, W + .02, D + .02, viewMat, [0, H - .03, 0]);
    view.castShadow = false;
    // The returned colour also washes the cell floor, seen through the side walls.
    const glowMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false,
      blending: T.AdditiveBlending, toneMapped: false });
    const glowArt = makeTexture(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h); });
    glowMat.map = glowArt.texture;
    plane(cell, W, D, glowMat, [0, .002, 0]).castShadow = false;

    // Three bands of white light enter from the upper left and return to the
    // upper right; an absorbed band fades out of the returning cone.
    const spectra = [0xff6a5c, 0x7ef0a0, 0x7ea8ff];
    const returning = [];
    const photons = [];
    const hitY = .08 + 1.36;
    spectra.forEach((color, i) => {
      const z = (i - 1) * .36;
      const src = [-3.7, 3.95, z * 1.7], hit = [-.1, hitY, z], out = [.1, hitY, z], dst = [3.7, 3.95, z * 1.7];
      kit.beam(parent, src, hit, .22, .09, kit.beamMaterial(color));
      const material = kit.beamMaterial(color);
      returning.push(material);
      kit.beam(parent, out, dst, .09, .22, material);
      for (const [a, b] of [[src, hit], [out, dst]]) {
        photons.push({ a: new T.Vector3(...a), b: new T.Vector3(...b), tip: bead(parent, .045, kit.lit(color), [0, 0, 0]) });
      }
    });
    const pigmentsAbove = [[1], [2], [3], [2, 3], [1, 3], [1, 2], [1, 2, 3], []];
    const swatches = [0x32adc0, 0xb25892, 0xe1b247, 0xcc554e, 0x6c966b, 0x56569b, 0x302c36, 0xe6e4d9];
    const sample = new T.Color();
    const trace = metal(real(0xd6a574), .38);
    const bottom = disk(parent, .116, .022, trace, [.42, -.02, D / 2 + .14], 26);
    rod(parent, [.42, -.03, D / 2 + .16], [.42, -.18, D / 2 + .4], .036, trace);
    rod(parent, [.42, -.18, D / 2 + .4], [.42, -.21, D / 2 + .55], .029, trace);
    const driveCutaway = group(parent, [.42, -.25, 2.31]);
    const lever = kit.control(parent, [2.66, .05, 1.48], [2.66, 1.43, 1.48], { radius: .075, posts: -.27 });
    const screen = kit.readout(parent, [-1.45, -.12, 2.12], 1.6, .44, { tilt: 1.05 });
    box(parent, [1.5, .16, .36], kit.anodised, [-1.45, -.3, 2.05]);
    shadow(parent, 7.85, 5.4);
    const v = new T.Vector3();

    return {
      microscope: true,
      ports: { suspension: cell, bottom },
      details: { drive: { anchor: driveCutaway, scale: .315 } },
      part: bottom,
      shot: { yaw: .26, pitch: .58, minPitch: .16, scale: 4.3, width: 6.2, target: [0, .9, .1] },
      grasp({ amount }) {
        return { point: [2.66, mix(.05, 1.43, amount), 1.48], from: [2.66, .05, 1.48], to: [2.66, 1.43, 1.48] };
      },
      update({ amount, variant }) {
        const above = pigmentsAbove[variant];
        photons.forEach(({ a, b, tip }) => tip.position.copy(v.lerpVectors(a, b, .12 + .75 * amount)));
        place((band, g) => {
          const before = band === 0 ? 1.36 : .22 + band * .263;
          const layer = above.indexOf(band);
          const after = band === 0 ? (above.length ? .59 : 1.36) : layer >= 0 ? 1.36 - layer * .24 : .11 + band * .107;
          const t = smooth(amount * 1.4 - .4 * g.delay);
          const bend = Math.sin(t * Math.PI);
          return [g.x * (W - .35) + .1 * bend * g.dy,
            mix(before, after, t) + (.13 + .09 * bend) * g.dy + Math.sin(g.x * 24 + g.z * 9) * .05,
            g.z * (D - .35) + .06 * bend * g.dx];
        });
        returning.forEach((material, channel) => {
          material.uniforms.opacity.value = above.includes(channel + 1) ? mix(1, .03, smooth(amount)) : 1;
        });
        sample.setHex(0xe6e4d9).lerp(new T.Color(swatches[variant]), smooth(amount));
        const k = smooth(amount);
        viewMat.color.copy(sample); viewMat.emissive.copy(sample);
        viewMat.opacity = mix(.08, .62, k); viewMat.emissiveIntensity = mix(0, .7, k);
        glowMat.color.copy(sample); glowMat.opacity = mix(.05, .7, k);
        const reflectance = !above.length ? 'White scatters all three'
          : above.length === 3 ? 'All three bands absorbed'
          : ['Cyan: red absorbed', 'Magenta: green absorbed', 'Yellow: blue absorbed',
            'Red returned', 'Green returned', 'Blue returned'][variant];
        const returned = amount > .96 ? reflectance : 'Returned light';
        lever.set(amount);
        screen.set([modes[variant] || '', returned], { swatch: hexOf(sample) });
        return [
          annotation([-2.6, 3.15, .35], 'Incoming light', 'light'),
          annotation([2.6, 3.18, .4], returned, 'light'),
          annotation([-1.9, .45, 1.45], 'White + C M Y')
        ];
      }
    };
  }

  // A charged test cell: metallic TFT pixel electrode below, a faint ITO
  // common electrode above, field arrows between them and two charged
  // pigment populations that migrate toward opposite plates.
  function drive(parent) {
    const modes = kit.chapter('drive').modes || [];
    const slate = polymer(real(0x2c2b31), .57);
    const bus = metal(real(0xc9ccd2), .3);
    const warm = new T.MeshStandardMaterial({ color: 0xd9774f, emissive: 0x8c311c, emissiveIntensity: .45, roughness: .3 });
    const cold = new T.MeshStandardMaterial({ color: 0x6f92d6, emissive: 0x283c75, emissiveIntensity: .42, roughness: .3 });
    shadow(parent, 8.3, 5.1);
    plate(parent, 6.9, 3.78, .22, .19, slate, [0, -.49, 0], .046);
    plate(parent, 6.72, 3.62, .038, .17, metal(real(0x6d6458), .36), [0, -.21, 0], .014);
    plate(parent, 6.53, 3.43, .066, .13, slate, [0, -.14, 0], .013);
    const tank = group(parent, [-.82, .02, -.12]);
    plate(tank, 3.64, 2.39, .11, .07, metal(real(0xa89c88), .26), [0, 0, 0], .019);
    plane(tank, 3.44, 2.2, decal(traceTexture(820, 520, 90, 7)), [0, .132, 0]);
    plate(tank, 3.62, 2.39, .038, .07, glass(real(0xb4c8dc), .2), [0, 1.98, 0], .021);
    for (const z of [-1.17, 1.17]) rod(tank, [-1.78, 2.03, z], [1.78, 2.03, z], .03, bus);
    box(tank, [3.55, 1.86, .032], glass(real(0xa0b4d9), .07), [0, 1.02, -1.14]);
    for (const x of [-1.72, 1.72]) for (const z of [-1.12, 1.12]) {
      rod(tank, [x, .12, z], [x, 1.98, z], .026, bus);
      tools.fastener(tank, [x, 2.06, z], .05);
    }
    const sheen = () => new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false,
      blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false });
    const glowTop = sheen(), glowBottom = sheen();
    plane(tank, 3.4, 2.2, glowTop, [0, 1.965, 0]);
    plane(tank, 3.4, 2.2, glowBottom, [0, .145, 0]);

    const slots = [];
    for (let ix = 0; ix < 7; ix++) for (const z of [-.72, 0, .72]) slots.push([-1.38 + ix * .46, z]);
    const fieldMaterial = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false, toneMapped: false });
    const shafts = new T.InstancedMesh(new T.CylinderGeometry(.02, .02, 1, 12), fieldMaterial, slots.length);
    const heads = new T.InstancedMesh(new T.ConeGeometry(.068, .2, 24), fieldMaterial, slots.length);
    shafts.frustumCulled = heads.frustumCulled = false;
    tank.add(shafts, heads);

    const positive = group(tank);
    const negative = group(tank);
    const ions = kit.pigments(tank, [0xc9673f, 0x5379bd], 80, .056, { seed: 431, blur: false });
    for (const [cluster, sign] of [[positive, 1], [negative, -1]]) {
      const mark = group(cluster, [-sign * .83, .08, .94]);
      mark.rotation.x = -.40;
      const enamel = kit.lit(0xfffbec);
      const badge = disk(mark, .175, .035, sign > 0 ? warm : cold, [0, 0, 0]);
      badge.rotation.x = Math.PI / 2;
      box(mark, [.204, .042, .012], enamel, [0, 0, .024]);
      if (sign > 0) box(mark, [.042, .204, .012], enamel, [0, 0, .024]);
    }
    const bias = [-1, 1, 0];
    const driver = group(parent, [2.34, 0, .11]);
    plate(driver, 1.81, 2.81, .04, .085, polymer(real(0x1e2023), .6), [0, -.06, -.11], .012);
    plane(driver, 1.72, 2.72, decal(traceTexture(820, 1240, 48, 53)), [0, -.004, -.11]);
    for (const [index, sign] of ['−', '0', '+'].entries()) {
      tools.typePlate(driver, [(index - 1) * .45, .018, .47], .28, sign, { height: .21 });
    }
    const driverChip = chip(driver, 0, 0, -.86, .79, .13, .81);
    for (const side of [-1, 1]) {
      tube(parent, [[2.58, .18, -.82], [2.14, .22, -1.41], [1.09, .32, -1.39],
        [1.08, side < 0 ? .19 : 1.85, -.78], [.94, side < 0 ? .11 : 2.10, -.54]], .034, side < 0 ? metal(real(0xca9b72), .36) : bus);
    }
    const rails = [-1, 0, 1].map((mark, i) => {
      disk(driver, .165, .035, bus, [(i - 1) * .45, 0, .15], 30);
      return disk(driver, .115, .043, mark < 0 ? cold : mark > 0 ? warm : slate, [(i - 1) * .45, .037, .15], 30);
    });
    const selection = ring(driver, [0, .081, .15], .147, .015, kit.lit(0xffbd69));
    const slider = kit.control(parent, [1.55, .14, 1.01], [3.03, .14, 1.01], { radius: .075, posts: -.06 });
    const screen = kit.readout(driver, [0, .2, -.2], 1.45, .34, { tilt: 1.15 });
    const o = new T.Object3D();
    let displacement = 0;
    return {
      ports: { electrode: [-.82, .14, -.12], driver },
      part: driverChip,
      switches: rails.map((mesh, i) => ({ mesh, mode: bias.indexOf(i - 1) })),
      // Pass 3: authored from above the cutaway (eye level put the camera inside the blurred pixel cell around it).
      shot: { yaw: .18, pitch: .62, minPitch: .4, scale: 5.4, width: 9.2, target: [0, .7, 0] },
      grasp({ amount }) {
        return { point: [mix(1.55, 3.03, amount), .14, 1.01], from: [1.55, .14, 1.01], to: [3.03, .14, 1.01] };
      },
      update({ amount, variant }) {
        const applied = bias[variant] * smooth(amount);
        if (variant !== 2) displacement = applied * .7;
        const spread = 1 - Math.abs(displacement) / .7;
        ions((band, g) => {
          const sign = band ? -1 : 1;
          return [g.x * 3.0 + g.dy * .06 * Math.sin(displacement * 4),
            1.04 + sign * displacement * (1 + .12 * g.dx) + g.dy * mix(.16, .62, spread),
            g.z * 1.9];
        });
        positive.position.y = 1.03 + displacement;
        negative.position.y = 1.03 - displacement;
        const s = Math.abs(applied), dir = applied >= 0 ? 1 : -1;
        shafts.visible = heads.visible = s > .035;
        fieldMaterial.color.setHex(dir > 0 ? 0xffb07a : 0x8fb4ff);
        fieldMaterial.opacity = .25 + .7 * s;
        const length = .3 + 1.25 * s;
        slots.forEach(([x, z], i) => {
          o.rotation.set(0, 0, 0);
          o.position.set(x, 1.04 - dir * .1, z);
          o.scale.set(1, Math.max(.01, length - .2), 1);
          o.updateMatrix();
          shafts.setMatrixAt(i, o.matrix);
          o.position.set(x, 1.04 + dir * (length / 2 - .1), z);
          o.scale.set(1, 1, 1);
          o.rotation.z = dir < 0 ? Math.PI : 0;
          o.updateMatrix();
          heads.setMatrixAt(i, o.matrix);
        });
        shafts.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
        // The plates take the colour of the charge they attract.
        glowTop.color.setHex(applied > 0 ? 0xff8a55 : 0x6f9cff);
        glowBottom.color.setHex(applied > 0 ? 0x6f9cff : 0xff8a55);
        glowTop.opacity = glowBottom.opacity = .28 * s;
        selection.position.x = bias[variant] * .45;
        rails.forEach((item, i) => { item.scale.y = i === bias[variant] + 1 ? 1 + amount * 1.3 : 1; });
        const reading = variant === 2 ? 'ΔV = 0  ·  Hold' :
          applied < 0 ? 'ΔV < 0  ·  Field ↓' : applied > 0 ? 'ΔV > 0  ·  Field ↑' : 'ΔV = 0';
        slider.set(amount);
        screen.set([modes[variant] || '', reading], { bar: amount });
        return [
          annotation([-.80, 2.24, -.91], 'Common electrode', 'light'),
          annotation([-.83, .07, 1.45], 'TFT pixel electrode', 'light'),
          annotation([2.32, .12, 1.6], reading)
        ];
      }
    };
  }

  // The update chip feeds a card file: 314 index cards stand packed in an
  // aluminium tray and fan out as each one clears its check. Decoded tables
  // stack up as printed sheets on binder posts.
  function decode(parent) {
    tools.chassis(parent, 9.9, 3.3, .19, .14, metal(real(0x2d3033), .42), [0, -.23, .2], .05);
    shadow(parent, 11.5, 4.9, [0, -.54, 0]);
    plate(parent, 2.06, 1.78, .06, .06, metal(real(0x8a8f93), .3), [-3.05, .02, -.22], .02);
    plate(parent, 1.91, 1.61, .05, .05, polymer(real(0x17322b), .55), [-3.05, .12, -.22], .015);
    plane(parent, 1.77, 1.48, decal(traceTexture(608, 480, 114, 2)), [-3.05, .188, -.22]);
    chip(parent, -3.05, .19, -.22, .79);
    kit.engrave(parent, [-3.05, .03, 1.3], 2.1, .3, 'Public update');
    kit.engrave(parent, [2.95, .03, 1.3], 2.1, .3, 'Signal tables');

    const tray = group(parent, [-.32, .02, 0]);
    const alu = metal(real(0xaeb2b6), .32);
    plate(tray, 2.36, .7, .03, .04, alu, [0, 0, 0], .01);
    for (const s of [-1, 1]) box(tray, [2.36, .2, .03], alu, [0, .13, s * .35]);
    for (const s of [-1, 1]) box(tray, [.03, .2, .7], alu, [s * 1.18, .13, 0]);
    kit.engrave(tray, [0, .14, .368], 1.0, .14, 'Decoded files', { upright: true });

    const cards = new T.InstancedMesh(new T.BoxGeometry(.0058, .3, .4),
      new T.MeshStandardMaterial({ color: 0xffffff, roughness: .86, metalness: 0 }), 314);
    cards.castShadow = cards.receiveShadow = true;
    cards.frustumCulled = false;
    parent.add(cards);
    const cream = [new T.Color(0xe9e3d3), new T.Color(0xdcd5c3)];
    const cleared = new T.Color(0x9fc4a2);
    const card = new T.Object3D();

    const sheets = [];
    const table = (c, w, h) => {
      c.strokeStyle = 'rgba(60,64,62,.35)';
      c.lineWidth = 2;
      for (let r = 0; r <= 12; r++) { c.beginPath(); c.moveTo(w * .06, h * (.08 + r * .07)); c.lineTo(w * .94, h * (.08 + r * .07)); c.stroke(); }
      for (let r = 0; r < 12; r++) for (let k = 0; k < 6; k++) {
        const level = (Math.sin(r * 1.7 + k * 2.3) + 1) / 2;
        c.fillStyle = k % 2 ? '#4f6a66' : '#7d6a55';
        c.fillRect(w * (.08 + k * .145), h * (.1 + r * .07), w * .12 * (.25 + .75 * level), h * .03);
      }
    };
    plate(parent, 2.1, 1.6, .05, .06, polymer(real(0x1d1f22), .6), [2.95, .02, -.31], .015);
    for (const x of [2.15, 3.75]) rod(parent, [x, .05, -.95], [x, 1.25, -.95], .025, kit.steel);
    for (let i = 0; i < 9; i++) sheets.push(kit.printed(parent, [2.95, .1, -.31], 1.95, 1.45, table, { thick: .014, px: 384 }));

    const entry = kit.printed(parent, [-3.05, .32, .3], 1.3, .55, (c, w, h) => {
      c.fillStyle = '#2a2b2e';
      c.font = '600 ' + Math.round(h * .5) + 'px ui-monospace, Menlo, monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('01 00 02', w / 2, h / 2);
    }, { thick: .016 });
    const index = group(parent, [.04, .17, .75]);
    const steps = [1, 0, 2].map((code, i) => {
      const field = kit.printed(index, [(i - 1) * .72, 0, 0], .5, .46, (c, w, h) => {
        c.fillStyle = '#2a2b2e';
        c.font = '600 ' + Math.round(h * .55) + 'px ui-monospace, Menlo, monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(code), w / 2, h * .55);
      }, { thick: .016 });
      const pulse = box(field, [.28, .12 + code * .09, .1], metal(real(0xc58f5c), .32), [0, .06 + code * .045, -.15]);
      return { field, pulse };
    });
    const slider = kit.control(parent, [-1.94, .14, 1.12], [1.54, .14, 1.12], { radius: .075, posts: .01 });
    const screen = kit.readout(parent, [-.32, .14, 1.56], 1.8, .34, { tilt: 1.2 });
    const from = new T.Vector3(-3.05, .32, .3), to = new T.Vector3(0, .45, .75);
    return {
      part: sheets.at(-1),
      shot: { yaw: .1, pitch: .52, minPitch: .3, scale: 5.2, width: 8.8, target: [0, .5, .15] },
      grasp({ amount }) {
        return { point: [mix(-1.94, 1.54, amount), .14, 1.12], from: [-1.94, .14, 1.12], to: [1.54, .14, 1.12] };
      },
      update({ amount }) {
        const travel = smooth(amount * 2);
        entry.position.lerpVectors(from, to, travel);
        entry.position.y += Math.sin(Math.PI * travel) * .56;
        entry.rotation.z = Math.sin(Math.PI * travel) * .2;
        entry.visible = amount < .54;
        steps.forEach(({ field, pulse }, i) => {
          field.visible = amount >= .47;
          const open = smooth((amount - .47 - i * .061) * 3.7);
          field.position.set((i - 1) * .71 + 3.04 * open, .10 + .61 * Math.sin(open * Math.PI) + i * .08 * open, -.12 * open);
          pulse.visible = open > .50;
        });
        const done = Math.floor(amount * 314);
        for (let i = 0; i < 314; i++) {
          const f = smooth(amount * 1.46 - i / 314 * .46);
          const angle = mix(-1.2, 1.2, i / 313);
          card.position.set(
            mix(-.32 + (i - 156.5) * .0068, -.32 + Math.sin(angle) * .95, f),
            mix(.21, .14 + Math.cos(angle) * .86, f) + .22 * Math.sin(Math.PI * f),
            mix(0, -.1, f));
          card.rotation.set(0, Math.sin(i * 3.5) * (1 - f) * .05, -angle * f);
          card.updateMatrix();
          cards.setMatrixAt(i, card.matrix);
          cards.setColorAt(i, i < done ? cleared : cream[i % 2]);
        }
        cards.instanceMatrix.needsUpdate = cards.instanceColor.needsUpdate = true;
        const gap = mix(.02, .119, amount);
        sheets.forEach((s, i) => {
          s.position.y = .07 + i * gap;
          s.position.z = -.31 - (i - 4) * .04 * amount;
          s.rotation.y = (i - 4) * .018 * amount;
        });
        const checked = done + ' / 314 checked';
        slider.set(amount);
        screen.set([checked], { bar: amount });
        return [annotation([-.32, 1.42, -.3], checked, 'light'),
          annotation([2.95, .45 + 8 * gap, -.4], 'Read-only code study')];
      }
    };
  }

  // A bench oscilloscope with a phosphor screen. Both channels sweep in as
  // the timebase knob moves; the tablet under test is clipped to the probe.
  function observe(parent) {
    const samples = [[-3.05, .43], [-1.85, .91], [-.65, .70], [.55, .40], [1.75, 1.04], [2.95, .73]];
    tools.chassis(parent, 7.56, 2.95, .21, .12, metal(real(0x3e4247), .6), [0, -.42, 0], .036);
    const shell = polymer(real(0x2a2c30), .55);
    const body = group(parent, [.35, -.17, -.45]);
    plate(body, 5.2, 1.7, 2.3, .14, shell, [0, 0, 0], .05);
    box(body, [5.0, 2.15, .04], metal(real(0x47494e), .45), [0, 1.2, .87]);
    box(body, [3.5, 2.0, .05], polymer(real(0x0b0c0d), .4), [-.6, 1.22, .9]);
    const art = makeTexture(1024, 560);
    const screenMesh = mesh(body, new T.PlaneGeometry(3.3, 1.8), display(art.texture, 'oled'), -.6, 1.22, .93);
    mesh(body, new T.PlaneGeometry(3.36, 1.86), glass(real(0xcfe0e0), .08), -.6, 1.22, .945);
    for (let i = 0; i < 9; i++) box(body, [.32, .02, 1.2], polymer(real(0x15171a), .7), [-2.0 + i * .5, 2.37, 0]);
    for (const [x, y, r] of [[1.55, 1.0, .17], [2.15, 1.0, .17], [1.55, .55, .11], [2.15, .55, .11]]) {
      const dial = disk(body, r, .09, kit.anodised, [x, y, .93], 48);
      dial.rotation.x = Math.PI / 2;
      box(body, [.02, r * .9, .01], kit.lit(0xe9e2d4), [x, y + r * .4, .98]);
    }
    box(body, [5.2, .22, .5], shell, [0, .14, 1.1]);
    const bnc = group(parent, [-2.05, .13, .62]);
    disk(bnc, .075, .08, kit.steel, [0, 0, 0], 32);
    ring(bnc, [0, .045, 0], .06, .012, metal(real(0xd6b27a), .3));
    const tablet = group(parent, [-3.1, -.17, .95]);
    plate(tablet, .74, 1.0, .03, .05, metal(real(0x48494c), .5), [0, 0, 0], .01);
    plane(tablet, .62, .86, new T.MeshStandardMaterial({ color: 0xd9d7cf, roughness: .9 }), [0, .058, 0]);
    rod(tablet, [-.15, .07, -.2], [.2, .07, .25], .018, polymer(real(0x2b2b2d), .4));
    tube(parent, [[-2.73, -.12, .62], [-2.45, -.05, .5], [-2.2, .05, .55], [-2.05, .13, .62]], .022, polymer(real(0x1a1b1d), .6));
    const knob = kit.control(parent, [-1.9, .2, .66], [1.3, .2, .66], { radius: .075, posts: .08 });
    const screen = kit.readout(body, [1.85, 1.72, .93], 1.15, .5);
    const xOf = x => .09 + .82 * ((x + 3.05) / 6.0);
    function paint(amount, variant) {
      const c = art.context, w = 1024, h = 560;
      c.fillStyle = '#050b09';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(130,200,180,.15)';
      c.lineWidth = 2;
      for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(w * (.04 + .092 * i), h * .05); c.lineTo(w * (.04 + .092 * i), h * .95); c.stroke(); }
      for (let j = 0; j <= 8; j++) { c.beginPath(); c.moveTo(w * .04, h * (.05 + .1125 * j)); c.lineTo(w * .96, h * (.05 + .1125 * j)); c.stroke(); }
      const scan = xOf(mix(samples[0][0], samples.at(-1)[0], amount)) * w;
      [['Predicted', '#8fd0ff', .1, .46], ['Observed', '#ffb77b', .56, .92]].forEach(([name, color, top, base]) => {
        const ys = samples.map(([, height], i) => {
          const y = .21 + height * (variant && i < 2 ? .89 : 1.47);
          return h * (base - (base - top) * (y - .1) / 1.75);
        });
        c.save();
        c.beginPath();
        c.rect(0, 0, scan, h);
        c.clip();
        c.strokeStyle = color;
        c.shadowColor = color;
        c.lineJoin = 'round';
        for (const [width, blur] of [[9, 26], [3.5, 8]]) {
          c.lineWidth = width;
          c.shadowBlur = blur;
          c.globalAlpha = width > 5 ? .35 : 1;
          c.beginPath();
          samples.forEach(([x], i) => {
            const px = xOf(x) * w;
            if (!i) c.moveTo(px, ys[0]); else { c.lineTo(px, ys[i - 1]); c.lineTo(px, ys[i]); }
          });
          c.stroke();
        }
        c.globalAlpha = 1;
        c.restore();
        c.fillStyle = color;
        samples.forEach(([x], i) => {
          if (xOf(x) * w > scan + .25 / 6 * .82 * w) return;
          c.beginPath();
          c.arc(xOf(x) * w, ys[i], 7, 0, 6.283);
          c.fill();
        });
        c.shadowBlur = 0;
        c.font = '600 30px ui-monospace, Menlo, monospace';
        c.fillText(name, w * .055, h * top + 26);
      });
      c.setLineDash([10, 8]);
      c.strokeStyle = 'rgba(255,240,210,.75)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(scan, h * .05);
      c.lineTo(scan, h * .95);
      c.stroke();
      c.setLineDash([]);
      art.texture.needsUpdate = true;
    }
    return {
      part: screenMesh,
      shotStyle: 'eye',
      shot: { yaw: .1, pitch: .3, width: 7.6, scale: 4.8, target: [0, .95, 0] },
      grasp({ amount }) {
        return { point: [mix(-1.9, 1.3, amount), .2, .66], from: [-1.9, .2, .66], to: [1.3, .2, .66] };
      },
      update({ amount, variant }) {
        paint(amount, variant);
        knob.set(amount);
        const verdict = variant ? 'Several modes fit' : 'Pen captures match PEN';
        const sample = 'Sample ' + (1 + Math.round(amount * 5));
        screen.set([verdict, sample]);
        const x = .35 - .6 + (xOf(mix(samples[0][0], samples.at(-1)[0], amount)) - .5) * 3.3;
        return [annotation([-.25, 2.42, .45], verdict, 'light'), annotation([x, .38, .5], sample)];
      }
    };
  }

  // One checkpoint machine. A sealed plan cartridge rides the rail into a
  // tower with three check lamps and sliding doors; the balance beam on top
  // is the same machine's drive-balance check.
  function protect(parent) {
    const modes = kit.chapter('protect').modes || [];
    const sc = group(parent);
    const casing = metal(real(0x5b6168), .3);
    const anod = metal(real(0x3c4046), .36);
    const bronze = metal(real(0xb98a58), .26);
    const runner = metal(real(0xb9c0c6), .22);
    tools.chassis(sc, 7.65, 2.47, .17, .15, metal(real(0x2a2c30), .45), [0, -.27, 0], .045);
    for (const side of [-1, 1]) {
      rod(sc, [-3.77, .057, side * .59], [3.77, .057, side * .59], .044, runner);
      rod(sc, [-3.77, .020, side * .32], [3.77, .020, side * .32], .022, casing);
    }
    const ticks = new T.InstancedMesh(new T.BoxGeometry(.012, .015, 1), casing, 34);
    const t = new T.Object3D();
    for (let i = 0; i < 34; i++) {
      t.position.set(i * .217 - 3.57, -.02, .81);
      t.scale.z = i % 5 ? .093 : .2;
      t.updateMatrix();
      ticks.setMatrixAt(i, t.matrix);
    }
    sc.add(ticks);
    for (const z of [-.78, .78]) {
      tools.chassis(sc, .39, .39, 1.78, .048, casing, [0, -.045, z], .032);
      for (let y = .21; y < 1.71; y += .21) box(sc, [.46, .025, .44], anod, [0, y, z]);
    }
    tools.chassis(sc, .56, 2.0, .18, .08, casing, [0, 1.70, 0], .034);
    const doors = [-1, 1].map(side => {
      const door = group(sc, [0, .12, side * .29]);
      box(door, [.16, 1.15, .56], anod, [0, .575, 0]);
      for (let k = 0; k < 4; k++) box(door, [.012, .95, .03], bronze, [.085, .575, (k - 1.5) * .12]);
      return { door, side };
    });
    const lampMaterials = [0, 1, 2].map(() => kit.lit(0x2a2f2c));
    lampMaterials.forEach((material, i) => {
      const y = 1.45 - i * .27;
      ring(sc, [0, y, 1.0], .085, .014, runner, true);
      disk(sc, .068, .03, material, [0, y, 1.0], 32).rotation.x = Math.PI / 2;
    });

    const plan = group(sc);
    plate(plan, .99, .89, .086, .077, metal(real(0x8e98a1), .3), [0, 0, 0], .032);
    plate(plan, .85, .75, .028, .062, polymer(real(0x1c1e21), .5), [0, .123, 0], .01);
    plane(plan, .775, .681, decal(traceTexture(340, 300, 90, 29)), [0, .163, 0]);
    const thermal = box(plan, [.60, .009, .058], polymer(real(0xa0b7cc)), [0, .167, -.33]);
    box(plan, [.095, .012, .34], bronze, [-.41, .17, 0]);
    ring(plan, [0, .176, .025], .142, .022, bronze);
    disk(plan, .097, .048, bronze, [0, .180, .026]);
    for (let k = 0; k < 6; k++) box(plan, [.03, .012, .05], metal(real(0xd8b16a), .2), [.47, .1, (k - 2.5) * .1]);
    const pull = kit.knob(plan, .07, .3);
    pull.position.set(0, .2, .39);
    pull.rotation.z = Math.PI / 2;

    const beamTop = 1.97;
    rod(sc, [0, beamTop, 0], [0, 2.32, 0], .05, casing);
    const arms = group(sc, [0, 2.38, 0]);
    box(arms, [.12, .14, .3], bronze, [0, 0, 0]);
    rod(arms, [-2.3, 0, 0], [2.3, 0, 0], .045, runner);
    rod(arms, [0, 0, .18], [0, -.42, .18], .012, bronze);
    const scale = mesh(sc, new T.TorusGeometry(.42, .008, 6, 40, .8), runner, 0, 2.38, .18);
    scale.rotation.z = -Math.PI / 2 - .4;
    const pans = [-1, 1].map(side => {
      const cup = group(arms, [side * 2.25, 0, 0]);
      for (const end of [-1, 1]) {
        rod(cup, [0, 0, 0], [end * .36, -.62, 0], .011, bronze);
        rod(cup, [0, 0, 0], [0, -.62, end * .36], .011, bronze);
      }
      disk(cup, .44, .05, casing, [0, -.64, 0]);
      const stack = group(cup, [0, -.61, 0]);
      const finish = metal(real(side < 0 ? 0xb07a48 : 0x4d6f93), .3);
      for (let k = 0; k < 4; k++) disk(stack, .3 - k * .045, .1, finish, [0, .05 + k * .1, 0]);
      return { cup, stack };
    });
    const poise = kit.knob(arms, .085, .22);
    poise.rotation.z = Math.PI / 2;

    const dock = group(sc, [2.1, .11, 1.11]);
    plate(dock, .85, .45, .071, .042, metal(real(0x887c73), .4), [0, 0, 0], .011);
    const accepted = box(dock, [.72, .028, .34], kit.lit(0x2a2f2c), [0, .081, 0]);
    kit.engrave(sc, [-2.67, -.02, .99], 1.9, .3, 'Sealed plan');
    kit.engrave(sc, [2.67, -.02, .99], 1.9, .3, 'Panel');
    const screen = kit.readout(sc, [0, .02, 1.42], 1.7, .32, { tilt: 1.2 });
    shadow(parent, 10.4, 4.6);
    let balanceMode = false;
    const off = 0x2a2f2c, amber = 0xffb45a, pass = 0x8fe3a2, fail = 0xff6a4f;
    return {
      part: () => balanceMode ? pans[1].stack : plan,
      shot: { yaw: -.32, pitch: .4, minPitch: .2, width: 8.6, scale: 5.6, target: [0, 1.05, 0] },
      grasp({ amount, variant }) {
        if (variant === 3) return { point: [mix(.55, 1.9, amount), 2.38, 0], from: [.55, 2.38, 0], to: [1.9, 2.38, 0] };
        const final = variant ? -.72 : 2.96;
        return { point: [mix(-3.02, final, amount), .29, .39], from: [-3.02, .29, .39], to: [final, .29, .39] };
      },
      update({ amount, variant }) {
        const balance = balanceMode = variant === 3;
        const valid = variant === 0;
        arms.rotation.z = balance ? .3 * (1 - amount) : 0;
        pans.forEach(({ cup, stack }, i) => {
          cup.rotation.z = -arms.rotation.z;
          if (i) stack.scale.set(1, balance ? .35 + .65 * amount : 1, 1);
        });
        poise.position.x = balance ? mix(.55, 1.9, amount) : .55;
        const x = balance ? -3.02 : mix(-3.02, valid ? 2.96 : -.72, amount);
        plan.position.set(x, .15, 0);
        thermal.material.color.setHex(variant === 1 ? 0xc88073 : 0xa0b7cc);
        const proceeds = valid && amount > .46;
        const open = proceeds ? smooth((amount - .46) * 5) : 0;
        doors.forEach(({ door, side }) => { door.position.z = side * (.29 + .57 * open); });
        const verdict = !balance && amount > .41;
        const checking = !balance && amount > .18;
        const states = [variant === 2 ? fail : pass, pass, variant === 1 ? fail : pass];
        lampMaterials.forEach((material, i) => material.color.setHex(verdict ? states[i] : checking ? amber : off));
        accepted.material.color.setHex(proceeds && amount > .82 ? pass : off);
        let message;
        let labels;
        if (balance) {
          message = amount > .96 ? 'Illustrated net drive ≈ 0' : 'Net drive is unbalanced';
          labels = [annotation([-2.25, 2.75, 0], 'Total positive drive'), annotation([2.25, 2.75, 0], 'Total negative drive'),
            annotation([0, .3, 1.2], message, amount > .96 ? 'light' : 'alert')];
        } else {
          const refused = !valid && amount > .42;
          message = refused ? (variant === 1 ? 'Temperature outside plan' : 'Fingerprint mismatch') : 'Validate before drawing';
          labels = [annotation([0, 1.62, 1.08], message, refused ? 'alert' : 'light'), annotation([x, .48, .75], 'Drawing plan')];
        }
        screen.set([modes[variant] || '', message], { bar: amount });
        return labels;
      }
    };
  }

  // Two lanes on one timeline bed. Each lane is a filmstrip of 86 frame cells
  // that light as the carriage passes; a small e-ink slate behind the lanes
  // shows each mode's picture filling in.
  function timing(parent) {
    const start = -3.15;
    const finish = 3.18;
    const ends = [11, 86];
    const names = ['A2', 'STANDARD'];
    const lane = [0x9fe0c0, 0xffc38a].map(n => new T.Color(n).multiplyScalar(.85));
    const unlit = new T.Color(0x23272b), beyond = new T.Color(0x131518);
    tools.chassis(parent, 8.7, 3.9, .14, .14, metal(real(0x2b2d31), .45), [-.45, -.32, -.25], .04);
    const tracks = [];
    for (let i = 0; i < 2; i++) {
      const z = i === 0 ? -.85 : .87;
      const base = group(parent, [0, 0, z]);
      tools.chassis(base, 7.44, .91, .105, .12, metal(real(0x3a3d42), .4), [0, -.145, 0], .04);
      for (const side of [-1, 1]) rod(base, [start, .014, side * .27], [finish, .014, side * .27], .035, metal(real(0xa9b1b6), .25));
      const marks = new T.InstancedMesh(new T.BoxGeometry(.011, .024, .12), metal(real(0x8a9399), .5), 87);
      const tick = new T.Object3D();
      for (let j = 0; j <= 86; j++) {
        tick.position.set(mix(start, finish, j / 86), .009, .37);
        tick.scale.z = j % 10 ? .5 : 1.2;
        tick.updateMatrix();
        marks.setMatrixAt(j, tick.matrix);
      }
      base.add(marks);
      const cells = new T.InstancedMesh(new T.BoxGeometry(.062, .012, .3), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 86);
      for (let j = 0; j < 86; j++) {
        tick.position.set(mix(start, finish, (j + .5) / 86), .03, 0);
        tick.scale.set(1, 1, 1);
        tick.updateMatrix();
        cells.setMatrixAt(j, tick.matrix);
        cells.setColorAt(j, unlit);
      }
      base.add(cells);
      const end = mix(start, finish, ends[i] / 86);
      plate(base, .11, .66, .57, .04, metal(real(i ? 0xb57a4e : 0x5e8f7d), .3), [end, .019, 0], .018);
      const cart = group(base);
      plate(cart, .37, .59, .13, .089, metal(real(0x9ea4aa), .28), [0, .033, 0], .032);
      plate(cart, .28, .36, .071, .045, polymer(real(i ? 0x8a5a3c : 0x3f6a5c), .5), [0, .21, -.021], .016);
      const pin = disk(cart, .055, .018, kit.lit(0xe1f5df), [0, .313, 0]);
      for (const side of [-1, 1]) {
        const bearing = disk(cart, .066, .32, metal(real(0xc3beb4), .3), [0, .021, side * .27]);
        bearing.rotation.z = Math.PI / 2;
        tools.fastener(cart, [0, .196, side * .235], .029);
      }
      if (i) {
        const grip = kit.knob(cart, .07, .3);
        grip.position.set(0, .4, 0);
        grip.rotation.z = Math.PI / 2;
      }
      const screen = kit.readout(parent, [-4.15, .0, z], 1.0, .46, { tilt: 1.15 });
      tracks.push({ cart, pin, cells, limit: ends[i], screen });
    }
    // E-ink slates: the picture each mode is drawing.
    const slates = [-1.25, 1.7].map((x, i) => {
      const stand = group(parent, [x, -.18, -1.75]);
      box(stand, [2.3, .08, .3], kit.anodised, [0, 0, 0]);
      const face = group(stand, [0, .62, 0]);
      face.rotation.x = -.22;
      box(face, [2.3, 1.25, .06], metal(real(0x48494c), .5), [0, 0, -.035]);
      const art = makeTexture(640, 320);
      mesh(face, new T.PlaneGeometry(2.12, 1.06), display(art.texture, 'eink'), 0, 0, .0);
      return { art, key: '', palette: i ? [0xe8dec4, 0x546b7d, 0xc57d60] : [0xefeadb, 0x423d40, 0x9b9084] };
    });
    const main = kit.readout(parent, [-.45, -.08, 1.6], 2.2, .34, { tilt: 1.2 });
    shadow(parent, 10.3, 5.2);
    const hex = n => '#' + n.toString(16).padStart(6, '0');
    return {
      shot: { yaw: .16, pitch: .62, minPitch: .35, scale: 5.2, width: 7.6, target: [-.3, .35, -.35] },
      grasp({ amount }) {
        return { point: [mix(start, finish, amount), .29, .91], from: [start, .29, .91], to: [finish, .29, .91] };
      },
      update({ amount }) {
        const frame = Math.round(amount * 86);
        slates.forEach((slate, i) => {
          const key = Math.min(frame, ends[i] + 1) + '';
          if (key === slate.key) return;
          slate.key = key;
          const c = slate.art.context;
          c.fillStyle = '#c9c6bc';
          c.fillRect(0, 0, 640, 320);
          for (let j = 0; j < 36; j++) {
            const column = j % 12, row = Math.floor(j / 12);
            const sun = (column - 8) ** 2 + (row - 1) ** 2 < 2;
            const ridge = 1 + Math.round(.7 * Math.cos(column * .73));
            const tone = slate.palette[sun ? 2 : row > ridge ? 1 : 0];
            c.fillStyle = hex(frame >= ends[i] ? tone : frame > column * ends[i] / 12 ? 0xa99e90 : 0xc1beb4);
            c.fillRect(24 + column * 49, 50 + row * 86, 47, 84);
          }
          c.fillStyle = '#2f3331';
          c.font = '600 30px system-ui, sans-serif';
          c.fillText(names[i], 26, 36);
          slate.art.texture.needsUpdate = true;
        });
        const labels = tracks.map(({ cart, pin, cells, limit, screen }, i) => {
          const at = Math.min(frame, limit);
          cart.position.x = mix(start, finish, at / 86);
          pin.material.color.setHex(frame >= limit ? 0xe2ffcf : 0xedc888);
          for (let j = 0; j < 86; j++) cells.setColorAt(j, j >= limit ? beyond : j < at ? lane[i] : unlit);
          cells.instanceColor.needsUpdate = true;
          const text = names[i] + ' · ' + at + ' / ' + limit;
          screen.set([text], { bar: at / limit });
          return annotation([i ? -1.48 : -.86, .57, (i ? .87 : -.85) + .28], text, 'light');
        });
        const clock = 'Frame ' + frame + '  ·  ' + (frame / 85).toFixed(2) + ' s';
        main.set([clock], { bar: amount });
        labels.push(annotation([.4, .13, 1.88], clock));
        return labels;
      }
    };
  }
  return { pixel, drive, decode, observe, protect, timing };
};
