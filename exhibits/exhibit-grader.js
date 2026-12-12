window.researchScenes.grader = function graderScenes(t) {
  'use strict';

  const { T, group, shot, grip, move, tag, archPath, plate, plane, box, polymer, glass, metal, ink, bead, rod,
    disk, screen, tablet, fluidTexture, decal, clamp, smooth, mix, ochre } = t;

  // Pass 2 (Dec 6): every chapter is staged on a leather desk pad with real
  // objects — the tablet, paper with fibre, a glass feedback film, a red pen,
  // a rubber stamp, wire trays and monitors. One knurled slider with a lit
  // amber readout sits on every desk where the drag handle runs.
  const P = t.product;
  const FLOOR = -.405;           // top of the desk pad in model space
  const CY = FLOOR + .135;       // height of the slider knob axis
  const HAND = '"Bradley Hand","Segoe Print","Comic Sans MS",cursive';
  const RED = '#b0202e';
  const cache = {};
  const once = (key, make) => cache[key] || (cache[key] = make());
  const graphiteInk = 0x383b37;

  function seeded(seed) {
    let s = seed;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  function fibre() {
    return once('fibre', () => {
      const rnd = seeded(7);
      const art = t.makeTexture(256, 256, (c, w, h) => {
        c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 2400; i++) {
          const x = rnd() * w, y = rnd() * h, l = 2 + rnd() * 9, a = rnd() * Math.PI;
          c.strokeStyle = rnd() < .5 ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.22)';
          c.lineWidth = .6 + rnd();
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
        }
      });
      art.texture.wrapS = art.texture.wrapT = T.RepeatWrapping;
      art.texture.colorSpace = T.NoColorSpace;
      art.texture.repeat.set(3, 3);
      return art.texture;
    });
  }
  function paperGround(c, w, h, tone = '#f7f2e6') {
    c.fillStyle = tone; c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w * .45, h * .4, w * .1, w * .5, h * .5, w * .8);
    g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(120,100,70,.10)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const rnd = seeded(w * 31 + h);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = rnd() < .6 ? 'rgba(110,90,60,.07)' : 'rgba(255,255,255,.3)';
      c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, .6);
    }
  }
  // A real sheet: fibre bump, a slight curl at the edges, a paper edge under
  // it, and a canvas that can be repainted over a cached printed base.
  function sheet(parent, p, w, d, draw, { px = 640, curl = .022, tone } = {}) {
    const node = group(parent, p);
    const H = Math.round(px * d / w);
    const base = document.createElement('canvas'); base.width = px; base.height = H;
    const bc = base.getContext('2d');
    paperGround(bc, px, H, tone);
    if (draw) { bc.save(); draw(bc, px, H); bc.restore(); }
    const art = t.makeTexture(px, H, c => c.drawImage(base, 0, 0));
    const geo = new T.PlaneGeometry(w, d, 14, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / w * 2, y = pos.getY(i) / d * 2;
      pos.setZ(i, curl * (Math.pow(Math.abs(x), 4) * .7 + Math.pow(Math.max(0, -y), 3) * .5));
    }
    geo.computeVertexNormals();
    const stock = new T.MeshStandardMaterial({ map: art.texture, roughness: .9, metalness: 0,
      bumpMap: fibre(), bumpScale: .9, side: T.DoubleSide, envMapIntensity: .55 });
    const face = t.mesh(node, geo, stock, 0, .006, 0);
    face.rotation.x = -Math.PI / 2;
    const edge = plate(node, w * .996, d * .996, .004, .004, once('paperEdge', () => polymer(P(0xe2dccf), .95)), [0, -.0005, 0], .001);
    edge.castShadow = false;
    function paint(fn) {
      const c = art.context;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(base, 0, 0);
      if (fn) { c.save(); fn(c, px, H); c.restore(); }
      art.texture.needsUpdate = true;
    }
    // sheet-local [x,z] -> canvas pixels, and back
    const toPx = (x, z) => [(x / w + .5) * px, (z / d + .5) * H];
    return { node, face, geo, paint, toPx, px, H, w, d };
  }
  // A transparent ink layer that follows a sheet's curl.
  function inkFilm(target, draw, px = 512) {
    const H = Math.round(px * target.d / target.w);
    const art = t.makeTexture(px, H, draw);
    const film = t.mesh(target.node, target.geo, decal(art.texture, { transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2 }), 0, .0075, 0);
    film.rotation.x = -Math.PI / 2;
    film.castShadow = false;
    film.userData.art = art;
    return film;
  }
  function handwrite(c, text, x, y, size, color = '#3d3b37', angle = -.02) {
    c.save(); c.translate(x, y); c.rotate(angle);
    c.fillStyle = color; c.font = size + 'px ' + HAND; c.fillText(text, 0, 0);
    c.restore();
  }
  function printed(c, text, x, y, size, color = '#5c6358', weight = 600) {
    c.fillStyle = color; c.font = weight + ' ' + size + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
    c.fillText(text, x, y);
  }
  function ruled(c, w, h, top, step, margin = true) {
    c.strokeStyle = 'rgba(110,150,175,.45)'; c.lineWidth = 1.4;
    for (let y = top; y < h - 10; y += step) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    if (margin) { c.strokeStyle = 'rgba(200,90,90,.5)'; c.beginPath(); c.moveTo(w * .1, 0); c.lineTo(w * .1, h); c.stroke(); }
  }

  // Leather desk pad with a stitched edge; replaces the glass tray.
  function desk(parent, w, d, x = 0, z = 0) {
    const leather = once('leather',() => polymer(P(0x52291e),.79));
    const welt = once('welt',() => polymer(P(0x281712),.9));
    plate(parent,w+.02,d+.02,.048,.145,welt,[x,FLOOR-.084,z],.016);
    plate(parent,w,d,.032,.14,leather,[x,FLOOR-.051,z],.019);
    const seamArt = once('seam/'+w+'/'+d,()=>t.makeTexture(1152,Math.round(1152*d/w),(c,W,H)=>{
      c.beginPath(); c.roundRect(20,20,W-40,H-40,18);
      c.lineWidth=8; c.strokeStyle='#180e0b80'; c.stroke();
      c.lineWidth=2.2; c.setLineDash([8,6]); c.lineCap='round';
      c.strokeStyle='#ebc290cc'; c.stroke();
      c.setLineDash([]); c.strokeStyle='#d6895d88'; c.lineWidth=1.6;
      c.beginPath();c.roundRect(31,31,W-62,H-62,12);c.stroke();
    }).texture);
    const seam = plane(parent,w,d,decal(seamArt,{transparent:true,depthWrite:false}),[x,FLOOR+.002,z]);
    seam.castShadow = false;
  }

  function knurl() {
    return once('knurl', () => {
      const art = t.makeTexture(128, 16, (c, w, h) => {
        c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 4) { c.fillStyle = '#ffffff'; c.fillRect(x, 0, 2, h); }
      });
      art.texture.wrapS = art.texture.wrapT = T.RepeatWrapping;
      art.texture.colorSpace = T.NoColorSpace;
      art.texture.repeat.set(5, 1);
      return new T.MeshStandardMaterial({ color: 0xb9bbbf, metalness: .92, roughness: .34,
        bumpMap: art.texture, bumpScale: 2.5 });
    });
  }
  // The on-device control: a machined rail with a knurled knob riding the
  // drag segment, and a lit LCD that repeats the chapter's own words.
  function control(parent, from, to) {
    const a = new T.Vector3(...from), b = new T.Vector3(...to);
    const L = a.distanceTo(b);
    const root = group(parent, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2]);
    root.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
    const body = metal(P(0x303135), .4);
    plate(root, L + .46, .36, .07, .07, body, [0, -.113, 0], .022);
    box(root, [L + .06, .012, .05], polymer(P(0x080809), .9), [0, -.018, 0]);
    const ticks = t.makeTexture(512, 32, (c, w, h) => {
      c.fillStyle = 'rgba(225,220,210,.8)';
      for (let i = 0; i <= 20; i++) { const x = 6 + i * (w - 12) / 20; c.fillRect(x - 1, 0, 2, i % 5 ? h * .45 : h); }
    });
    const scale = plane(root, L, .07, decal(ticks.texture, { transparent: true, depthWrite: false, opacity: .7 }), [0, -.0195, .11]);
    scale.castShadow = false;
    const knob = group(root, [-L / 2, 0, 0]);
    disk(knob, .026, .07, metal(P(0x9a9ca0), .3), [0, -.05, 0], 24);
    t.mesh(knob, new T.CylinderGeometry(.088, .088, .12, 48), knurl(), 0, .02, 0);
    disk(knob, .082, .022, metal(P(0xdadbde), .18), [0, .088, 0], 48);
    box(knob, [.05, .006, .016], ink(0xd2533c), [.035, .1, 0]);
    const pod = group(root, [0, -.02, -.39]);
    pod.rotation.x = .55;
    const pw = Math.min(L, 1.7);
    plate(pod, pw + .1, .44, .07, .045, body, [0, -.088, 0], .018);
    plate(pod, pw - .02, .36, .012, .03, polymer(P(0x0a0a0b), .5), [0, -.002, 0], .004);
    const lcd = t.makeTexture(720, 180, null);
    const material = t.display(lcd.texture, 'lcd');
    material.color.set(0x000000); material.emissive = new T.Color(0xffffff); material.emissiveMap = lcd.texture;
    material.emissiveIntensity = .9; material.toneMapped = false;
    const panel = plane(pod, pw - .1, .3, material, [0, .0165, 0]);
    panel.castShadow = false;
    let shown;
    function fit(c, text, weight, size, max) {
      do { c.font = weight + ' ' + size + 'px "SF Mono", Menlo, Consolas, monospace'; size -= 2; }
      while (c.measureText(text).width > max && size > 14);
    }
    function readout(top, bottom) {
      const key = top + '|' + bottom;
      if (key === shown) return;
      shown = key;
      const c = lcd.context, w = 720, h = 180;
      // Pass 3: saturated amber. The AgX output pass pulls bright warm tones
      // toward tan, so the source is a deeper orange than the target look.
      c.fillStyle = '#0b0602'; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,120,0,.06)';
      for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 2);
      c.shadowColor = '#ff6a00'; c.shadowBlur = 16; c.fillStyle = '#ff9a12';
      fit(c, top, 600, 58, w - 48); c.fillText(top, 24, 74);
      c.fillStyle = '#ff8200';
      fit(c, bottom, 500, 34, w - 48); c.fillText(bottom, 24, 140);
      c.shadowBlur = 0;
      lcd.texture.needsUpdate = true;
    }
    return {
      set(amount, top, bottom) {
        knob.position.x = -L / 2 + L * clamp(amount);
        knob.rotation.y = amount * Math.PI * 3;
        readout(top, bottom);
      }
    };
  }

  // A red felt-tip at a natural writing angle; the group origin is the nib.
  function redPen(parent, p, lean = .62, yaw = .6) {
    const root = group(parent, p);
    root.rotation.y = yaw;
    const body = group(root);
    body.rotation.z = -lean;
    const red = polymer(P(0xb3222d), .32), grey = polymer(P(0x8d8f93), .45);
    t.mesh(body, new T.CylinderGeometry(.045, .012, .12, 24), polymer(P(0x7e1720), .8), 0, .06, 0);
    t.mesh(body, new T.CylinderGeometry(.072, .046, .16, 32), grey, 0, .2, 0);
    t.mesh(body, new T.CylinderGeometry(.078, .074, .36, 40), polymer(P(0x26272a), .9), 0, .46, 0);
    t.mesh(body, new T.CylinderGeometry(.08, .08, .92, 40), red, 0, 1.1, 0);
    disk(body, .082, .05, red, [0, 1.58, 0], 40);
    box(body, [.022, .5, .03], metal(P(0xc9cacd), .22), [.088, 1.28, 0]);
    const contact = t.shadow(root, .9, .26, [.42, .003, 0]);
    contact.castShadow = false;
    return { root, body, contact };
  }

  function monitor(parent, p, sw, sh, px = 768) {
    const root = group(parent, p);
    const alu = metal(P(0x8e9095), .34);
    plate(root, .9, .6, .04, .1, alu, [0, .015, 0], .015);
    box(root, [.16, sh * .62, .06], alu, [0, .04 + sh * .31, -.12]);
    const head = group(root, [0, .1 + sh * .62, -.05]);
    plate(head, sw + .1, sh + .1, .07, .06, metal(P(0x2c2d30), .4), [0, 0, -.09], .02).rotation.x = Math.PI / 2;
    const art = t.makeTexture(px, Math.round(px * sh / sw), null);
    const surface = plane(head, sw, sh, t.display(art.texture, 'oled'), [0, 0, .006], true);
    surface.castShadow = false;
    return { root, head, art, surface };
  }

  function tray(parent, p, w, d, stack = 0) {
    const root = group(parent, p);
    const steel = metal(P(0x45474c), .38);
    plate(root, w, d, .03, .03, steel, [0, .008, 0], .008);
    for (const s of [-1, 1]) {
      box(root, [.025, .16, d], steel, [s * w / 2, .09, 0]);
      box(root, [w, .16, .025], steel, [0, .09, s * d / 2]);
    }
    for (let i = 0; i < stack; i++)
      plate(root, w * .86, d * .9, .008, .005, polymer(P(i % 2 ? 0xf1ece0 : 0xe8e2d4), .95), [.01 * (i % 3), .05 + i * .011, 0], .001);
    return root;
  }

  function words(display) {
    screen(display, (c,w,h) => {
      c.fillStyle='#244041'; c.fillRect(34,46,10,76);
      t.label(c,66,73,'ALGEBRA PRACTICE',29,'#1a3839',720);
      t.label(c,66,117,'Find x. Show your work.',26,'#3a4546',550);
      c.strokeStyle='#90a4ad'; c.lineWidth=1.8;
      for(let y=166;y<h-28;y+=87){c.beginPath();c.moveTo(32,y);c.lineTo(w-32,y);c.stroke();}
      c.strokeStyle='#be796a';c.beginPath();c.moveTo(79,165);c.lineTo(79,h-44);c.stroke();
      c.fillStyle='#172432'; c.font='600 72px '+HAND;
      c.fillText('3x + 2 = 14',107,315,450);
      c.fillText('3x = 12',113,486,386);
      c.fillText('x =',140,661,120);
      c.fillText('6',292,661);
      c.lineWidth=4;c.strokeStyle='#335156';
      c.beginPath();c.roundRect(105,577,293,119,12);c.stroke();
    },['#f8f4eb','#ebe7db']);
  }
  function feedbackInk(c,w,h) {
    c.save();c.scale(w/624,h/882);
    c.strokeStyle=c.fillStyle=RED;c.lineWidth=10;c.lineCap='round';
    c.beginPath();c.moveTo(282,675);c.lineTo(349,596);c.stroke();
    c.font='bold italic 83px Georgia'; c.fillText('4',366,604);
    c.font='600 39px '+HAND;c.fillText('Divide both sides by 3.',61,787,513);
    c.lineWidth=6;c.beginPath();c.moveTo(446,446);c.lineTo(466,470);c.lineTo(511,400);c.stroke();
    c.restore();
  }
  function pen(parent,p,scale=1) {
    const stylus=group(parent,p);stylus.scale.setScalar(scale);
    const rubber=polymer(0x273432,.77);
    const tip=t.mesh(stylus,new T.ConeGeometry(.043,.25,48),metal(0x3d4643),0,.12,0);
    tip.rotation.x=Math.PI;
    disk(stylus,.062,.95,rubber,[0,.70,0],36);
    const trim=metal(0x938490,.42);
    disk(stylus,.064,.037,trim,[0,.26,0],30);
    for(let r=0;r<8;r++) disk(stylus,.063,.008,rubber,[0,.29+r*.023,0],32);
    disk(stylus,.061,.015,trim,[0,1.12,0],28);
    disk(stylus,.049,.21,polymer(0x687a70),[0,1.24,0],20);
    return stylus;
  }
  function placer(parent) {
    const v = new T.Vector3();
    return (node, local) => {
      node.updateWorldMatrix(true, false); parent.updateWorldMatrix(true, false);
      v.set(...local); node.localToWorld(v); parent.worldToLocal(v);
      return [v.x, v.y, v.z];
    };
  }

  // 01 — the feedback is a glass film hinged at the tablet's front edge.
  // At 0 it lies flush with its red ink on the page; at 1 it is lifted
  // clear and tilted to the viewer, leaving the student's graphite below.
  function overlay(parent) {
    const at = placer(parent);
    desk(parent, 8.3, 5.3, .3, 0);
    const { device, display, surface } = tablet(parent, [-.55, FLOOR + .088, -.2], 3.13, 4.16, 0);
    device.rotation.y = -.17;
    words(display);
    const student = group(device, [-.42,.124,.55]);
    const snapshot = group(student);
    snapshot.visible = false;
    plate(snapshot,2.80,3.66,.025,.08,polymer(t.cream),[0,0,0],.008);
    plane(snapshot,2.77,3.62,decal(display.texture),[0,.038,0]);

    const W = 2.78, D = 3.66;
    const art = fluidTexture(1000, 1310, 1.6);
    screen(art, (c, w, h) => { c.clearRect(0, 0, w, h); feedbackInk(c, w, h); });
    const shade = plane(device, W, D, new T.MeshBasicMaterial({ map: art.texture, color: 0x000000,
      transparent: true, depthWrite: false, opacity: .3 }), [0, .0795, -.016]);
    shade.castShadow = false;
    const hinge = group(device, [0, .086, -.016 + D / 2]);
    const film = group(hinge, [0, 0, -D / 2]);
    const sheen = glass(P(0xbfe4f0), .09);
    const edge = metal(P(0x87adb4),.32);
    for (const side of [-1,1]) {
      box(film,[.012,.018,D-.075],edge,[side*(W/2-.004),.005,0]);
      rod(hinge,[side*1.03,0,0],[side*1.22,0,0],.033,metal(P(0xc8a36b),.34));
    }
    box(film,[W-.075,.018,.014],edge,[0,.005,-D/2]);
    plate(film, W, D, .012, .05, sheen, [0, 0, 0], .004);
    plane(film, W, D, decal(art.texture, { transparent: true, depthWrite: false, side: T.DoubleSide }), [0, .018, 0]).castShadow = false;
    // a printed pull tab on the free edge
    plate(film, .5, .26, .014, .05, polymer(P(0xb3222d), .5), [W * .3, 0, -D / 2 - .1], .004);
    const pull = t.makeTexture(288,112,(c,w,h)=>{
      c.fillStyle='#fff3e6';c.textAlign='center';c.font='bold 75px system-ui';c.fillText('LIFT',w/2,h*.78);
    });
    plane(film,.4,.174,decal(pull.texture,{transparent:true,depthWrite:false}),[W*.3,.021,-D/2-.1]);
    const tip = group(film, [W * .42, .02, -D * .35]);
    rod(hinge, [-W / 2 + .06, 0, 0], [W / 2 - .06, 0, 0], .014, metal(P(0xb4b6ba), .25));

    // The stylus and the feedback pen sit together in a two-channel tray.
    const tray=group(parent,[2.64,FLOOR+.014,-.64]);tray.rotation.y=-.15;
    plate(tray,.87,2.58,.038,.12,metal(P(0x9d784e),.43),[0,0,0],.014);
    plate(tray,.804,2.51,.02,.1,polymer(P(0x20191a),.88),[0,.045,0],.007);
    for(const x of [-.33,0,.33])rod(tray,[x,.087,-1.07],[x,.087,1.07],.019,metal(P(0xb8915a),.36));
    const stylus=pen(tray,[-.17,.155,.96],1.37);
    stylus.rotation.x=-Math.PI/2;
    const red=redPen(tray,[.17,.168,.96],0,0);
    red.root.rotation.x=-Math.PI/2;red.root.scale.setScalar(1.18);
    red.contact.visible=false;
    const ends = [[2.1, CY, 1.85], [3.75, CY, 1.85]];
    const knob = control(parent, ...ends);
    const outcome = v => v < .25 ? 'Original and feedback are aligned.' : v < .87 ? 'Only the red notes move.' : 'Student ink is untouched. The original still reads x = 6.';
    return {
      ports: { student },
      carry: { student: () => ({ node: snapshot, width: 3.66 }) },
      part: surface,
      shot: { ...shot([.42, .18, .05], 7.45, 5.49, .22, .68), minPitch: .25, phoneWidth: 8.8 },
      grasp: ({ amount }) => grip(...ends, amount),
      update({ amount }) {
        const v = smooth(amount);
        // The lift follows a shallow arc toward the reader so the red
        // correction clears the preceding equation instead of crossing it out.
        hinge.position.set(.40*v, .086+.30*v, D/2-.016+.43*v);
        hinge.rotation.x = .22 * v;
        shade.position.z = -.016;
        shade.material.opacity = .22 * (1 - v);
        knob.set(amount, 'AI Feedback layer', outcome(amount));
        return [tag(at(tip, [0, .05, 0]), 'AI Feedback layer', 'light'),
          tag(at(device, [-.9, .1, 1.4]), 'Original ink')];
      }
    };
  }

  // 02 — a pinned swatch-fan of 24 notebook pages beside the tablet. Tapping
  // Grade fans the selected pages out; each graded page takes a red tick.
  function batch(parent) {
    const at = placer(parent);
    desk(parent, 8.8, 5.6, 0, .2);
    const pivot = [-3.3, FLOOR, .5];
    const pages = [];
    const tick = once('tick', () => t.makeTexture(256, 256, c => {
      c.strokeStyle = RED; c.lineWidth = 16; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(48, 140); c.lineTo(102, 196); c.quadraticCurveTo(160, 92, 218, 52); c.stroke();
    }));
    const tickMat = decal(tick.texture, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    const tabMat = polymer(P(0xe08a2e), .55);
    const pw = 1.55, pd = 2.1;
    for (let i = 0; i < 24; i++) {
      const arm = group(parent, [pivot[0], pivot[1] + .012 + (23 - i) * .0085, pivot[2]]);
      const page = sheet(arm, [pw / 2 - .13, 0, -pd / 2 + .13], pw, pd, (c, w, h) => {
        ruled(c, w, h, 90, 34);
        printed(c, String(i + 1), w * .8, 46, 30, '#7d8277');
        handwrite(c, '3x + 2 = 14', 42, 118, 30);
        c.globalAlpha = .8 + .05 * (i % 4);
        handwrite(c, '3x = 12', 58 + i % 5 * 4, 186, 28);
        handwrite(c, 'x = 4', 76 + i % 6 * 4, 254, 28);
      }, { px: 300, curl: .015, tone: i % 3 ? '#f6f1e5' : '#f9f5ec' });
      const check = plane(page.node, .62, .62, tickMat, [.3, .0085, .2]);
      check.castShadow = false;
      const flag = box(page.node, [.22, .004, .14], tabMat, [pw / 2 + .06, .007, -pd / 2 + .3 + (i % 6) * .26]);
      flag.castShadow = false;
      pages.push({ arm, page, check, flag });
    }
    disk(parent, .07, .26, metal(P(0xb08d57), .3), [pivot[0], FLOOR + .13, pivot[2]], 32);
    disk(parent, .095, .02, metal(P(0xc9a66b), .24), [pivot[0], FLOOR + .27, pivot[2]], 32);

    const { device, display, surface } = tablet(parent, [2.55, FLOOR + .088, -.25], 2.2, 2.95, 0);
    device.rotation.y = -.16;
    display.texture.dispose();
    const ui = t.makeTexture(480, 644, null);
    surface.material.map = ui.texture; surface.material.needsUpdate = true;
    let drawn;
    function drawUi(n, tapped, graded, repeat) {
      const key = [n, tapped, graded, repeat].join();
      if (key === drawn) return; drawn = key;
      const c = ui.context, w = 480;
      c.fillStyle = '#eceae2'; c.fillRect(0, 0, w, 644);
      printed(c, 'Grade on tap', 30, 46, 26, '#3f443d', 650);
      for (let i = 0; i < 24; i++) {
        const x = 30 + (i % 4) * 108, y = 70 + Math.floor(i / 4) * 66;
        c.fillStyle = '#fbfaf5'; c.fillRect(x, y, 92, 56);
        c.strokeStyle = i < n ? '#c77a2a' : '#b9b6ac'; c.lineWidth = i < n ? 5 : 1.5; c.strokeRect(x, y, 92, 56);
        c.fillStyle = '#8c8a80'; for (let l = 0; l < 3; l++) c.fillRect(x + 10, y + 14 + l * 12, 50 - l * 9, 3);
        if (repeat || i < graded) {
          c.strokeStyle = RED; c.lineWidth = 5; c.lineCap = 'round';
          c.beginPath(); c.moveTo(x + 58, y + 30); c.lineTo(x + 66, y + 40); c.lineTo(x + 84, y + 14); c.stroke();
        }
      }
      c.fillStyle = tapped ? '#26272a' : '#eceae2'; c.strokeStyle = '#26272a'; c.lineWidth = 4;
      c.beginPath(); c.roundRect(30, 480, 200, 64, 14); c.fill(); c.stroke();
      printed(c, 'Grade', 88, 524, 32, tapped ? '#f3f1ea' : '#26272a', 700);
      printed(c, n + ' selected', 252, 524, 26, '#3f443d', 600);
      for (let b = 0; b < 40; b++) {
        const hgt = 10 + ((b * b + 19 * b + 7) % 23);
        c.fillStyle = repeat ? '#c58a2e' : '#4a4d47';
        c.fillRect(30 + b * 10.5, 620 - hgt, 6, hgt);
      }
      ui.texture.needsUpdate = true;
    }
    const ends = [[-2.6, CY, 2.6], [1.0, CY, 2.6]];
    const knob = control(parent, ...ends);
    const modes = ['This page', '6 pages', 'Whole notebook', 'Repeat unchanged'];
    return {
      ports: { firstPage: pages[0].page.node },
      part: pages[0].page.face,
      shotStyle: 'overhead',
      shot: shot([-.2, .1, .45], 9.6, 5.6, .1, .9),
      grasp: ({ amount }) => grip(...ends, amount),
      update({ amount, variant }) {
        const n = [1, 6, 24, 24][variant], repeat = variant === 3;
        const tapped = amount >= .16;
        const spread = smooth(clamp((amount - .16) / .22));
        const reach = [.55, .95, 1.2, 1.2][variant];
        const graded = tapped && !repeat ? Math.floor(n * amount) : 0;
        pages.forEach(({ arm, page, check, flag }, i) => {
          const chosen = i < n;
          arm.rotation.y = chosen ? -reach * spread * (n - i) / n : 0;
          const busy = chosen && tapped && !repeat && i === graded && i < n;
          page.node.position.y = busy ? .22 : 0;
          page.node.rotation.x = busy ? .08 : 0;
          check.visible = repeat ? spread > .05 : i < graded;
          flag.visible = chosen;
        });
        drawUi(n, tapped, graded, repeat);
        const outcome = amount < .16 ? 'Waiting for a tap. No pages are graded in the background.' : repeat ?
          'Unchanged student strokes match the fingerprint. No duplicate notes.' : Math.floor(n * amount) + ' pages through this review.';
        knob.set(amount, modes[variant], outcome);
        return [tag(at(device, [0, .12, 1.25]), repeat ? 'Fingerprint matches' : 'Student ink fingerprint', 'light'),
          tag(at(pages[0].page.node, [.2, .1, -.4]), n + ' selected')];
      }
    };
  }

  // 03 — the tablet keeps the plus sign; a cable carries the paths to a
  // monitor where a glowing nib redraws them with a fading trail.
  function strokes(parent) {
    const at = placer(parent);
    desk(parent, 8.6, 5.2, 0, .1);
    const lean = .22, depth = 3.2;
    const { device, display, surface } = tablet(parent, [-2.05, FLOOR + .45, -.35], 2.5, depth, lean);
    device.rotation.y = .3;
    const graphite = metal(P(0x3a3b3f), .45);
    for (const x of [-.7, .7]) rod(device, [x, -.1, -depth / 2 + .1], [x, -1.0, -depth / 2 + .5], .035, graphite);
    screen(display, (c, w, h) => {
      t.label(c, 40, 54, 'Tablet original', 24, '#566657', 660);
      c.strokeStyle = '#a3b4a6'; c.lineWidth = 1.5;
      for (let y = 150; y < h - 30; y += 110) { c.beginPath(); c.moveTo(36, y); c.lineTo(w - 36, y); c.stroke(); }
      c.fillStyle = '#3f3d38'; c.font = '78px ' + HAND;
      c.fillText('3x', 60, 360); c.fillText('2 = 14', 330, 360);
      c.strokeStyle = '#3f3d38'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(196, 334); c.lineTo(290, 330); c.stroke();
      c.beginPath(); c.moveTo(243, 288); c.lineTo(241, 380); c.stroke();
      c.fillStyle = '#b07a2c'; c.font = '600 22px system-ui';
      c.fillText('1', 180, 326); c.fillText('2', 250, 284);
    }, ['#efeae0', '#ddd6cb']);
    const stylus = pen(parent, [-1.9, FLOOR + .065, 1.75], 1.0);
    stylus.rotation.set(-Math.PI / 2, 0, 1.45);

    const mon = monitor(parent, [1.85, FLOOR, -.6], 4.1, 2.56, 768);
    mon.root.rotation.y = -.28;
    const port = at(device, [-.62, -.05, depth / 2 + .02]);
    const cablePts = [port, [port[0] + .2, FLOOR + .03, port[2] + .45], [0, FLOOR + .03, 1.0],
      [1.5, FLOOR + .03, .3], [1.85, FLOOR + .03, -.4]].map(p => new T.Vector3(...p));
    const curve = new T.CatmullRomCurve3(cablePts);
    t.mesh(parent, new T.TubeGeometry(curve, 80, .028, 12, false), polymer(P(0x1e1f22), .55));
    const pulse = bead(parent, .055, ink(0xffb24d), port);
    const halo = bead(pulse, .1, new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: .25,
      depthWrite: false, blending: T.AdditiveBlending }), [0, 0, 0]);
    halo.castShadow = false;

    const art = mon.art, W = 768, H = art.image.height;
    // Pass 3: the magnified inset fills the lower page and the copied strokes
    // are drawn at pen-on-glass weight, so the replay reads from the room.
    const S1 = [[186, 318], [584, 306]], S2 = [[388, 196], [382, H - 40]];
    const s1 = [[250, 130], [324, 127]], s2 = [[288, 92], [287, 164]];
    function seg(c, [a, b], u) {
      c.beginPath(); c.moveTo(...a); c.lineTo(mix(a[0], b[0], u), mix(a[1], b[1], u)); c.stroke();
    }
    function drawCopy(v) {
      const c = art.context;
      c.fillStyle = '#15171b'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#1f232a'; c.fillRect(0, 0, W, 46);
      printed(c, 'Computer copy', 22, 31, 22, '#b8bcc4', 600);
      c.fillStyle = '#f1ede4'; c.fillRect(40, 62, W - 80, H - 84);
      c.fillStyle = '#3f3d38'; c.font = '78px ' + HAND;
      c.fillText('3x', 110, 158); c.fillText('2 = 14', 350, 158);
      c.strokeStyle = '#c9c2b4'; c.lineWidth = 3; c.setLineDash([10, 8]);
      c.strokeRect(232, 76, 110, 104); c.strokeRect(120, 184, 528, H - 210);
      c.beginPath(); c.moveTo(232, 180); c.lineTo(120, 184); c.moveTo(342, 180); c.lineTo(648, 184); c.stroke();
      c.setLineDash([]);
      const u = clamp(2 * v), w2 = clamp(2 * v - 1);
      c.strokeStyle = '#3f3d38'; c.lineCap = 'round';
      c.lineWidth = 9;
      if (u > 0) seg(c, s1, u);
      if (w2 > 0) seg(c, s2, w2);
      // Copied ink sits in a soft amber halo: the replayed paths, not redrawn ones.
      c.strokeStyle = 'rgba(255,150,40,.28)'; c.lineWidth = 120;
      if (u > 0) seg(c, S1, u);
      if (w2 > 0) seg(c, S2, w2);
      c.strokeStyle = '#3f3d38';
      c.lineWidth = 50;
      if (u > 0) seg(c, S1, u);
      if (w2 > 0) seg(c, S2, w2);
      const live = v < .5 ? S1 : S2, lu = v < .5 ? u : w2;
      if (lu > 0 && v < .999) {
        const [a, b] = live, tip = [mix(a[0], b[0], lu), mix(a[1], b[1], lu)];
        const back = Math.max(0, lu - .45), tail = [mix(a[0], b[0], back), mix(a[1], b[1], back)];
        const g = c.createLinearGradient(...tail, ...tip);
        g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(1, 'rgba(255,190,90,.95)');
        c.strokeStyle = g;
        for (const [lw, al] of [[120, .18], [80, .35], [50, 1]]) {
          c.globalAlpha = al; c.lineWidth = lw; c.beginPath(); c.moveTo(...tail); c.lineTo(...tip); c.stroke();
        }
        c.globalAlpha = 1;
        const r = c.createRadialGradient(...tip, 0, ...tip, 80);
        r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(.35, 'rgba(255,170,60,.8)'); r.addColorStop(1, 'rgba(255,140,40,0)');
        c.fillStyle = r; c.beginPath(); c.arc(...tip, 80, 0, Math.PI * 2); c.fill();
      }
      art.texture.needsUpdate = true;
    }
    const ends = [[.75, CY, 2.0], [3.25, CY, 2.0]];
    const knob = control(parent, ...ends);
    const phase = v => v < .25 ? 'The tablet retains the horizontal and vertical strokes.' : v < .87 ? 'The same pen paths are being replayed.' : 'The copy now contains the same plus sign.';
    let last = -1;
    return {
      part: mon.surface,
      shot: { ...shot([.5, .75, .1], 7.6, 4.7, .05, .32), minPitch: .25 },
      grasp: ({ amount }) => grip(...ends, amount),
      update({ amount }) {
        if (Math.abs(amount - last) > .001) { last = amount; drawCopy(amount); }
        move(pulse, curve.getPoint(clamp(amount)).toArray());
        pulse.visible = amount < .995;
        const label = amount < .5 ? 'Stroke 1 · horizontal' : 'Stroke 2 · vertical';
        knob.set(amount, label, phase(amount));
        return [tag(at(device, [0, .1, -.15]), 'The + in 3x + 2 stays'),
          tag(at(mon.head, [.6, .7, .1]), label, 'light')];
      }
    };
  }

  // 04 — a desk with an inbox, a small fast-review screen, a large
  // stronger-review screen under a reviewer's lamp, and an out tray. The
  // page physically travels the route; the lamp only lights for doubt.
  function review(parent) {
    const at = placer(parent);
    desk(parent, 9.0, 5.4, 0, .1);
    const inbox = tray(parent, [-3.35, FLOOR, .7], 1.35, 1.65, 6);
    const outbox = tray(parent, [3.35, FLOOR, .75], 1.35, 1.65, 2);
    const fast = monitor(parent, [-1.25, FLOOR, -1.05], 1.8, 1.12, 512);
    fast.root.rotation.y = .12;
    const second = monitor(parent, [1.2, FLOOR, -1.3], 2.5, 1.5, 640);
    second.root.rotation.y = -.1;
    // reviewer's lamp
    const lampBase = group(parent, [2.75, FLOOR, -1.4]);
    const black = metal(P(0x26272a), .35);
    disk(lampBase, .28, .06, black, [0, .03, 0], 48);
    rod(lampBase, [0, .06, 0], [-.25, 1.55, .35], .03, black);
    rod(lampBase, [-.25, 1.55, .35], [-1.05, 1.95, .95], .03, black);
    const head = group(lampBase, [-1.05, 1.92, .95]);
    head.rotation.z = .55;
    t.mesh(head, new T.CylinderGeometry(.1, .3, .38, 40, 1, true), black, 0, -.12, 0);
    const bulbOn = ink(0xffe2a8), bulbOff = polymer(P(0x6b6a66), .4);
    const bulb = bead(head, .11, bulbOff, [0, -.2, 0]);
    const poolArt = once('pool', () => t.makeTexture(256, 256, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,214,150,.9)'); g.addColorStop(.6, 'rgba(255,190,110,.3)'); g.addColorStop(1, 'rgba(255,180,100,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }));
    const pool = plane(parent, 2.6, 2.2, new T.MeshBasicMaterial({ map: poolArt.texture, transparent: true, depthWrite: false,
      blending: T.AdditiveBlending, opacity: 0 }), [1.45, FLOOR + .01, -.05]);
    pool.castShadow = false;

    const input = [-3.35, FLOOR + .13, .7], fastAt = [-1.2, FLOOR + .02, .25],
      secondAt = [1.3, FLOOR + .02, .15], done = [3.35, FLOOR + .07, .75];
    const page = sheet(parent, input, .95, 1.25, null, { px: 320, curl: .02 });
    function face(doubt) {
      page.paint((c, w, h) => {
        ruled(c, w, h, 90, 34);
        handwrite(c, '3x + 2 = 14', 40, 120, 34);
        if (doubt) {
          handwrite(c, '3x = 1?', 56, 190, 32, '#4a4741', .05);
          c.strokeStyle = '#4a4741'; c.lineWidth = 3; c.beginPath(); c.moveTo(60, 240); c.lineTo(150, 232); c.stroke();
          handwrite(c, 'x = 4 ?', 90, 300, 30, '#4a4741', -.08);
          c.fillStyle = 'rgba(60,55,50,.18)'; c.beginPath(); c.ellipse(200, 250, 70, 34, .3, 0, 7); c.fill();
        } else {
          handwrite(c, '3x = 12', 56, 190, 32); handwrite(c, 'x = 4', 80, 258, 32);
        }
      });
    }
    const notes = inkFilm(page, (c, w, h) => {
      c.strokeStyle = RED; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(w * .62, h * .5); c.lineTo(w * .7, h * .58); c.lineTo(w * .86, h * .38); c.stroke();
      c.fillStyle = RED; c.font = 'italic 34px ' + HAND; c.fillText('x = 4', w * .55, h * .78);
    }, 320);
    function screenText(s, title, lit, sub) {
      const c = s.art.context, w = s.art.image.width, h = s.art.image.height;
      c.fillStyle = lit ? '#1b1f26' : '#07080a'; c.fillRect(0, 0, w, h);
      if (lit) {
        printed(c, title, 30, 62, 40, '#e8e3d8', 650);
        c.fillStyle = '#f1ece1'; c.fillRect(30, 100, w * .3, h - 140);
        c.fillStyle = '#7c7a73'; for (let l = 0; l < 5; l++) c.fillRect(46, 130 + l * 32, w * .22 - l * 8, 6);
        if (sub) { c.fillStyle = '#ffb54d'; c.fillRect(w * .42, 120, w * .5 * sub, 14); c.strokeStyle = '#5b5f66'; c.strokeRect(w * .42, 120, w * .5, 14); }
      } else printed(c, title, 30, 62, 34, '#3b3e44', 600);
      s.art.texture.needsUpdate = true;
    }
    let state;
    const ends = [[-3.2, CY, 2.35], [3.0, CY, 2.35]];
    const knob = control(parent, ...ends);
    return {
      part: outbox.children[0],
      switches: [{ mesh: fast.surface, mode: 0 }, { mesh: second.surface, mode: 1 }],
      shotStyle: 'orbit',
      shot: shot([.1, .45, -.1], 9.6, 5.6, .0, .55),
      grasp: ({ amount }) => grip(...ends, amount),
      update({ amount, variant }) {
        const route = variant ? [input, fastAt, secondAt, done] : [input, fastAt, done];
        const n = amount * (route.length - 1), i = Math.min(route.length - 2, Math.floor(n));
        const u = clamp(n - i);
        move(page.node, archPath(route[i], route[i + 1], u, .55));
        page.node.rotation.y = .25 * Math.sin(u * Math.PI);
        page.node.rotation.z = .12 * Math.sin(u * Math.PI * 2);
        notes.visible = i === route.length - 2 && u > .5;
        const atFast = n > .6 && n < 1.45, atSecond = variant && n > 1.6 && n < 2.45;
        const lampOn = variant && n > 1.2;
        const key = [variant, atFast, atSecond, lampOn].join();
        if (key !== state) {
          state = key;
          face(variant);
          screenText(fast, 'Fast review', true, atFast ? .7 : 0);
          screenText(second, variant ? 'Stronger review' : 'Second stays idle', !!variant, atSecond ? .8 : 0);
          bulb.material = lampOn ? bulbOn : bulbOff;
        }
        pool.material.opacity = .55; pool.visible = !!lampOn;
        const outcome = amount < .33 ? 'The page goes to the fast reviewer first.' : variant ? 'Doubt sends this example to a second reviewer.' : 'The fast review clears the page.';
        knob.set(amount, ['Clear page', 'Doubtful page'][variant], outcome);
        return [tag(at(fast.head, [0, .75, 0]), 'Fast review', 'dark'),
          tag(at(second.head, [0, .95, 0]), variant ? 'Stronger review' : 'Second stays idle', 'light'),
          tag(at(outbox, [0, .45, 0]), 'Return notes', 'dark')];
      }
    };
  }

  // 05 — a proposed note on a slip slides under a rubber stamp. The stamp
  // comes down; a correct value is stamped ✓ and lands in the answer box,
  // a wrong value or a guess about the student is stamped ✗ and set aside.
  function checks(parent) {
    const at = placer(parent);
    desk(parent, 8.8, 5.4, 0, .1);
    const page = sheet(parent, [1.0, FLOOR + .001, -.35], 3.0, 3.9, (c, w, h) => {
      printed(c, 'Substitute into the student’s equation', 34, 50, 22, '#586052', 650);
      ruled(c, w, h, 120, 52);
      handwrite(c, '3x + 2 = 14', 70, 160, 52);
      handwrite(c, '3x = 12', 90, 262, 46);
      c.strokeStyle = '#6c7466'; c.lineWidth = 3; c.strokeRect(w * .5, h * .62, w * .4, h * .2);
    }, { px: 640 });
    const box3 = [1.0 + 3.0 * (.7 - .5), FLOOR + .03, -.35 + 3.9 * (.72 - .5)];
    let lastProof;
    // Pass 3: once the checkpoint stamps, the verdict is stamped in ink on the
    // page itself, large, beside the substituted line.
    function stampMark(c, x, y, r, mark) {
      c.save(); c.translate(x, y); c.rotate(-.16);
      c.globalAlpha = .86; c.strokeStyle = '#6b1d4a'; c.lineWidth = r * .12;
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
      c.lineWidth = r * .07; c.beginPath(); c.arc(0, 0, r * .8, 0, Math.PI * 2); c.stroke();
      c.lineWidth = r * .22; c.lineCap = 'round'; c.beginPath();
      if (mark === 1) { c.moveTo(-r * .5, 0); c.lineTo(-r * .12, r * .42); c.lineTo(r * .52, -r * .45); }
      else { c.moveTo(-r * .45, -r * .45); c.lineTo(r * .45, r * .45); c.moveTo(r * .45, -r * .45); c.lineTo(-r * .45, r * .45); }
      c.stroke(); c.restore();
    }
    function writeProof(line, mark) {
      const key = line + ':' + mark;
      if (key === lastProof) return; lastProof = key;
      page.paint((c, w, h) => {
        handwrite(c, line, 70, h * .52, mark ? 62 : 44, '#4e5a66', -.01);
        if (mark) stampMark(c, w * .28, h * .76, 150, mark);
      });
    }
    const slip = sheet(parent, [-3.3, FLOOR + .01, 1.1], 1.5, .96, null, { px: 400, curl: .01, tone: '#fbf3d6' });
    let slipKey;
    function drawSlip(variant, mark) {
      const key = variant + ':' + mark; if (key === slipKey) return; slipKey = key;
      slip.paint((c, w, h) => {
        c.fillStyle = RED; c.font = '58px ' + HAND;
        c.fillText(['x = 4', 'x = 5', '“Lazy”'][variant], 34, h * .58);
        if (mark) {
          c.save(); c.translate(w * .78, h * .5); c.rotate(-.18);
          c.globalAlpha = .82; c.strokeStyle = '#6b1d4a'; c.lineWidth = 7;
          c.beginPath(); c.arc(0, 0, 52, 0, Math.PI * 2); c.stroke();
          c.lineWidth = 12; c.lineCap = 'round'; c.beginPath();
          if (mark === 1) { c.moveTo(-26, 2); c.lineTo(-6, 24); c.lineTo(28, -24); }
          else { c.moveTo(-24, -24); c.lineTo(24, 24); c.moveTo(24, -24); c.lineTo(-24, 24); }
          c.stroke(); c.restore();
        }
      });
    }
    // rubber stamp over the checkpoint
    const C = [-1.35, FLOOR + .01, .95];
    const stamp = group(parent, [C[0] + .25, FLOOR + .8, C[2]]);
    const wood = polymer(P(0x8a5a35), .5);
    plate(stamp, .62, .44, .06, .04, polymer(P(0x2a1a22), .8), [0, .01, 0], .01);
    plate(stamp, .66, .48, .1, .04, wood, [0, .1, 0], .02);
    t.mesh(stamp, new T.CylinderGeometry(.08, .12, .5, 32), wood, 0, .41, 0);
    bead(stamp, .15, wood, [0, .72, 0]).scale.y = .8;
    const stampShadow = t.shadow(parent, .9, .7, [C[0] + .25, FLOOR + .004, C[2]]);
    stampShadow.castShadow = false;
    const reject = [-3.0, FLOOR + .01, -1.2];
    const ends = [[-3.2, CY, 2.45], [2.9, CY, 2.45]];
    const knob = control(parent, ...ends);
    const labels = ['3 × 4 + 2 = 14 ✓', '3 × 5 + 2 ≠ 14', 'Motive ≠ evidence'];
    return {
      part: slip.face,
      shot: { ...shot([-.15, .1, .5], 7.6, 4.6, .18, .5), minPitch: .3 },
      grasp: ({ amount }) => grip(...ends, amount),
      update({ amount, variant }) {
        const reveal = amount > .46;
        const pass = !variant;
        writeProof(reveal ? ['14 = 14', '17 ≠ 14', 'Only visible work'][variant] : ['3 × 4 + 2 = 14', '3 × 5 + 2 = 14', '“Lazy”'][variant],
          amount > .54 ? (pass ? 1 : 2) : 0);
        const press = Math.sin(Math.PI * clamp((amount - .46) / .16));
        stamp.position.y = FLOOR + .8 - .79 * smooth(press);
        stampShadow.material.opacity = .4 + .6 * press;
        drawSlip(variant, amount > .54 ? (pass ? 1 : 2) : 0);
        let p, spin = 0;
        if (amount < .46) p = archPath([-3.3, FLOOR + .01, 1.1], C, amount / .46, .05);
        else if (amount < .62) p = C;
        else {
          const u = smooth((amount - .62) / .38);
          p = pass ? archPath(C, box3, u, .5) : archPath(C, reject, u, .35);
          spin = pass ? 0 : -.6 * u;
        }
        move(slip.node, p);
        slip.node.rotation.y = spin;
        knob.set(amount, ['x = 4', 'x = 5', '“The student is lazy”'][variant], labels[variant]);
        return [tag(at(stamp, [0, 1.0, 0]), pass ? labels[0] : variant === 1 ? labels[1] : labels[2], 'light')];
      }
    };
  }

  // 06 — a red felt-tip at ~55° draws on a sheet; strokes are real ink on
  // the paper texture, and the nib lifts in the air between paths.
  function penPaths(parent) {
    const at = placer(parent);
    desk(parent, 8.0, 5.3, 0, .15);
    const S = 1.35;
    const paths = [
      [[-.90, -.39], [.92, -.39]],
      [[-.90, .31], [.92, .31]],
      [[.45, -.89], [-.83, .44]],
      [[-.83, .44], [.91, .44]],
      [[.49, -.34], [.49, 1.03]]
    ].map(l => l.map(([x, z]) => [x * S, z * S - .05]));
    const page = sheet(parent, [0, FLOOR + .001, -.3], 5.6, 3.8, (c, w, h) => {
      printed(c, 'Pen renderer sample', 40, 50, 24, '#586052', 650);
      ruled(c, w, h, 100, 46);
    }, { px: 1024 });
    const pz = -.3;
    const strokeArt = inkFilm(page, null, 640).userData.art;
    const k = 640 / 1024;
    const { root: nib } = redPen(parent, [0, FLOOR, 0], .62, .65);
    const ends = [[-2.0, CY, 2.25], [2.0, CY, 2.25]];
    const knob = control(parent, ...ends);
    let last;
    return {
      part: page.face,
      shotStyle: 'macro',
      shot: shot([.2, .1, -.1], 7.6, 5.2, .12, .7),
      grasp: ({ amount }) => grip(...ends, amount),
      update({ amount, variant }) {
        const th = variant ? [0, 0, clamp(amount * 3), clamp((amount - .33) * 3), clamp((amount - .73) / .27)] : [1, amount, 0, 0, 0];
        const key = variant + ':' + amount.toFixed(3);
        let tip;
        paths.forEach((l, i) => { if (th[i] && i) tip = [mix(l[0][0], l[1][0], th[i]), mix(l[0][1], l[1][1], th[i])]; });
        const raised = variant && amount >= .66 && amount <= .73;
        if (key !== last) {
          last = key;
          const c0 = strokeArt.context; c0.clearRect(0, 0, strokeArt.image.width, strokeArt.image.height);
          ((c) => {
            c.save(); c.scale(k, k);
            c.strokeStyle = '#b3202c'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 18;
            paths.forEach((l, i) => {
              const u = th[i]; if (u < .003) return;
              const a = page.toPx(...l[0]), b = page.toPx(mix(l[0][0], l[1][0], u), mix(l[0][1], l[1][1], u));
              c.globalAlpha = .92; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
            });
            if (variant && amount >= .66) {
              c.globalAlpha = .55; c.setLineDash([10, 12]); c.lineWidth = 3; c.strokeStyle = '#6b6f75';
              const a = page.toPx(...paths[3][1]), b = page.toPx(...paths[4][0]);
              c.beginPath(); c.moveTo(...a); c.quadraticCurveTo((a[0] + b[0]) / 2 + 40, Math.min(a[1], b[1]) - 60, ...b); c.stroke();
              c.setLineDash([]);
            }
            c.globalAlpha = 1; c.restore();
          })(c0);
          strokeArt.texture.needsUpdate = true;
        }
        const base = tip || paths[variant ? 2 : 1][0];
        let lift = 0, spot = base;
        if (raised) {
          const u = clamp((amount - .66) / .07);
          spot = [mix(paths[3][1][0], paths[4][0][0], u), mix(paths[3][1][1], paths[4][0][1], u)];
          lift = .55 * Math.sin(Math.PI * u);
        }
        move(nib, [spot[0], FLOOR + .015 + lift, spot[1] + pz]);
        const modes = ['Equals sign', 'Digit 4'];
        const text = variant ? 'Two separate paths' : 'Add the second line';
        knob.set(amount, modes[variant], text);
        return [tag(at(nib, [0, .5, 0]), text, 'light')];
      }
    };
  }

  // 07 — the red correction is a glass film pinned at the worksheet's
  // origin. Wrong scale makes it grow from that corner: marks far from the
  // origin drift farthest, and dashed error vectors are printed from each
  // answer box to where its mark landed. At 1 the film fits.
  function fit(parent) {
    const at = placer(parent);
    desk(parent, 8.0, 5.3, 0, .1);
    const W = 5.2, D = 3.7, px = 1024;
    const O = [-W / 2 + .25, -D / 2 + .3];               // origin in sheet coords
    const marks = [[-1.2, -.35], [.35, .45], [1.7, 1.15]];  // answer boxes, sheet coords
    const page = sheet(parent, [-.25, FLOOR + .001, -.3], W, D, (c, w, h) => {
      const u = x => (x / W + .5) * w, v = z => (z / D + .5) * h;
      printed(c, 'Letter worksheet', 70, 46, 24, '#586052', 650);
      c.strokeStyle = '#6a6f66'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(u(O[0]) - 22, v(O[1])); c.lineTo(u(O[0]) + 22, v(O[1]));
      c.moveTo(u(O[0]), v(O[1]) - 22); c.lineTo(u(O[0]), v(O[1]) + 22); c.stroke();
      c.beginPath(); c.arc(u(O[0]), v(O[1]), 9, 0, 7); c.stroke();
      handwrite(c, '3x + 2 = 14', u(-1.9), v(-.75), 64);
      for (const [x, z] of marks) {
        c.strokeStyle = '#5f7c95'; c.lineWidth = 3; c.strokeRect(u(x) - 70, v(z) - 42, 140, 84);
      }
    }, { px });
    const pinGroup = group(page.node, [O[0], .012, O[1]]);
    const film = group(pinGroup, [-O[0], 0, -O[1]]);
    plate(film, W * .98, D * .96, .008, .04, new T.MeshStandardMaterial({ color: 0xeef2f5, transparent: true, opacity: .14,
      roughness: .12, metalness: 0, depthWrite: false }), [0, .003, 0], .003);
    const art = t.makeTexture(px, Math.round(px * D / W), (c, w, h) => {
      const u = x => (x / W + .5) * w, v = z => (z / D + .5) * h;
      c.strokeStyle = RED; c.fillStyle = RED; c.lineWidth = 6; c.lineCap = 'round';
      for (const [x, z] of marks) {
        c.strokeRect(u(x) - 62, v(z) - 35, 124, 70);
        c.beginPath(); c.moveTo(u(x) - 30, v(z)); c.lineTo(u(x) - 8, v(z) + 20); c.lineTo(u(x) + 30, v(z) - 22); c.stroke();
      }
      c.font = 'italic 40px ' + HAND; c.fillText('Divide both sides by 3.', u(-.9), v(1.2));
    });
    plane(film, W, D, decal(art.texture, { transparent: true, depthWrite: false }), [0, .016, 0]).castShadow = false;
    disk(page.node, .07, .05, metal(P(0xb4b6ba), .2), [O[0], .03, O[1]], 24);
    const dash = once('dash', () => {
      const a = t.makeTexture(64, 16, c => { c.fillStyle = '#b3202c'; c.fillRect(0, 4, 38, 8); });
      a.texture.wrapS = T.RepeatWrapping; return a;
    });
    const head = once('arrowhead', () => t.makeTexture(64, 64, c => {
      c.fillStyle = '#b3202c'; c.beginPath(); c.moveTo(64, 32); c.lineTo(0, 4); c.lineTo(0, 60); c.fill();
    }));
    const vectors = marks.map(() => {
      const tex = dash.texture.clone(); tex.needsUpdate = true;
      const strip = plane(page.node, 1, .05, decal(tex, { transparent: true, depthWrite: false }), [0, .0095, 0]);
      const point = plane(page.node, .14, .14, decal(head.texture, { transparent: true, depthWrite: false }), [0, .0096, 0]);
      strip.castShadow = point.castShadow = false;
      return { strip, point, tex };
    });
    const ends = [[-2.1, CY, 2.3], [2.3, CY, 2.3]];
    const knob = control(parent, ...ends);
    return {
      part: page.face,
      shotStyle: 'overhead',
      shot: shot([-.1, .1, .15], 8.6, 5.3, .12, .9),
      grasp: ({ amount }) => grip(...ends, amount),
      update({ amount }) {
        const s = 1 + .45 * (1 - amount);
        pinGroup.scale.set(s, 1, s);
        let far = marks[2];
        marks.forEach(([x, z], i) => {
          const tx = O[0] + s * (x - O[0]), tz = O[1] + s * (z - O[1]);
          const dx = tx - x, dz = tz - z, len = Math.hypot(dx, dz);
          const { strip, point, tex } = vectors[i];
          strip.visible = point.visible = len > .04;
          const ang = Math.atan2(-dz, dx);
          strip.position.set(x + dx / 2, .0095, z + dz / 2);
          strip.rotation.set(-Math.PI / 2, 0, ang);
          strip.scale.x = Math.max(.001, len - .08);
          tex.repeat.x = Math.max(1, len / .1);
          point.position.set(tx - Math.cos(ang) * .04, .0096, tz + Math.sin(ang) * .04);
          point.rotation.set(-Math.PI / 2, 0, ang);
          if (i === 2) far = [tx, tz];
        });
        const text = amount > .94 ? 'Aligned' : 'Scale error grows';
        knob.set(amount, text, amount > .95 ? 'The original stays put. The correction fits the answer box.' : 'The marks farther from the origin drift farther.');
        return [tag(at(page.node, [far[0], .3, far[1]]), text, 'light')];
      }
    };
  }
  return { overlay, batch, strokes, review, checks, pen: penPaths, fit };
};
