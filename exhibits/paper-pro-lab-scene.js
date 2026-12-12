/* Paper Pro's device model and three display-specific views. */
window.paperProScenes = function paperProScenes(tools) {
  'use strict';
  const { T, box, disk, bead, glass, group, ink, mesh, metal, plate, plane, ring, rod, shadow,
    polymer, traceTexture, decal, makeTexture, copper, dark, smooth, mix, product: real, display: lit } = tools;
  const annotation = (point, text, tone = 'dark') => ({ point, text, tone });
  const panelSource = new Image();
  const panelModel = new Image();
  function loadTestCards() {
    panelSource.onload = panelModel.onload = () => {
      tools.refresh();
    };
    panelSource.src = window.paperProTestCards.source;
    panelModel.src = window.paperProTestCards.model;
  }
  loadTestCards();

  function product(parent, split) {
    const device = group(parent);
    const width = 4.16;
    const depth = 5.8;
    // Paper Pro: 196.6 x 274.4 mm, dark-grey bead-blasted aluminium, a bright
    // diamond-cut chamfer, a thin dark bezel and etched matte glass over a
    // 4:3 colour e-ink panel.
    const satin = metal(real(0x48494c), .52);
    const polished = metal(real(0xc4c6c9), .14);
    const recess = metal(real(0x2c2d30), .45);
    const bezel = polymer(real(0x161719), .86);

    plate(device, width, depth, .068, .12, satin, [0, -.077, 0], .026);
    for (const y of [-.067, -.044, -.021]) {
      plate(device, width + .050, depth + .050, .0036, .146, recess, [0, y, 0], .003);
    }
    plate(device, width - .032, depth - .032, .011, .145, polished, [0, .001, 0], .024);
    plate(device, width - .064, depth - .064, .009, .136, bezel, [0, .033, 0], .015);
    // Pen magnet strip: a flat, slightly darker band along the long edge.
    box(device, [.014, .07, 3.3], metal(real(0x3a3b3e), .62), [-width / 2 - .006, -.03, .1]);
    for (const z of [-1.45, 1.65]) box(device, [.016, .072, .012], polished, [-width / 2 - .007, -.03, z]);
    // USB-C: a stadium opening with a polished lip and the contact tongue.
    const port = group(device, [-.70, -.035, 2.916]);
    port.rotation.x = Math.PI / 2;
    plate(port, .27, .086, .012, .043, polished, [0, -.004, 0], .002);
    plate(port, .236, .064, .014, .032, polymer(real(0x0c0c0e), .5), [0, 0, 0], .002);
    box(port, [.15, .02, .016], polymer(real(0x2a2a2c), .4), [0, .012, 0]);
    for (let k = 0; k < 6; k++) box(port, [.012, .021, .006], metal(real(0xc8a46a), .3), [(k - 2.5) * .022, .013, .009]);
    const power = group(device, [1.25, -.028, -2.922]);
    power.rotation.x = -Math.PI / 2;
    plate(power, .29, .065, .016, .029, polished, [0, 0, 0], .004);

    const inkDepth = 5.07;
    const inkWidth = 3.80;
    const high = window.innerWidth >= 960 && split;
    const display = makeTexture(high ? 2262 : split ? 1320 : 2040, high ? 3840 : split ? 2240 : 2688);
    const face = split ? 2.67 : inkWidth;
    const faceX = (face - inkWidth) / 2;
    plate(device, face + .05, inkDepth + .05, .004, .07, polymer(real(0x0b0b0c), .7), [faceX, .056, -.04], .002);
    plate(device, face, inkDepth, .004, .065, polymer(real(0xc6c6bf)), [faceX, .062, -.04], .002);
    const screen = plane(device, face - .015, inkDepth - .025, lit(display.texture, 'eink'), [faceX, .094, -.04]);
    screen.material.bumpMap = grainTexture();
    screen.material.bumpScale = .004;
    screen.material.roughnessMap = grainTexture();
    const matte = glass(0xede8db,.10);
    matte.roughness = .35; matte.clearcoatRoughness = .3;
    plate(device, face - .018, inkDepth - .033, .006, .062, matte, [faceX,.097,-.04], .004);
    // Insulated ligatures and the stamped edge of the spine.
    for (let k = -1; k <= 1; k++) {
      disk(device, .026, .009, polished, [-2.045, .057, k * .11], 24);
    }
    // The Marker rests against the magnet strip.
    const pen = group(parent, [-width / 2 - .1, -.03, .1]);
    pen.rotation.x = Math.PI / 2;
    const graphite = polymer(0x232927, .67);
    disk(pen, .086, 3.2, graphite, [0, 0, 0], 48);
    disk(pen, .087, .33, polymer(0x353d3a, .45), [0, -1.45, 0], 48);
    for(let ridge=0;ridge<7;ridge++) disk(pen,.088,.009,graphite,[0,-1.34-ridge*.019,0],40);
    disk(pen, .089, .013, metal(0x7e9690), [0, -1.26, 0], 22);
    mesh(pen, new T.ConeGeometry(.081, .27, 64), graphite, 0, 1.68, 0);
    mesh(pen, new T.ConeGeometry(.028, .157, 48), polymer(0x5e6461, .88), 0, 1.82, 0);

    return { device, display, screen, width: inkWidth, depth: inkDepth };
  }
  // Paper tooth: a fine grain in the e-ink surface's bump and roughness, so
  // the card reads as pigment on paper rather than a backlit image.
  let grain;
  function grainTexture() {
    if (grain) return grain;
    grain = makeTexture(256, 256, (c) => {
      const pixels = c.createImageData(256, 256);
      let seed = 177;
      for (let i = 0; i < pixels.data.length; i += 4) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const v = 150 + (seed >>> 25);
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v; pixels.data[i + 3] = 255;
      }
      c.putImageData(pixels, 0, 0);
    }).texture;
    grain.colorSpace = T.NoColorSpace;
    grain.wrapS = grain.wrapT = T.RepeatWrapping;
    grain.repeat.set(14, 19);
    return grain;
  }
  function paperBackdrop(context, width, height, color = '#e6e2d6') {
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
    const shade = context.createLinearGradient(0, 0, width, height);
    shade.addColorStop(0, 'rgba(255,255,248,.16)');
    shade.addColorStop(1, 'rgba(77,80,70,.08)');
    context.fillStyle = shade;
    context.fillRect(0, 0, width, height);
  }
  function cardOnSurface(display, title, mode, amount = 1) {
    const { image, context, texture } = display;
    const { width, height } = image;
    paperBackdrop(context, width, height);
    const inset = width * .078;
    const face = width - 2 * inset;
    context.fillStyle = '#2f3331';
    context.font = '620 ' + Math.round(width * .069) + 'px system-ui';
    context.fillText(title, inset, height * .11, face);
    context.fillStyle = '#5e625e';
    context.font = '500 ' + Math.round(width * .033) + 'px system-ui';
    context.fillText('COLOR E-INK DISPLAY', inset, height * .151);
    context.fillStyle = '#9a9a92';
    context.fillRect(inset, height * .179, face, 2.5);
    const y = height * .252;
    const h = face * .625;
    const draw = (picture) => {
      if (picture.naturalWidth) context.drawImage(picture, inset, y, face, h);
    };
    if (mode === 'compare') {
      draw(panelModel);
      context.save();
      context.beginPath();
      context.rect(inset, y, amount * face, h);
      context.clip();
      draw(panelSource);
      context.restore();
    } else if (mode === 'partial') {
      if (panelModel.naturalWidth) {
        context.filter = 'grayscale(1)';
        draw(panelModel);
        context.filter = 'none';
      }
      const region = inset + (face - face * .26) * amount;
      context.save();
      context.beginPath();
      context.rect(region, y, face * .26, h);
      context.clip();
      if (panelModel.naturalWidth) draw(panelModel);
      context.restore();
    } else if (mode === 'mono' || mode === 'gray') {
      const n = mode === 'gray' ? 4 : 24;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < (mode === 'gray' ? 1 : 13); j++) {
          const sample = mode === 'gray'
            ? ['#242a28', '#686b65', '#a2a39c', '#dedfd4'][i]
            : ((i < 8 ? i : i < 16 ? j : i + j) % 2 ? '#242822' : '#e8eadf');
          context.fillStyle = sample;
          context.fillRect(inset + i * face / n, y + j * h / 13, face / n + 1, mode === 'gray' ? h : h / 13 + 1);
        }
      }
    } else if (mode === 'startup') {
      context.fillStyle = '#8d9690';
      context.fillRect(inset, y, face, h);
      context.fillStyle = '#edeee6';
      context.fillRect(inset, y, face * amount, h);
    } else {
      draw(panelModel);
    }
    if (amount < 1 && ['color', 'mono', 'gray'].includes(mode)) {
      const firstUndrawnRow = y + h * amount;
      const cover = context.createLinearGradient(0, firstUndrawnRow, 0, firstUndrawnRow + 14);
      cover.addColorStop(0, 'rgba(192,200,190,.44)');
      cover.addColorStop(1, '#a5aea3');
      context.fillStyle = cover;
      context.fillRect(inset, firstUndrawnRow, face, h * (1 - amount));
    }
    context.fillStyle = '#5e625e';
    context.font = '450 ' + Math.round(width * .028) + 'px system-ui';
    context.fillText(mode === 'compare' ? 'Source image and modeled output' : 'Illustrative display sample', inset, y + h + height * .055, face);
    // Calibration chart stays on the cutaway's e-ink sample. The lower half
    // carries ink patches, a neutral ramp and a fine line registration test.
    if (title === 'Color e-ink' && mode === 'color') {
      context.save();
      context.translate(inset,height*.66);
      context.scale(face,face);
      context.fillStyle='#343835';
      context.font='600 .043px system-ui';
      context.fillText('PIGMENT SAMPLES',0,0);
      ['#47797a','#a25b66','#cfac42','#faf7ea'].forEach((ink,i)=>{
        const x=.254*i;
        context.fillStyle=ink;
        context.fillRect(x,.045,.232,.24);
        context.fillStyle=i===3?'#45463f':'#fffdf2';
        context.font='700 .055px system-ui';
        context.fillText('CMYW'[i],x+.02,.25);
      });
      for(let i=0;i<12;i++) {
        const v=38+i*17;
        context.fillStyle='rgb('+v+','+v+','+v+')';
        context.fillRect(i/12,.32,.081,.11);
      }
      context.fillStyle='#353934';
      for(let i=0;i<72;i++) context.fillRect(i/72,.49,.002+i*.0001,.08);
      context.restore();
    }
    texture.needsUpdate = true;
  }

  // Pigment film texture: hex-packed microcapsules, each holding a mix of
  // white and coloured pigment, seen from above.
  let capsules;
  function capsuleTexture() {
    if (capsules) return capsules;
    capsules = makeTexture(384, 1728, (c, w, h) => {
      c.fillStyle = '#2c2b2e';
      c.fillRect(0, 0, w, h);
      let seed = 71;
      const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const r = 7, dx = r * 2.05, dy = r * 1.78;
      const tints = ['#e3ded1', '#7f9ea3', '#a07f8a', '#c2ad80'];
      for (let row = 0, y = r; y < h + r; row++, y += dy) {
        for (let x = row % 2 ? r * 2.05 : r; x < w + r; x += dx) {
          const g = c.createRadialGradient(x - r * .3, y - r * .3, 1, x, y, r);
          g.addColorStop(0, '#f2efe6');
          g.addColorStop(.55, tints[Math.floor(rand() * 4)]);
          g.addColorStop(1, '#3a393c');
          c.fillStyle = g;
          c.beginPath();
          c.arc(x + (rand() - .5) * 1.4, y + (rand() - .5) * 1.4, r * (.86 + rand() * .14), 0, 6.283);
          c.fill();
        }
      }
    });
    return capsules;
  }

  // The display as a real laminate: electrode backplane, pigment film,
  // front light and cover glass lift off the tablet on two guide pins.
  function displayStack(parent) {
    const surface = product(parent, true);
    const kit = window.paperProKit(tools);
    const x = 1.356;
    const W = 1.207, L = surface.depth;
    const sheets = [];
    let pixel;
    let pixelWell;
    const coverGlass = glass(real(0x82c7d2), .22);
    const cutEdge = new T.MeshStandardMaterial({color:0x56838e,metalness:.31,roughness:.24,
      transparent:true,opacity:.82,depthWrite:false});
    const guideEdge = new T.MeshStandardMaterial({color:0xe8b36c,metalness:.52,roughness:.33,
      transparent:true,opacity:.85,depthWrite:false});
    const sleeve = metal(real(0xc8b383), .34);
    const carriers = [];
    const lightGuide = glass(real(0xe9f3f0), .2);
    const sampleX = .04;
    const sampleZ = 1.42;
    const stackLabels = [
      { point: [2.89, .38, 1.26], text: 'Electrode backplane' },
      { point: [2.89, 1.12, 1.24], text: 'Pigment film' },
      { point: [2.89, 1.82, 1.21], text: 'Viewing surface' }
    ];
    const labelled = [0, 1, 3];
    const film = capsuleTexture();
    const filmMaterial = new T.MeshStandardMaterial({ map: film.texture, bumpMap: film.texture, bumpScale: .012, roughness: .55, metalness: 0 });
    for (let i = 0; i < 4; i++) {
      const sheet = group(surface.device, [x, 0, -.04]);
      sheets.push(sheet);
      // Each layer travels on two bronze bushings. The slots allow a slight
      // lateral stagger while the guide posts stay fixed to the case.
      const carriage = group(sheet);
      carriers.push(carriage);
      for (const side of [-1,1]) {
        const z = side*(L/2+.07);
        disk(carriage,.053,.063,sleeve,[0,.018,z],32);
        box(carriage,[.082,.027,.092],sleeve,[0,.013,side*L/2]);
      }
      if (i === 0) {
        plate(sheet, W, L, .05, .03, polymer(real(0x223033), .45), [0, 0, 0], .011);
        plane(sheet, W - .075, L - .11, decal(traceTexture(640, 1800, 242, 0)), [0, .064, 0]);
        const contact = metal(real(0xe3b667), .32);
        // Driver packages and their solder lands on the backplane.
        const packageBody=polymer(real(0x142327),.54);
        for (let n=0; n<4; n++) {
          const z=(n-1.5)*1.12;
          plate(sheet,.15,.73,.022,.016,packageBody,[-.45,.067,z],.004);
          box(sheet,[.018,.013,.66],contact,[-.348,.073,z]);
        }
        for (let pin = 0; pin < 26; pin++) box(sheet, [.019, .009, .088], contact, [(pin - 12.5) * .038, .066, L / 2 - .07]);
      } else if (i === 1) {
        plate(sheet, W, L, .04, .03, polymer(real(0x3a393d), .6), [0, 0, 0], .011);
        plane(sheet, W - .02, L - .02, filmMaterial, [0, .053, 0]);
        pixel = group(sheet, [sampleX, .056, sampleZ]);
        pixelWell = group(pixel, [0, -.002, 0]);
        const edge = metal(real(0xe0b47a), .3);
        for (const side of [-1, 1]) {
          box(pixelWell, [.008, .008, .1], edge, [side * .069, 0, 0]);
          box(pixelWell, [.146, .008, .008], edge, [0, 0, side * .05]);
        }
      } else if (i === 2) {
        plate(sheet, W, L, .02, .03, [lightGuide, guideEdge], [0, 0, 0], .008);
        box(sheet, [W * .94, .036, .05], metal(real(0x2c2d30), .4), [0, .012, -L / 2 + .03]);
        for (let led = 0; led < 9; led++) bead(sheet, .014, ink(real(0xfff4dc)), [(led - 4) * .125, .03, -L / 2 + .06]);
      } else {
        plate(sheet, W, L, .03, .03, [coverGlass, cutEdge], [0, 0, 0], .01);
        const border = metal(0xbac8c6, .53);
        for (const side of [-1, 1]) rod(sheet, [side * .586, .04, -L / 2 + .02], [side * .586, .04, L / 2 - .02], .009, border);
      }
    }
    // Registration pins the layers ride up on.
    const pins = group(surface.device, [x, .06, -.04]);
    for (const z of [-L / 2 - .07, L / 2 + .07]) {
      rod(pins, [0, 0, z], [0, 2.5, z], .018, kit.steel);
      disk(pins, .064, .03, kit.anodised, [0, .01, z], 32);
      disk(pins, .046, .046, sleeve, [0, 2.50, z], 32);
      disk(pins, .024, .008, kit.anodised, [0, 2.526, z], 24);
    }
    const lift = kit.control(parent, [2.42, .1, 2.2], [2.42, 2.25, 2.2], { radius: .075, posts: -.11 });
    const meter = kit.readout(parent, [2.95, -.04, 2.15], .9, .3, { tilt: 1.2, yaw: -.45 });
    const rangeName = (window.researchChapters?.paper || []).find(c => c.id === 'stack')?.range || '';
    shadow(parent, 6.9, 6.8, [-.2, -.25, .08]);
    let imageReady = false;
    return {
      ports: { pixel },
      details: { pixel: { anchor: pixel, scale: .0268 } },
      section(amount) {
        cutEdge.opacity = guideEdge.opacity = mix(.82,.03,amount);
        coverGlass.opacity = mix(.24, .015, amount);
        lightGuide.opacity = mix(.2, .03, amount);
      },
      part: pixelWell,
      shot: { yaw: .83, pitch: .6, minPitch: .3, scale: 5.93, width: 7.3, target: [.35, 1.0, .29], phoneWidth: 7.9 },
      grasp({ amount }) {
        return { point: [2.42, mix(.1, 2.25, amount), 2.2], from: [2.42, .1, 2.2], to: [2.42, 2.25, 2.2] };
      },
      update({ amount }) {
        const heights = [.3, 1.0, 1.65, 2.25];
        sheets.forEach((sheet, i) => {
          const s = smooth(amount * 1.25 - i * .08);
          // The collapsed stack still exposes the pigment surface.
          sheet.position.y = .072 + i * .055 + heights[i] * s;
          sheet.position.x = x + i * .086 * s;
          carriers[i].position.x = x - sheet.position.x;
        });
        labelled.forEach((layer, k) => { stackLabels[k].point[1] = sheets[layer].position.y + .13; });
        pins.scale.y = (sheets[3].position.y + .042) / 2.5;
        lift.set(amount);
        meter.set([rangeName], { bar: amount });
        if (!imageReady || !surface.display.texture.userData.hasCard) {
          imageReady = true;
          surface.display.texture.userData.hasCard = Boolean(panelModel.naturalWidth);
          cardOnSurface(surface.display, 'Color e-ink', 'color');
        }
        return amount < .30 ? [] : stackLabels;
      }
    };
  }


  // The tablet on its stand. First draws run along a dock rail with a lit
  // progress light pipe; the colour test puts a physical split bar across
  // the card; the partial redraw is an aluminium region frame on the glass.
  function drawingStation(parent, compare) {
    const surface = product(parent, false);
    const kit = window.paperProKit(tools);
    const holder = group(parent, [0, -.23, 0]);
    plate(holder, 5.0, 6.6, .29, .18, metal(real(0x34363a), .45), [0, -.37, 0], .05);
    plate(holder, 4.34, 5.98, .17, .12, polymer(real(0x1d1e21), .95), [0, -.09, 0], .02);
    shadow(parent, 8.5, 7.4, [0, -.51, .17]);
    const chapters = window.researchChapters?.paper || [];
    const outcome = chapters.find(c => c.id === 'compare')?.outcome;
    const captions = [
      ['Startup clear', 'startup'], ['Mono patterns', 'mono'],
      ['PEN color', 'color'], ['FAST color', 'color'], ['STANDARD color', 'color'],
      ['Partial redraw', 'partial'], ['Two verified grays', 'gray']
    ];
    const Wd = surface.width - .015, Dd = surface.depth - .025;
    const sx = fx => (fx - .5) * Wd;
    const sz = fy => -.04 + (fy - .5) * Dd;
    const imageTop = sz(.252), imageBottom = sz(.252 + .844 * .625 * 2040 / 2688);
    const knobZ = imageBottom + .13;
    const alu = metal(real(0xc9cbcf), .2);
    let dock, region, split, pipe;
    if (!compare) {
      dock = kit.control(parent, [2.3, -.1, -2.48], [2.3, -.1, 2.45], { radius: .075, posts: -.25 });
      box(parent, [.07, .03, 5.1], polymer(real(0x0f1012), .5), [2.48, -.24, 0]);
      pipe = box(parent, [.05, .03, 1], kit.lit(0xffd9a8), [2.48, -.215, 0]);
      region = group(surface.device, [0, .118, 0]);
      const rw = .844 * .26 * Wd, rd = imageBottom - imageTop;
      for (const s of [-1, 1]) {
        box(region, [.03, .02, rd + .03], alu, [s * rw / 2, 0, (imageTop + imageBottom) / 2]);
        box(region, [rw + .03, .02, .03], alu, [0, 0, s < 0 ? imageTop : imageBottom]);
      }
      const regionKnob = kit.knob(region, .06, .12);
      regionKnob.position.set(0, .05, knobZ);
    } else {
      split = group(surface.device, [0, .118, 0]);
      box(split, [.035, .022, imageBottom - imageTop + .06], alu, [0, 0, (imageTop + imageBottom) / 2]);
      const splitKnob = kit.knob(split, .07, .13);
      splitKnob.position.set(0, .05, knobZ);
    }
    const screen = kit.readout(parent, [0, -.24, 3.12], 2.0, .32, { tilt: 1.2 });
    const sweep = group(surface.device, [0, .153, 0]);
    rod(sweep, [-1.94, 0, 0], [1.94, 0, 0], .01, ink(real(0xfff2dc)));
    for (const side of [-1, 1]) {
      disk(sweep, .06, .03, metal(copper), [side * 1.94, 0, 0], 22);
    }
    let lastPrint = '';
    const regionX = amount => sx(.078 + (.844 - .844 * .26) * amount + .844 * .13);
    const splitX = amount => sx(.078 + .844 * amount);
    return {
      part: { object: surface.screen, anchor: [0, .40, 0] },
      shotStyle: compare ? undefined : 'overhead',
      shot: compare
        ? { yaw: -.42, pitch: .92, minPitch: .5, scale: 6.0, width: 5.6, phoneWidth: 6.62, target: [0, .06, -.25] }
        : { yaw: .37, pitch: 1.03, scale: 6.45, width: 6.25, phoneWidth: 6.62, target: [.02, .06, .02] },
      grasp({ amount, variant }) {
        if (compare || variant === 5) {
          const at = compare ? splitX : regionX;
          return { point: [at(amount), .17, knobZ], from: [at(0), .17, knobZ], to: [at(1), .17, knobZ] };
        }
        return { point: [2.3, -.1, mix(-2.48, 2.45, amount)], from: [2.3, -.1, -2.48], to: [2.3, -.1, 2.45] };
      },
      update({ amount, variant }) {
        const [name, mode] = compare ? ['Color test card', 'compare'] : captions[variant];
        const key = [mode, name, amount, panelSource.complete, panelModel.complete].join(':');
        if (key !== lastPrint) {
          lastPrint = key;
          cardOnSurface(surface.display, name, mode, amount);
        }
        if (compare) {
          split.position.x = splitX(amount);
          screen.set([outcome ? outcome(amount) : ''], { bar: amount });
        } else {
          const partial = variant === 5;
          region.visible = partial;
          region.position.x = regionX(amount);
          dock.set(partial ? 0 : amount);
          pipe.scale.z = Math.max(.001, (partial ? 0 : amount) * 4.93);
          pipe.position.z = -2.48 + pipe.scale.z / 2;
          screen.set([name], { bar: amount });
        }
        sweep.visible = !compare && ((variant !== 5 && amount < .99) || variant === 0);
        sweep.position.z = mix(-2.57, 2.46, amount);
        return compare ? [
          annotation([-2.31, .44, -.86], 'Original', 'light'),
          annotation([2.28, .42, -.86], 'Modeled output', 'light')
        ] : [
          annotation([2.4, .3, -2.2], 'Test playback', 'light')
        ];
      }
    };
  }

  return {
    ...window.paperProDiagrams(tools),
    stack: displayStack,
    draw: parent => drawingStation(parent, false),
    compare: parent => drawingStation(parent, true)
  };
};
