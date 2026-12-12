/* Hardware and diagram primitives shared by the case studies. */
window.researchTools = function researchTools(tools) {
  'use strict';

  const { box, disk, bead, group, ink, metal, plate, plane, rod, polymer,
    decal, makeTexture, shadow, glass, dark, clamp, mix } = tools;
  const brushed = 0xa9a5ab;
  const green = 0x9c6651;
  const ochre = 0xc59551;
  const blue = 0x4386a8;
  const cream = 0xf3e9ce;
  const wine = 0x9e544f;
  const graphite = 0x2e4542;
  const quartz = 0xc9dbce;
  const point = (from, to, fraction) => from.map((value, i) => mix(value, to[i], fraction));
  function archPath(from, to, fraction, height = .72) {
    const p = point(from, to, fraction);
    p[1] += Math.sin(Math.PI * fraction) * height;
    return p;
  }
  const tag = (point, text, tone = 'dark') => ({ point, text, tone });
  // A recessed kick, fine champagne trim, satin enamel and an inset nameplate.
  // The same construction is used for room displays and chapter stations.
  function plinth(parent, w, d, height, title, large = false) {
    const trim = once('plinth-trim', () => metal(PX(0xdbaf71), .34));
    const enamel = once('plinth-enamel', () => polymer(PX(0x141e2a), .68));
    const deck = once('plinth-deck', () => polymer(PX(0x212c37), .81));
    const foot = once('plinth-foot', () => polymer(PX(0x070b11), .94));
    const falloff = once('plinth-occlusion', () => {
      const art = makeTexture(384,256,(c,w,h) => {
        c.fillStyle = '#010307';
        for(let i=0;i<36;i++) {
          const k=i/36;
          c.globalAlpha=.012+.115*k*k;
          c.beginPath(); c.roundRect(i*1.6,i*1.45,w-i*3.2,h-i*2.9,40-30*k); c.fill();
        }
      });
      return decal(art.texture,{transparent:true, depthWrite:false});
    });
    plane(parent,w*1.36,d*1.54,falloff,[.045,-.042,.035]);
    plate(parent,w-.21,d-.2,.15,.13,foot,[0,-.03,0],.012);
    plate(parent,w-.12,d-.12,.024,.13,trim,[0,.104,0],.005);
    plate(parent,w,d,height-.25,.14,enamel,[0,.15,0],.024);
    plate(parent,w-.02,d-.02,.022,.13,trim,[0,height-.082,0],.005);
    const pickMesh = plate(parent,w+.016,d+.016,.038,.145,deck,[0,height-.052,0],.014);
    // Tilt the plaque up toward the visitor. Its thickness is along local Y.
    const pw = large ? 3.13 : 2.96, ph = large ? .49 : .36;
    const holder = group(parent,[0,height*.54,d/2+.065]);
    holder.rotation.x = Math.PI/2-.22;
    plate(holder,pw+.07,ph+.07,.018,.052,trim,[0,0,0],.009);
    const art = makeTexture(960,large ? 150 : 116,(c,W,H) => {
      c.fillStyle='#101822'; c.fillRect(0,0,W,H);
      c.textAlign='center'; c.textBaseline='middle';
      c.font='600 '+(large ? 89 : 67)+'px "Helvetica Neue",Arial,sans-serif';
      c.fillStyle='#fff1d8'; c.fillText(title,W/2,H*.54,W-118);
      for (const x of [32,W-32]) {
        c.fillStyle='#ebc181'; c.beginPath(); c.arc(x,H/2,7,0,2*Math.PI); c.fill();
      }
    });
    const active = new T3.MeshStandardMaterial({map:art.texture, roughness:.79,metalness:.08,
      emissive:0xfff6e4,emissiveMap:art.texture,emissiveIntensity:.84,envMapIntensity:.12});
    plane(holder,pw,ph,active,[0,.029,0]).castShadow=false;
    return { pickMesh, active };
  }
  function stand(parent, x, z, width, depth, trim = graphite, y = -.36) {
    const base = group(parent, [x, y, z]);
    const feet = polymer(0x151921, .94);
    const fixtures = metal(new tools.T.Color(trim).lerp(new tools.T.Color(0xbfb0a1),.68).getHex(), .53);
    shadow(base, width + 1.15, depth + 1.1, [0, -.23, .12]);
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        disk(base, .12, .086, feet, [side * (width / 2 - .24), -.094, end * (depth / 2 - .23)], 24);
      }
    }
    plate(base, width - .08, depth - .08, .058, .105, feet, [0, -.051, 0], .016);
    plate(base, width, depth, .153, .11, [polymer(PX(0x1e2a38),.76), fixtures], [0, .001, 0], .025);
    box(base, [width - .24, .014, .009], metal(PX(0xddb071), .31), [0, .082, depth / 2 + .025]);
    const recess = polymer(0x3a3340, .82);
    box(base, [width - .40, .011, .015], recess, [0, .052, depth / 2 + .015]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const screw = disk(base, .024, .006, fixtures, [x * (width / 2 - .18), .184, z * (depth / 2 - .17)], 24);
      box(screw, [.035,.004,.006], recess, [0,.005,0]).rotation.y = x * .52 + z * .28;
    }
    return base;
  }
  const shot = (target = [0,.65,0], width = 8.9, scale = 5.5, yaw = .28, pitch = .58) =>
    ({ target, width, scale, yaw, pitch });
  const grip = (from, to, at) => ({ from, to, point: typeof at === 'number' ? point(from,to,at) : at });
  const move = (object, to) => object.position.set(...to);
  function label(context, x, y, string, size, color = '#cbe0d6', weight = 550) {
    context.fillStyle = color;
    context.font = weight + ' ' + size + 'px system-ui, sans-serif';
    context.fillText(string, x, y);
  }
  function fluidTexture(w, h, detail = 2) {
    const k=Math.min(window.innerWidth>=960 ? detail : 2,3840/Math.max(w,h));
    const art = makeTexture(Math.round(w*k), Math.round(h*k), null);
    art.logicalSize = [w, h];
    return art;
  }
  function screen(instance, draw, theme = ['#242b40', '#1c1b2d']) {
    const { context: c, image, texture } = instance;
    const [w, h] = instance.logicalSize;
    c.save();
    c.setTransform(image.width/w,0,0,image.height/h,0,0);
    const gradient = c.createLinearGradient(0,0,w,h);
    gradient.addColorStop(0,theme[0]); gradient.addColorStop(1,theme[1]);
    c.fillStyle = gradient;
    c.fillRect(0,0,w,h);
    draw(c,w,h);
    c.restore();
    texture.needsUpdate = true;
  }
  function mountingScrews(parent, w, d, y) {
    for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) {
      const screw = disk(parent, .047, .009, metal(0x939c9c,.57), [x,y,z], 20);
      const slot = box(screw,[.061,.006,.013],polymer(dark),[0,.008,0]);
      slot.rotation.y = x * 6 + z * 3.4;
      const recess = disk(parent, .071, .012, polymer(0x39313d, .83), [x,y-.009,z], 20);
      recess.castShadow = false;
    }
  }
  function paperPad(parent, p, w = 2.3, d = 2.95, options = {}) {
    const { tilt = 0, back = 0xced2c0, stroke = '#4d4842', title = 'Student work', text = '', ruled = true } = options;
    const page = group(parent,p);
    page.rotation.x = tilt;
    plate(page, w,d,.023,.024,polymer(back),[0,0,0],.004);
    const paperEdge = [polymer(0xeae0ce, .91), polymer(0xb7aaa0, .84)];
    for (let i = 1; i <= 7; i++) {
      plate(page, w * (1 - i * .0031), d, .0030, .025, paperEdge, [0, -.0037 * i, i * .003], .001);
    }
    const art = fluidTexture(624,Math.round(624*d/w));
    const stock=polymer(0xf1ede2,1.); stock.map=art.texture;stock.bumpScale=.115;
    plane(page,w-.015,d-.015,stock,[0,.029,0]);
    function write({ line = text, note = '', fontSize = 63, offset = 0 } = {}) {
      screen(art,(c,W,H)=>{
        c.strokeStyle = '#c4b8ae';
        c.lineWidth=1.3;
        for (let dot = 0; dot < 9200; dot++) {
          c.fillStyle = dot % 3 ? '#6f5b4512' : '#ffffff48';
          c.fillRect((dot * 139) % W, (dot * 917.317) % H, 2.05, .28);
        }
        if (ruled) for(let y=145;y<H-29;y+=63){
          c.beginPath();c.moveTo(38,y);c.lineTo(W-38,y);c.stroke();
        }
        label(c,41,62,title,19,'#586052',650);
        if(line) {
          c.fillStyle=stroke;c.font='italic '+fontSize+'px "Segoe Print", cursive';
          c.fillText(line,49,204);
        }
        if(note){c.fillStyle='#a1333e';c.font='italic 47px cursive';c.fillText(note,offset+56,244);}
      },['#fbf6e8','#ede7d7']);
    }
    write();
    return { page, write };
  }
  function cover(parent, w, d, y, z, opacity) {
    return plate(parent, w, d, .009, Math.min(w, d) * .052,
      glass(0xc8d6eb, opacity), [0, y, z], .007);
  }
  // ---- Product bodies (Devices lane, Dec 6) --------------------------------
  // Shared device geometry is built once per stage and reused by every copy
  // of a device; small repeated parts are merged or instanced so a Game Boy
  // or a MacBook costs a few dozen draw calls, not a hundred.
  const T3 = tools.T, PX = tools.product;
  const shapes = new Map();
  const scratch = new T3.Group();
  const blank = new T3.MeshBasicMaterial();
  function once(id, make) {
    if (!shapes.has(id)) shapes.set(id, make());
    return shapes.get(id);
  }
  function rounded(w, h, d, r, seg = 3) {
    return once('rb/' + [w, h, d, r, seg], () =>
      new T3.RoundedBoxGeometry(w, h, d, seg, Math.max(.0004, Math.min(r, Math.min(w, h, d) / 2 - .0002))));
  }
  function cylinder(r, h, n = 32, axis = 'y') {
    return once('cy/' + [r, h, n, axis], () => {
      const g = new T3.CylinderGeometry(r, r, h, n);
      if (axis === 'x') g.rotateZ(Math.PI / 2);
      if (axis === 'z') g.rotateX(Math.PI / 2);
      return g;
    });
  }
  // A rounded slab from the stage's filleted plate (spans y -b..h+b).
  function slab(w, d, h, r, b) {
    const m = plate(scratch, w, d, h, r, blank, [0, 0, 0], b);
    scratch.remove(m);
    return m.geometry;
  }
  // Merge [geometry, position, rotation, scale] parts into one cached mesh.
  function fuse(parent, id, parts, material, p = [0, 0, 0]) {
    const geometry = once('fuse/' + id, () => {
      const m4 = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler();
      const list = parts().map(([g, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]]) => {
        const c = g.index ? g.toNonIndexed() : g.clone();
        for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv'].includes(k)) c.deleteAttribute(k);
        c.clearGroups();
        c.applyMatrix4(m4.compose(new T3.Vector3(...pos), q.setFromEuler(e.set(...rot)), new T3.Vector3(...scl)));
        return c;
      });
      const merged = T3.mergeGeometries(list, false);
      list.forEach(g => g.dispose());
      return merged;
    });
    return tools.mesh(parent, geometry, material, ...p);
  }
  // Instanced copies: [x, y, z, rotY, scaleX, scaleY, scaleZ].
  function scatter(parent, geometry, material, list) {
    const probe = tools.mesh(scratch, geometry, material); // shares the studio shadow hook
    scratch.remove(probe);
    const im = new T3.InstancedMesh(geometry, material, list.length);
    const m4 = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(), s = new T3.Vector3(), v = new T3.Vector3();
    list.forEach(([x, y, z, ry = 0, sx = 1, sy = 1, sz = 1], i) =>
      im.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), s.set(sx, sy, sz))));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = false; im.receiveShadow = true;
    parent.add(im);
    return im;
  }
  function gloss(color, roughness = .12, clearcoat = 1) {
    return new T3.MeshPhysicalMaterial({ color: color?.raw ?? color, metalness: .1, roughness, clearcoat, clearcoatRoughness: .06 });
  }

  // reMarkable Paper Pro (grader): 5.1 mm dark-grey aluminium body with a
  // polished light chamfer round the glass, resting on its grey Book Folio.
  // The Paper Pro has no camera, so none is modelled.
  function tablet(parent, p, width = 2.34, depth = 3.22, pitch = -.32) {
    const device = group(parent,p);
    device.rotation.x = pitch;
    const P = tools.product;
    const r = Math.min(width, depth) * .042;
    // Folio under the tablet keeps the old resting height (-.086).
    const felt = polymer(P(0x3c3d40), .96);
    plate(device, width + .13, depth + .07, .05, r + .04, felt, [-.045, -.074, 0], .012);
    tools.mesh(device, rounded(.085, .105, depth + .07, .04), felt, -(width / 2 + .085), -.036, 0);
    const shell = metal(P(0x48494c), .5);
    plate(device, width, depth, .027, r, shell, [0, .009, 0], .02);
    // Light diamond-cut chamfer at the glass edge.
    plate(device, width - .012, depth - .012, .003, r - .006, metal(P(0x9a9ba0), .16), [0, .055, 0], .006);
    plate(device, width - .05, depth - .05, .0085, r - .025, polymer(P(0x1c1d1f), .9), [0, .065, 0], .003);
    const display = fluidTexture(624,882,width>2.8 ? 4.36 : 3);
    const surface = plane(device,width*.89,depth*.88,tools.display(display.texture,'eink'),[0,.077,-.017]);
    cover(device, width * .896, depth * .885, .081, -.017, .105);
    // USB-C on the bottom edge, power key on the top edge, Type Folio pogo
    // contacts on the left edge.
    tools.mesh(device, rounded(.125, .034, .022, .016), polymer(P(0x0d0d0f), .7), -width * .25, .022, depth / 2 + .004);
    tools.mesh(device, rounded(.26, .03, .026, .012), metal(P(0x5a5b5f), .34), width * .32, .03, -depth / 2 - .007);
    fuse(device, 'pogo/' + width, () => [-1, 0, 1].map(i =>
      [cylinder(.011, .01, 16, 'x'), [-width / 2 - .002, .024, i * .05 - depth * .12]]), metal(P(0xd2a95a), .3));
    return { device, display, surface };
  }

  // iPhone (15/16 Pro class): titanium band, black glass front with the
  // Dynamic Island, matte back glass with the three-lens camera plateau,
  // Action / volume / side buttons, USB-C with speaker and mic grilles.
  function phone(parent, p, size = 1, color = 0x8aaca7) {
    const device = group(parent,p);
    device.scale.setScalar(size);
    const titanium = metal(PX(0xbcb6ac), .3);
    plate(device,1.38,2.67,.117,.217,titanium,[0,-.062,0],.022);
    plate(device,1.35,2.64,.013,.207,gloss(PX(0x07070a),.18),[0,.071,0],.019);
    const display = fluidTexture(432,900,3);
    const oled=tools.display(display.texture,'oled');
    const surface=plane(device,1.29,2.575,oled,[0,.105,0]);
    // Set after plane(): mesh() installs the studio shadow hook first.
    const soften=oled.onBeforeCompile;
    oled.onBeforeCompile=(s,r)=>{
      soften?.(s,r);
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 phoneCorner=abs(vMapUv-.5)*vec2(1.29,2.575)-vec2(.46,1.1025);
        if(length(max(phoneCorner,0.))>.185)discard;
      `);
    };
    plate(device,1.353,2.64,.002,.21,glass(0x20202a,.11),[0,.115,0],.003);
    // Narrow graphite gasket and a polished bevel between the case and glass.
    plate(device,1.374,2.664,.006,.218,metal(PX(0x766c61),.2),[0,.068,0],.006);
    // Dynamic Island with its camera, and the earpiece slit in the bezel.
    plate(device, .39,.086,.003,.039,gloss(PX(0x030304),.2),[0,.105,-1.177],.004);
    const lens=new T3.MeshPhysicalMaterial({color:0x192c56,metalness:.52,roughness:.105,clearcoat:1});
    tools.ring(device,[.104,.110,-1.177],.024,.004,metal(0x5c5768));
    bead(device,.021,lens,[.104,.112,-1.177]).scale.y=.27;
    plate(device,.215,.018,.003,.009,polymer(PX(0x111114)),[0,.108,-1.309],.002);
    // Buttons: Action, volume up/down (left), side button (right).
    fuse(device, 'iphone-keys', () => [
      [rounded(.03, .042, .10, .012), [-.697, -.004, -.80]],
      [rounded(.03, .042, .17, .012), [-.697, -.004, -.58]],
      [rounded(.03, .042, .17, .012), [-.697, -.004, -.36]],
      [rounded(.03, .042, .27, .012), [.697, -.004, -.55]]
    ], metal(PX(0xc9c3b9), .22));
    fuse(device, 'iphone-bands', () => [[-.7, -.96], [-.7, .99], [.7, -.96], [.7, .99], [0, 1.345, 'h']].map(([x, z, h]) =>
      h ? [rounded(.017, .08, .016, .004), [-.436, -.004, z]] : [rounded(.017, .08, .016, .004), [x + Math.sign(x) * .005, -.004, z]]),
      polymer(PX(0x5d5850), .6));
    // Matte back glass and the raised camera plateau (top-left seen from behind).
    const back = polymer(PX(0xcfcac1), .55);
    plate(device, 1.335, 2.625, .004, .2, back, [0, -.092, 0], .003);
    plate(device, .64, .66, .016, .15, gloss(PX(0xc7c1b7), .2, .6), [.325, -.112, -.96], .003);
    const lensSpots = [[.48, -1.12], [.48, -.80], [.17, -.96]];
    fuse(device, 'iphone-rings', () => lensSpots.map(([x, z]) => [cylinder(.122, .03, 56), [x, -.13, z]]), metal(PX(0x8f8a82), .2));
    fuse(device, 'iphone-lenses', () => lensSpots.map(([x, z]) => [cylinder(.098, .006, 48), [x, -.146, z]]), gloss(PX(0x07080b), .08));
    fuse(device, 'iphone-optics', () => lensSpots.map(([x, z]) => [cylinder(.052, .003, 40), [x, -.1505, z]]), gloss(PX(0x16213d), .05));
    fuse(device, 'iphone-trim', () => lensSpots.map(([x, z]) =>
      [once('tor/.1', () => new T3.TorusGeometry(.1, .004, 8, 64).rotateX(Math.PI / 2)), [x, -.147, z]]), metal(PX(0x2b2a28), .3));
    disk(device, .042, .006, polymer(PX(0xf2e8c8), .3), [.17, -.116, -1.155], 32);
    disk(device, .036, .006, gloss(PX(0x0a0a0c), .2), [.17, -.116, -.765], 32);
    disk(device, .011, .004, polymer(PX(0x0a0a0c)), [.32, -.116, -.96], 16);
    // Bottom edge: USB-C, pentalobe screws, speaker and microphone holes.
    const polished=metal(PX(0xd6d2c8),.23), ports=polymer(PX(0x0b0b10),.81);
    const edge=group(device,[0,-.006,1.357]);
    edge.rotation.x=Math.PI/2;
    plate(edge,.186,.061,.001,.030,polished,[0,0,0],.002);
    plate(edge,.169,.049,.002,.024,ports,[0,.002,0],.001);
    plate(edge,.112,.011,.002,.004,metal(0x554e49,.62),[0,.005,0],.001);
    const holes = [];
    for (const side of [-1, 1]) {
      holes.push([side * .156, .002, 0]);
      for (let i = 0; i < 6; i++) holes.push([side * (.235 + i * .044), .002, 0]);
    }
    fuse(edge, 'iphone-screws', () => [-1,1].map(s =>
      [cylinder(.009,.004,16),[s*.156,.005,0]]), polished);
    fuse(edge, 'iphone-usb', () => Array.from({length:8},(_,i) =>
      [rounded(.006,.002,.004,.001),[(i-3.5)*.012,.009,.004]]),metal(PX(0xe2ba76),.25));
    scatter(edge, cylinder(.0135, .006, 16), ports, holes);
    fuse(edge, 'iphone-rims', () => holes.map(([x]) =>
      [once('tor/.015', () => new T3.TorusGeometry(.0148, .0022, 6, 20).rotateX(Math.PI / 2)), [x, .001, 0]]), polished);
    return { device, display, surface };
  }

  // MacBook Pro 14 class: silver unibody on four feet, black keyboard well
  // with instanced keycaps, side speaker grilles, Force Touch trackpad,
  // ports on both sides, hinge barrel and a thin lid with the notch.
  function laptop(parent,p,size=1) {
    const device = group(parent,p);
    device.scale.setScalar(size);
    const aluminium = metal(PX(0xc4c5c8), .42);
    // Unibody: rounded rails, top deck at y .048; feet keep the old contact
    // height (-.112).
    plate(device,3.0,2.06,.096,.11,aluminium,[0,-.06,0],.012);
    fuse(device, 'mbp-feet', () => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) =>
      [cylinder(.095, .04, 32), [x * 1.24, -.092, z * .82]]), polymer(PX(0x1b1b1d), .85));
    // Keyboard well, keycaps (one instanced draw) and their legends.
    const well = polymer(PX(0x0c0c0e), .8);
    plate(device, 2.66, 1.0, .0015, .035, well, [0, .046, -.36], .001);
    const U = .175, D = .138, key = rounded(.148, .012, D, .0045, 3);
    const rows = [
      [['esc', 1.65], ...Array.from({ length: 12 }, (_, i) => ['F' + (i + 1), 1.03]), ['', 1]],
      ['`', ...'1234567890-=', ['delete', 2]],
      [['tab', 1.5], ...'QWERTYUIOP[]', ['\\', 1.5]],
      [['caps lock', 1.75], ...'ASDFGHJKL;\'', ['return', 2.25]],
      [['shift', 2.25], ...'ZXCVBNM,./', ['shift', 2.75]],
      ['fn', '⌃', '⌥', ['⌘', 1.25], ['', 5.5], ['⌘', 1.25], '⌥', '◀', ['▲▼', 1], '▶']
    ];
    const caps = [], legends = [];
    rows.forEach((row, j) => {
      let x = 0;
      const z = -.76 + j * .16;
      for (const entry of row) {
        const [label, span] = Array.isArray(entry) ? entry : [entry, 1];
        const cx = U * (x + span / 2 - 7.5);
        const sx = (span * U - .027) / .148;
        x += span;
        if (label === '▲▼') {
          caps.push([cx, .055, z - D * .26, 0, sx, 1, .47], [cx, .055, z + D * .26, 0, sx, 1, .47]);
          legends.push(['▲', cx, z - D * .26], ['▼', cx, z + D * .26]);
          continue;
        }
        caps.push([cx, .055, z, 0, sx, 1, 1]);
        if (label) legends.push([label, cx, z]);
      }
    });
    scatter(device, key, polymer(PX(0x161618), .55), caps);
    const blackGlass = gloss(PX(0x08090d),.26,.55);
    // Touch ID is a circular glass insert in the last function key.
    disk(device,.052,.002,blackGlass,[1.227,.061,-.76],40);
    tools.ring(device,[1.227,.062,-.76],.053,.0028,metal(PX(0x898887),.31));
    disk(device,.006,.002,polymer(PX(0x87c48b)),[-1.258,.061,-.313],12);
    const legendArt = once('mbp-legends', () => makeTexture(2560, 936, (c, W, H) => {
      c.fillStyle = '#d9d9de'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const [label, x, z] of legends) {
        c.font = label.length > 2 ? '500 25px system-ui' : label.length > 1 ? '500 22px system-ui' : '500 42px system-ui';
        c.fillText(label, (x / 2.625 + .5) * W, ((z + .36) / .96 + .5) * H);
      }
    }).texture);
    plane(device, 2.625, .96, decal(legendArt, { transparent: true, depthWrite: false }), [0, .0615, -.36]);
    // Speaker grilles: perforations either side of the keyboard.
    const holes = [];
    for (const s of [-1, 1]) for (let row = 0; row < 43; row++) for (let col = 0; col < 5; col++)
      holes.push([s * (1.345 + col * .021 + (row % 2) * .0105), .0484, -.83 + row * .022]);
    scatter(device, once('mbp-hole', () => new T3.CircleGeometry(.0072, 10).rotateX(-Math.PI / 2)), well, holes);
    // Force Touch trackpad in a hairline gap.
    plate(device, 1.316, .716, .0004, .056, well, [0, .0478, .57], .0002);
    const trackpad=new T3.MeshPhysicalMaterial({color:PX(0xb9babd).raw,roughness:.42,metalness:.55,
      clearcoat:.25,clearcoatRoughness:.4});
    plate(device,1.30,.70,.0005,.05,trackpad,[0,.0482,.57],.0004);
    // Recess in the leading edge for lifting the lid, with a rolled lip.
    tools.mesh(device,rounded(.65,.032,.009,.004),metal(PX(0x646972),.45),0,.018,1.040);
    tools.mesh(device,rounded(.625,.005,.009,.002),metal(PX(0xd3d8dc),.25),0,.003,1.041);
    // Ports: MagSafe, 2x Thunderbolt, headphone (left); SDXC, Thunderbolt,
    // HDMI (right).
    fuse(device, 'mbp-ports', () => [
      [rounded(.02, .026, .17, .012), [-1.505, -.012, -.55]],
      [rounded(.02, .03, .085, .014), [-1.505, -.012, -.33]],
      [rounded(.02, .03, .085, .014), [-1.505, -.012, -.18]],
      [cylinder(.016, .02, 20, 'x'), [-1.505, -.012, .45]],
      [rounded(.02, .014, .25, .006), [1.505, -.012, -.45]],
      [rounded(.02, .03, .085, .014), [1.505, -.012, -.12]],
      [rounded(.02, .036, .15, .008), [1.505, -.012, .12]]
    ], polymer(PX(0x101012), .7));
    fuse(device,'mbp-magsafe',()=>Array.from({length:5},(_,i)=>
      [cylinder(.007,.003,12,'x'),[-1.516,-.012,-.55+(i-2)*.024]]),metal(PX(0xe2ba76),.3));
    // Hinge barrel with polished end collars.
    rod(device, [-1.18,.067,-.944],[1.18,.067,-.944],.052,polymer(PX(0x2a2a2d), .5));
    fuse(device, 'mbp-collars', () => [-1, 1].map(s =>
      [cylinder(.055, .03, 40, 'x'), [s * 1.195, .067, -.944]]), aluminium);
    // Lid: 4 mm shell, edge-to-edge black glass, display, notch with camera.
    const top = group(device,[0,.08,-.93]);top.rotation.x = .97;
    plate(top,2.98,1.855,.014,.10,aluminium,[0,.008,-.9075],.008);
    plate(top,2.94,1.83,.004,.085,gloss(PX(0x050506),.2),[0,.033,-.90],.003);
    const display=fluidTexture(960,600,3);
    const surface = plane(top,2.77,1.70,tools.display(display.texture,'oled'),[0,.0415,-.88]);
    // Pass 3: anti-reflective cover tuned down; the broad sheen milked out the
    // light UI at eye level (phone exhibit ch2, ch9). Reflections stay, crisper.
    const ar=cover(top,2.797,1.712,.036,-.88,.05).material;
    ar.roughness=.1; ar.clearcoatRoughness=.08; ar.envMapIntensity=.45;
    plate(top, .27, .105, .0004, [.03, .03, .012, .012], polymer(PX(0x030304), .5), [0, .0419, -1.7475], .0003);
    disk(top,.012,.002,gloss(PX(0x14182a),.08),[0,.0436,-1.765],18);
    return { device, display, surface };
  }

  // Original Game Boy (DMG): cross pad with bevelled arms in its cut-out,
  // A/B in their wells, rubber Start/Select pills, six speaker slots, red
  // power LED, cartridge slot and power slider on the top edge, contrast and
  // volume wheels, EXT port, phones jack and the battery cover seam.
  function handheld(parent,p,size=1,color=0x899b80) {
    const unit=group(parent,p); unit.scale.setScalar(size);
    const outline=[.31,.066,.066,.066];
    const resin=polymer(color,.81), groove=polymer(0x35343e,.81);
    const hole = polymer(PX(0x0b0b0e), .9);
    plate(unit,1.69,2.72,.158,outline,resin,[0,-.138,0],.027);
    plate(unit,1.72,2.75,.006,outline,groove,[0,.035,0],.009);
    plate(unit,1.70,2.73,.065,outline,resin,[0,.049,0],.025);
    // Screen bezel: recessed lens surround around the 160:144 display.
    const mask=[.22,.054,.054,.054];
    plate(unit,1.49,1.116,.018,mask,groove,[0,.129,-.613],.013);
    plate(unit,1.463,1.097,.013,mask,polymer(0x6c6978,.65),[0,.149,-.613],.009);
    plate(unit,.975,.874,.009,.012,polymer(0x14111c),[0,.168,-.604],.003);
    const display=fluidTexture(640,576);
    // The DMG LCD is reflective (no backlight): it shades with the room.
    const surface=plane(unit,.932,.839,tools.display(display.texture,'lcd'),[0,.182,-.604]);
    // Dot mask resolves only at inspection distance. Filtering by projected
    // cell size avoids moiré on the oblique screens in the gallery.
    const shadeLCD = surface.material.onBeforeCompile;
    surface.material.onBeforeCompile = (s,r) => {
      shadeLCD(s,r);
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        vec2 px=vMapUv*vec2(160.,144.);
        vec2 fw=fwidth(px);
        float fade=1.-smoothstep(.18,.62,max(fw.x,fw.y));
        vec2 cell=smoothstep(vec2(.36),vec2(.5),abs(fract(px)-.5));
        diffuseColor.rgb*=1.-fade*.28*max(cell.x,cell.y);
      `);
    };
    plate(unit,1.46,1.095,.002,mask,glass(0x171928,.12),[0,.186,-.613],.002);
    const bezelPrint=once('dmg-bezel', () => makeTexture(1400,1060,(c,w,h)=>{
      c.fillStyle='#ece7df';c.textAlign='center';c.font='500 29px Arial';
      c.fillText('DOT MATRIX WITH STEREO SOUND',785,63);
      c.font='500 25px Arial'; c.fillText('BATTERY',109,510);
      for(const [y,ink] of [[35,'#85204a'],[62,'#27244c']]){
        c.fillStyle=ink;c.fillRect(55,y,443,10);c.fillRect(1071,y,273,10);
      }
    }));
    plane(unit,1.44,1.09,decal(bezelPrint.texture,{transparent:true,depthWrite:false}),[0,.181,-.613]);
    // Power LED: a red dome in a dark socket above BATTERY.
    disk(unit,.026,.004,hole,[-.606,.1735,-.71],20);
    const led = new T3.MeshStandardMaterial({ color: 0xff3a2a, emissive: 0xff2010, emissiveIntensity: 1.6, roughness: .3 });
    bead(unit,.019,led,[-.606,.176,-.71]).scale.y=.45;
    // Cross pad: one bevelled extrusion standing proud of its cut-out.
    const cross = (L, W) => {
      const a = L / 2, b = W / 2, s = new T3.Shape();
      [[b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b], [-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b]]
        .forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
      return s;
    };
    const pad = once('dmg-pad', () => {
      const g = new T3.ExtrudeGeometry(cross(.38, .12), { depth: .05, bevelEnabled: true, bevelThickness: .012,
        bevelSize: .012, bevelSegments: 4, curveSegments: 4 });
      g.rotateX(-Math.PI / 2);
      return g;
    });
    const cut = once('dmg-cut', () => {
      const g = new T3.ExtrudeGeometry(cross(.43, .168), { depth: .004, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return g;
    });
    tools.mesh(unit, cut, hole, -.41, .1375, .39);
    const rubber = polymer(PX(0x26252d), .6);
    tools.mesh(unit, pad, rubber, -.41, .1305, .39);
    fuse(unit, 'dmg-pad-relief', () => [
      [cylinder(.04, .002, 32), [0, .1925, 0]],
      ...[0, 1, 2, 3].map(i => {
        const a = i * Math.PI / 2;
        return [cylinder(.03, .002, 3), [.143 * Math.sin(a), .1925, .143 * Math.cos(a)], [0, a, 0]];
      })
    ], polymer(PX(0x131217), .45), [-.41, 0, .39]);
    // A/B: magenta caps in dark wells. The dome rides with the cap.
    const recess = plate(unit,.504,.265,.001,.126,polymer(PX(0x79757a),.68),[.39,.1395,.43],.002);
    recess.rotation.y=.464;
    const switches=[];
    const capMaterial = polymer(PX(0x7d1442), .5);
    const enamel=new T3.MeshPhysicalMaterial({color:PX(0x9a1d4f).raw,roughness:.42,clearcoat:.3,clearcoatRoughness:.4});
    fuse(unit, 'dmg-wells', () => [[.27, .49], [.51, .37]].map(([x, z]) => [cylinder(.108, .004, 48), [x, .142, z]]), hole);
    for(const [x,z] of [[.27,.49],[.51,.37]]) {
      const button=disk(unit,.091,.085,capMaterial,[x,.172,z],48);
      switches.push(switches.length ? {mesh:button,action:'play'} : {mesh:button,cycle:1});
      bead(button,.084,enamel,[0,.039,0]).scale.y=.175;
    }
    const stamps=once('dmg-stamps', () => makeTexture(1440,1200,(c)=>{
      c.fillStyle='#1e2051';c.font='bold 61px Arial';c.fillText('Nintendo',14,115);
      c.font='italic bold 85px Arial';c.fillText('GAME BOY',293,115);
      c.font='bold 24px Arial';c.fillText('™',771,78);
      function legend(label,x,z,font){
        c.save();c.translate((.5+x/1.48)*1440,(z+.05)/1.23*1200);
        c.rotate(-.464);c.textAlign='center';c.font='700 '+font+'px Arial';
        c.fillText(label,0,0);c.restore();
      }
      legend('B',.337,.656,47);legend('A',.585,.537,47);
      legend('SELECT',-.16,.916,35);legend('START',.10,.916,35);
    }));
    plane(unit,1.48,1.23,decal(stamps.texture,{transparent:true,depthWrite:false}),[0,.142,.565]);
    // Start / Select: rubber pills in pill-shaped recesses.
    fuse(unit, 'dmg-pill-recess', () => [-.22, .04].map(x =>
      [slab(.215, .078, .0015, .039, .001), [x, .1385, .797], [0, .464, 0]]), hole);
    fuse(unit, 'dmg-pills', () => [-.22, .04].map(x =>
      [slab(.175, .048, .012, .024, .008), [x, .1405, .797], [0, .464, 0]]), polymer(PX(0x55545e), .7));
    // Six speaker slots cut on the diagonal.
    fuse(unit, 'dmg-grille', () => Array.from({ length: 6 }, (_, i) =>
      [slab(.03, .27, .0006, .015, .0004), [.282 + i * .081, .1405, 1.135 - i * .041], [0, .51, 0]]), hole);
    // Recessed speaker wells and a fine edge around each opening.
    fuse(unit,'dmg-speaker-lips',()=>Array.from({length:6},(_,i)=>
      [slab(.044,.282,.0005,.022,.0006),[.282+i*.081,.139,1.135-i*.041],[0,.51,0]]),polymer(PX(0x716d76),.72));
    // Mold line above the screen and the keyed battery access.
    box(unit,[1.68,.003,.009],groove,[0,.139,-1.255]);
    for(const s of [-1,1])box(unit,[.008,.003,.106],groove,[s*.716,.139,-1.31]);
    // Edges: cartridge slot + power slider track (top), EXT port (left),
    // phones jack (bottom): all dark openings in one draw.
    fuse(unit, 'dmg-openings', () => [
      [rounded(1.30, .10, .03, .012), [0, -.085, -1.35]],
      [rounded(.30, .034, .02, .01), [-.47, .075, -1.362]],
      [rounded(.03, .085, .22, .014), [-.84, -.03, -.05]],
      [cylinder(.028, .02, 20, 'z'), [-.5, -.03, 1.362]]
    ], hole);
    fuse(unit, 'dmg-slider', () => [[rounded(.085, .05, .045, .016), [-.56, .075, -1.375]]], resin);
    fuse(unit,'dmg-switch-grip',()=>Array.from({length:4},(_,i)=>
      [rounded(.009,.015,.03,.003),[-.59+.02*i,.102,-1.379]]),groove);
    // The top strip and headphone port are inset into the injection moulding.
    const power = once('dmg-power-print',()=>makeTexture(640,80,c=>{
      c.fillStyle='#414053'; c.font='700 48px Arial';c.fillText('OFF  ◀  ▷  ON',38,57);
    }));
    plane(unit,.58,.072,decal(power.texture,{transparent:true,depthWrite:false}),[-.35,.141,-1.309]);
    const jack=group(unit,[-.5,-.03,1.387]);jack.rotation.x=Math.PI/2;
    disk(jack,.044,.007,groove,[0,0,0],32);
    tools.ring(jack,[0,.006,0],.036,.005,metal(PX(0xafadad),.3));
    disk(jack,.028,.009,hole,[0,.002,0],24);
    // Contrast (left) and volume (right) thumbwheels, knurled rims.
    const knurl = once('dmg-knurl', () => {
      const s = new T3.Shape(), n = 72;
      for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI * 2, r = i % 2 ? .113 : .12;
        i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0);
      }
      const g = new T3.ExtrudeGeometry(s, { depth: .045, bevelEnabled: false });
      g.rotateX(-Math.PI / 2); g.translate(0, -.0225, 0);
      return g;
    });
    fuse(unit, 'dmg-wheels', () => [[knurl, [-.755, -.03, -.72]], [knurl, [.755, -.03, .45]]], polymer(PX(0x3a3942), .7));
    // Back: battery cover with its seam and grip ribs; screws in recesses.
    const door = polymer(color, .86);
    plate(unit, 1.32, 1.17, .004, .09, groove, [0, -.174, .55], .002);
    plate(unit, 1.30, 1.15, .006, .08, door, [0, -.175, .55], .004);
    fuse(unit, 'dmg-ribs', () => Array.from({ length: 5 }, (_, i) =>
      [rounded(.5, .006, .012, .003), [0, -.18, .92 + i * .04]]), door);
    const caseSeam = polymer(0x39313e, .71);
    const screws = [[-.58, -1.03], [.58, -1.03], [-.73, 1.12], [.73, 1.12]];
    fuse(unit, 'dmg-screw-holes', () => screws.map(([x, z]) => [cylinder(.045, .002, 24), [x, -.166, z]]), hole);
    fuse(unit, 'dmg-screws', () => screws.map(([x, z]) => [cylinder(.032, .006, 20), [x, -.168, z]]), metal(0x9b919e,.48));
    fuse(unit, 'dmg-screw-slots', () => screws.map(([x, z]) => [rounded(.034, .004, .008, .0015), [x, -.1715, z], [0, x * 3 + z, 0]]), caseSeam);
    return { unit, display, surface, switches };
  }

  function progressRail(parent, from, to, options = {}) {
    const { marks=16, color=0x95beba, height=.065 }=options;
    const material=metal(color);
    rod(parent,from,to,height,material);
    for(let i=0;i<=marks;i++){
      const p=point(from,to,i/marks);p[1]+=.023;
      disk(parent,i%4?.015:.03,.024,material,p,12);
    }
  }
  function conduit(parent, from, to, color=green, height=.9, count=24) {
    const material=metal(color,.62);
    const nickel=metal(0xb9b3a9,.54);
    const points=Array.from({length:count+1},(_,i)=>archPath(from,to,i/count,height));
    // A lit section ends at the moving packet. It disappears on inactive routes.
    const guide = tools.tube(parent,points,.010,material);
    const passed = tools.lightGuide(0xffc078);
    const head={value:0};
    const original=passed.onBeforeCompile;
    passed.onBeforeCompile=shader=>{
      original(shader);shader.uniforms.head=head;
      shader.vertexShader='varying float rangeU;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n rangeU=uv.x;');
      shader.fragmentShader='varying float rangeU;uniform float head;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        float wake=exp(-14.*abs(head-rangeU));
        outgoingLight*=.18+.83*wake;
        #include <opaque_fragment>`);
    };
    const path = guide.geometry.parameters.path;
    const trace = tools.mesh(parent, new tools.T.TubeGeometry(path, 96, .011, 24, false), passed);
    trace.geometry.setDrawRange(0, 0);
    trace.onBeforeRender = () => {
      trace.geometry.setDrawRange(0, packet.visible ? travelled * 144 : 0);
    };
    let travelled = 0;
    const packet=group(parent,from);
    const sleeve=group(packet),axis=new tools.T.Vector3(0,1,0);
    disk(sleeve,.040,.18,material,[0,0,0]);
    disk(sleeve,.043,.076,tools.lightGuide(0xffd890),[0,0,0]);
    for(const s of [-1,1]){
      disk(sleeve,.059,.030,nickel,[0,s*.065,0]);
      disk(sleeve,.034,.045,polymer(0x201f28),[0,s*.113,0]);
    }
    for(const mount of [from,to]) {
      disk(parent,.110,.042,material,[mount[0],mount[1]-.042,mount[2]],24);
      disk(parent,.065,.031,polymer(dark,.55),[mount[0],mount[1]-.003,mount[2]],24);
    }
    return {
      packet,
      move(v) {
        const u = clamp(v);
        const p = archPath(from, to, u, height);
        const lengths = path.getLengths();
        travelled = Math.round(96 * lengths[Math.round(u * (lengths.length - 1))] / lengths.at(-1));
        head.value=travelled/96;
        sleeve.quaternion.setFromUnitVectors(axis,path.getTangent(u));
        move(packet, p);
        return p;
      }
    };
  }

  // Fixed bearing blocks receive polished shafts attached to the moving latch.
  function guides(latch,span,rise){
    const polished=metal(0xc9cbd1,.24),bronze=metal(0x9b7d53,.42);
    for (const z of [-span,span]){
      disk(latch,.023,rise,polished,[0,.52+rise/2,z]);
      disk(latch,.056,.075,bronze,[0,.61,z]);
      disk(latch.parent,.077,.093,polished,[latch.position.x,1.59,z+latch.position.z]);
      disk(latch.parent,.041,.016,polymer(0x201b19),[latch.position.x,1.641,z+latch.position.z]);
    }
    for(const s of [-1,1]) for(const z of [-span,span]){
      const bolt=tools.fastener(latch,[s*.141,.28,z],.033);
      bolt.rotation.z=-s*Math.PI*.5;
    }
  }

  function documentTile(parent,p,letter,color=quartz,w=.55,d=.82) {
    const base=group(parent,p);
    plate(base,w,d,.024,.012,polymer(color),[0,.0,0],.004);
    const pages=polymer(0xf3e9d5,1.);
    for(let i=0;i<4;i++)plate(base,w-.008,d-.006,.010,.005,pages,[i*.001,.03+i*.013,0],.001);
    box(base,[.013,.053,d-.01],polymer(color,.7),[-w/2,.052,0]);
    if (letter) tools.typePlate(base,[0,.084,-.038], w*.70,letter,{
      height:d*.37,ground:'#eee5cf',foreground:'#282630',mono:true
    });
    for(let i=0;i<4;i++)box(base,[(i===3?.32:.59)*w,.001,.006],polymer(0x675d5d),[0,.084,d*(.19+i*.057)]);
    return base;
  }
  return { ...tools, guides, brushed, green, ochre, blue, wine, graphite, quartz, cream, point, archPath, tag, stand, plinth,
    shot, grip, move, label, fluidTexture, screen, mountingScrews, paperPad, tablet, phone, laptop, handheld,
    progressRail, conduit, documentTile};
};
