/* The research exhibit runs one live Three.js scene at a time.
   Hardware geometry and internal signal examples are schematic. */
window.createResearchExhibit = function createResearchExhibit(canvas, onFrame, buildDiagrams, options) {
  'use strict';

  options = options || {};
  const T = window.PaperProThree;
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  // AgX keeps product whites and cream plastics neutral (ACES pushed them
  // yellow-grey). Tone mapping happens once, in the OutputPass.
  renderer.toneMapping = T.AgXToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const world = new T.Scene();
  const camera = options.pick || options.walkthrough
    ? new T.PerspectiveCamera(29, 1, .1, 140)
    : new T.OrthographicCamera(-5, 5, 2.5, -2.5, .1, 100);
  const subject = new T.Group();
  world.add(subject);

  const cream = 0xeadfbe;
  const copper = 0xad6837;
  const dark = 0x152523;
  const teal = 0x247e67;
  const amber = 0xbd4925;
  const light = 0xcde6d9;
  const silver = 0xa1b0a8;
  const colorChips = ['#edeee2', '#3aa3ae', '#b66290', '#e2b752'];
  const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
  const smooth = (value) => { value = clamp(value); return value * value * (3 - 2 * value); };
  const mix = (a, b, value) => a + (b - a) * value;
  const vector = (coordinates) => new T.Vector3(...coordinates);

  let requested = 0;
  let width = 0;
  let height = 0;
  let pixelRatio = 0;
  let current;
  let values = { amount: 0, variant: 0 };
  let yaw;
  let pitch;
  let magnification = 1;
  const inspection = new T.Vector3();
  let drag;
  let rendered = false;
  let layout;
  let hovered;
  let focused;
  let overview;
  let flight;
  let displayed;
  let returning = false;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ray = options.pick || options.walkthrough ? new T.Raycaster() : null;
  let onChapterPick, instrumentState;
  let reserve = 0;
  let component;
  let panX = 0;
  const pointer = new T.Vector2();

  function makeTexture(width, height, draw) {
    const image = document.createElement('canvas');
    image.width = width;
    image.height = height;
    const context = image.getContext('2d');
    draw?.(context, width, height);
    const texture = new T.CanvasTexture(image);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
    return { image, context, texture };
  }
  const studio = window.createStudioFinish(T,renderer);
  const environment = studio.environment;
  world.environment = environment.texture;

  world.add(new T.HemisphereLight(0xfff4ec, 0x777577, .17));
  function illuminate(color, power, location) {
    const lamp = new T.DirectionalLight(color, power);
    lamp.position.set(...location);
    world.add(lamp);
    return lamp;
  }
  const key = illuminate(0xfff6ee, 1.92, [-6, 8, 3]);
  key.castShadow = true;
  const extent = options.pick || options.walkthrough ? 13 : 8;
  const keyOffset = key.position.clone();
  const sceneLighting = {
    // Near-neutral keys: tinted keys turned grey Game Boy shells lavender.
    paper:[0xfff6ee,0x151e2a],grader:[0xfff4ea,0x211b1c],phone:[0xf8f9ff,0x14212c],
    family:[0xfff4ea,0x101e20],ledger:[0xfff2ea,0x1f1716],slot:[0xfdf9ff,0x151e2a]
  };
  const shadowCenter = new T.Vector3();
  world.add(key.target);
  Object.assign(key.shadow.camera, { left: -extent, right: extent, bottom: -extent, top: extent, near: .1, far: 34 });
  key.shadow.camera.updateProjectionMatrix();
  const shadowResolution = Math.min(renderer.capabilities.maxTextureSize, 4096);
  key.shadow.mapSize.set(shadowResolution, shadowResolution);
  key.shadow.bias = -.0005;
  key.shadow.normalBias = .031;
  key.shadow.radius = 2.5;
  const fill = illuminate(0xb7d7ff, .5, [4, 6, -5]);
  illuminate(0xffedce, .17, [3, 4, 9]);
  // The lesson spot follows the active chapter: the room dims and the
  // plinth in front of you is the lit one.
  const lessonSpot = new T.SpotLight(0xfff4ea, 0, 0, .52, .78, 2);
  world.add(lessonSpot, lessonSpot.target);
  const gallery = Boolean(options.pick);
  let entering = false, homeward = false, lastTime = 0, warming = null, fadeNext = false;
  // Cross-fade layer: a 2D copy of the last frame laid over the canvas and
  // faded out while the new state renders underneath.
  let veil;
  function snapshot() {
    if (!composer || !canvas.parentElement) return;
    composer.render();
    if (!veil) {
      veil = document.createElement('canvas');
      veil.setAttribute('aria-hidden', 'true');
      Object.assign(veil.style, { position: 'absolute', pointerEvents: 'none', opacity: '0', zIndex: '1' });
      canvas.parentElement.insertBefore(veil, canvas.nextSibling);
    }
    veil.width = canvas.width >> 1; veil.height = canvas.height >> 1;
    Object.assign(veil.style, { left: canvas.offsetLeft + 'px', top: canvas.offsetTop + 'px',
      width: canvas.clientWidth + 'px', height: canvas.clientHeight + 'px', transition: 'none', opacity: '1' });
    veil.getContext('2d').drawImage(canvas, 0, 0, veil.width, veil.height);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      veil.style.transition = 'opacity .52s cubic-bezier(.4,0,.2,1)';
      veil.style.opacity = '0';
    }));
  }

  function finishTexture(brushed, bead = false) {
    const surface = makeTexture(1024, 1024, (context, w, h) => {
      const image = context.createImageData(w, h);
      let seed = brushed ? 433 : 109;
      const grain = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return (seed >>> 24) / 255;
      };
      // Perf pass (Dec 7): same arithmetic, hoisted. x / w + y / h is an exact
      // binary fraction for these power-of-two sizes, so the cosine is looked
      // up by x + y instead of recomputed per pixel (identical values).
      const data = image.data;
      const polishFor = brushed && w === 1024 && h === 1024
        ? Float64Array.from({ length: w + h - 1 }, (_, k) => .55 + .22 * Math.cos((k / 1024) * 2 * Math.PI)) : null;
      for (let y = 0; y < h; y++) {
        const pass = grain();
        for (let x = 0; x < w; x++) {
          const speckle = grain();
          const value = bead ? 150 + speckle * 34
            : brushed ? 138 + pass * 53 * (polishFor ? polishFor[x + y] : .55 + .22 * Math.cos((x / w + y / h) * 2 * Math.PI)) + speckle * 18
            : 143 + speckle * 56 - (speckle < .032 ? 35 : 0);
          const i = (x + y * w) * 4;
          data[i] = data[i + 1] = data[i + 2] = value;
          data[i + 3] = 255;
        }
      }
      context.putImageData(image, 0, 0);
      if (brushed) {
        // Short overlapping polish passes interrupt the long lathe lines.
        for (let i=0; i<4800; i++) {
          context.fillStyle=grain()<.56?'rgba(58,58,58,.21)':'rgba(245,245,245,.34)';
          const x=grain()*w,y=grain()*h,len=18+grain()*174;
          context.fillRect(x,y,len,.88);
          if (x+len>w) context.fillRect(0,y,x+len-w,.88);
        }
      }
    }).texture;
    surface.colorSpace = T.NoColorSpace;
    surface.repeat.setScalar(bead ? 2.6 : brushed ? .48 : .57);
    surface.wrapS = surface.wrapT = T.RepeatWrapping;
    return surface;
  }
  const brushedFinish = finishTexture(true);
  const castFinish = finishTexture(false);
  // Bead-blasted aluminium (Paper Pro, iPhone, MacBook) is isotropic.
  const beadFinish = finishTexture(false, true);
  // Each material gets its own scale and grain direction so the one noise
  // image never tiles the same way on neighbouring parts. Clones share the
  // uploaded image.
  const finishes = new Map();
  function finishFor(base, seed) {
    const key = base.uuid + '/' + seed;
    if (finishes.has(key)) return finishes.get(key);
    if (finishes.size > 160) return base;
    const f = base.clone();
    const r = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
    f.center.set(.5, .5);
    f.rotation = base === brushedFinish ? (r - .5) * .5 : r * Math.PI * 2;
    f.repeat.setScalar(base.repeat.x * (.72 + .56 * r));
    f.offset.set(r * .37, r * .71);
    finishes.set(key, f);
    return f;
  }
  const seedOf = (color, roughness) => (color && color.raw !== undefined ? color.raw : +color || 0) % 9973 + roughness * 101;
  const colors = new Map();
  // Product surfaces keep their real colour: pass product(0xRRGGBB).
  // Diagram accents still map into the site palette.
  const product = hex => ({ raw: hex });
  function stylize(color) {
    if (color && color.raw !== undefined) return new T.Color(color.raw);
    if (colors.has(color)) return colors.get(color);
    const result = new T.Color(color);
    const { h, s, l } = result.getHSL({}, T.SRGBColorSpace);
    if (h > .19 && h < .481) {
      const indigo = h >= .388;
      result.setHSL(indigo ? .617 : .076, s * (indigo ? .67 : .90), l, T.SRGBColorSpace);
    }
    colors.set(color, result);
    return result;
  }
  function metal(color = silver, roughness = 0.31) {
    const isProduct = color && color.raw !== undefined;
    const finish = finishFor(isProduct ? beadFinish : brushedFinish, seedOf(color, roughness));
    return new T.MeshStandardMaterial({ color: stylize(color), metalness: 0.94, roughness:roughness*1.16,
      envMapIntensity: isProduct ? 1.4 : 1.12, bumpMap: finish, roughnessMap: finish, bumpScale: isProduct ? .008 : .022 });
  }
  function polymer(color, roughness = 0.66) {
    const finish = finishFor(castFinish, seedOf(color, roughness));
    return new T.MeshStandardMaterial({ color: stylize(color), roughness: roughness*1.21, metalness: 0.025,
      bumpMap: finish, roughnessMap: finish, bumpScale: .043 });
  }
  // Device screens are lit surfaces, not stickers. E-ink and the reflective
  // DMG LCD shade with the room like paper; OLED/LCD panels emit under a
  // separate glass layer that carries the room reflection.
  function display(texture, kind = 'oled') {
    if (kind === 'eink') return new T.MeshStandardMaterial({ color: 0xc9c8c2, map: texture, roughness: .9, metalness: 0, envMapIntensity: .25 });
    if (kind === 'lcd') return new T.MeshStandardMaterial({ map: texture, roughness: .62, metalness: 0, envMapIntensity: .25 });
    return new T.MeshStandardMaterial({ color: 0x000000, map: texture, emissive: 0xffffff, emissiveMap: texture,
      emissiveIntensity: 1.32, roughness: .9, metalness: 0, envMapIntensity: .08 });
  }
  function glass(color = 0xbbeddf, opacity = 0.3) {
    const m = new T.MeshPhysicalMaterial({ color: stylize(color), metalness: .12, roughness: .24,
      clearcoat: .34, clearcoatRoughness: .22, reflectivity: .38, transparent: true,
      depthWrite: false, opacity, side: T.DoubleSide });
    // Anti-reflective coating. Compress the luminance of the reflected softbox
    // in linear space, before bloom. Keep a brighter edge on side views.
    m.forceSinglePass = true;
    m.userData.focusGuide = true;
    m.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float edge = pow(1. - clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.), 2.);
        float peak = max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
        outgoingLight /= 1. + peak * .85;
        diffuseColor.a *= .48 + edge * 1.45;
        #include <opaque_fragment>
      `);
    };
    return m;
  }
  function ink(color) {
    return new T.MeshBasicMaterial({ color: stylize(color), toneMapped: false });
  }
  // A bright core and saturated rim reveal the round cross-section of a
  // luminous guide without bloom bleeding into adjacent diagram elements.
  function lightGuide(color, fade=false) {
    const material=new T.MeshBasicMaterial({color,transparent:fade,depthWrite:!fade,toneMapped:false});
    material.userData.focusGuide=true;
    material.onBeforeCompile=shader=>{
      const vary='varying vec3 guideNormal; varying vec3 guideView;\n';
      shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n guideNormal=normalMatrix*normal; guideView=-mvPosition.xyz;');
      shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float facing=clamp(dot(normalize(guideNormal),normalize(guideView)),0.,1.);
        outgoingLight=outgoingLight*(.51+.68*facing)+.32*pow(facing,9.);
        #include <opaque_fragment>
      `);
    };
    return material;
  }
  function decal(texture, extras = {}) {
    if (texture?.name==='copper-traces') return new T.MeshStandardMaterial({
      map:texture, bumpMap:texture, bumpScale:.0025, metalness:.56, roughness:.37, ...extras
    });
    return new T.MeshBasicMaterial({ map: texture, toneMapped: false, ...extras });
  }
  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const object = new T.Mesh(geometry, material);
    object.position.set(x, y, z);
    const solid = [].concat(material).some(surface => !surface.transparent && surface.isMeshStandardMaterial);
    if (solid && renderer.capabilities.isWebGL2) {
      for(const m of [].concat(material)) {
        if (!m.transparent && m.isMeshStandardMaterial) m.onBeforeCompile=studio.soften;
      }
    }
    object.castShadow = solid;
    object.receiveShadow = solid;
    parent.add(object);
    return object;
  }
  // Identical small parts share GPU buffers. Animated trails keep their own.
  const stock = new Map();
  function keep(id,geometry) {
    if (stock.size>=512) stock.delete(stock.keys().next().value);
    stock.set(id,geometry);
    return geometry;
  }
  function box(parent, widths, material, p = [0, 0, 0]) {
    const radius = Math.min(.022, Math.min(...widths) * .13);
    if (radius < .002 || material.transparent) return mesh(parent, new T.BoxGeometry(...widths), material, ...p);
    // Project a subdivided cube onto an inset box and round its edges with a continuous normal.
    const id='box/'+widths;
    if (stock.has(id)) return mesh(parent,stock.get(id),material,...p);
    const steps=radius<.005 ? 5 : 9;
    const geometry = keep(id,new T.BoxGeometry(2, 2, 2, steps, steps, steps));
    const { position, normal } = geometry.attributes;
    const core = new T.Vector3();
    const edge = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      for (let axis = 0; axis < 3; axis++) {
        const v = position.array[3 * i + axis];
        core.setComponent(axis, Math.sign(v) * (widths[axis] / 2 - radius));
        edge.setComponent(axis, Math.sign(v) * Math.max(0, Math.abs(v) - 1/steps));
      }
      edge.normalize();
      normal.setXYZ(i, edge.x, edge.y, edge.z);
      core.addScaledVector(edge, radius);
      position.setXYZ(i, core.x, core.y, core.z);
    }
    return mesh(parent, geometry, material, ...p);
  }
  function disk(parent, radius, thickness, material, p, segments = 48) {
    if (radius < .016 || material.transparent || Array.isArray(material)) {
      return mesh(parent, new T.CylinderGeometry(radius, radius, thickness, Math.max(segments,32)), material, ...p);
    }
    const sides=Math.max(segments,radius>.27?112:radius>.075?72:36);
    const id='lathe/'+[radius,thickness,sides];
    if (stock.has(id)) return mesh(parent,stock.get(id),material,...p);
    const half = thickness/2;
    const bevel = Math.min(radius*.082, thickness*.2);
    const profile = [new T.Vector2(0,-half)];
    for (const side of [-1,1]) {
      for (let i=0;i<=4;i++) {
        const a=(side<0?i-4:i)*Math.PI/8;
        profile.push(new T.Vector2(radius-bevel+bevel*Math.cos(a),
          side*(half-bevel)+bevel*Math.sin(a)));
      }
    }
    profile.push(new T.Vector2(0,half));
    const geometry=keep(id,new T.LatheGeometry(profile,sides));
    const norm=geometry.attributes.normal;
    // True tangent directions around the fillet, including the two flat caps.
    for(let i=0;i<=sides;i++){
      const a=i/sides*2*Math.PI;
      for(let j=0;j<profile.length;j++){
        const b=(j<6?Math.max(-4,j-5):Math.min(4,j-6))*Math.PI/8;
        norm.setXYZ(i*profile.length+j,Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));
      }
    }
    return mesh(parent,geometry,material,...p);
  }
  function group(parent, p = [0, 0, 0]) {
    const object = new T.Group();
    object.position.set(...p);
    parent.add(object);
    return object;
  }
  function plate(parent, width, depth, height, radius, material, p, bevel = 0.025) {
    return mesh(parent, studio.plate(width,depth,height,radius,bevel),material,...p);
  }
  function plane(parent, width, depth, material, p, upright = false) {
    const object = mesh(parent, new T.PlaneGeometry(width, depth), material, ...p);
    if (!upright) object.rotation.x = -Math.PI / 2;
    return object;
  }
  let sweep;
  if (options.pick || options.walkthrough) {
    // Continuous photo sweep shared by the gallery and all six wings.
    world.background=new T.Color(0x111113);
    // Sealed concrete: low sheen from the room, pools of light under the
    // spots, near-black between plinths.
    const grain = castFinish.clone();
    grain.repeat.setScalar(34); grain.rotation = .3;
    const surface = new T.MeshStandardMaterial({color:0x101926,metalness:0,roughness:.98,
      roughnessMap:grain, bumpMap:grain, bumpScale:.045, envMapIntensity:.17});
    sweep=plane(world,320,320,surface,[0,-.047,0]);
    sweep.castShadow=false;
  } else {
    const floor = plane(world, 60, 60, new T.ShadowMaterial({ color: 0x362a41, opacity: .27 }), [0, -.78, 0]);
    floor.receiveShadow = true;
  }
  function rod(parent, a, b, radius, material) {
    const start = vector(a);
    const end = vector(b);
    const axis = end.clone().sub(start);
    const object = mesh(parent, new T.CylinderGeometry(radius, radius, axis.length(), radius > .036 ? 56 : 28), material);
    object.position.copy(start.add(end).multiplyScalar(0.5));
    object.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
    return object;
  }
  function tube(parent, points, radius, material) {
    const curve = new T.CatmullRomCurve3(points.map(vector));
    return mesh(parent, new T.TubeGeometry(curve, 96, radius, 24, false), material);
  }
  function bead(parent, radius, material, p) {
    const id='bead/'+radius;
    return mesh(parent,stock.get(id)||keep(id,new T.SphereGeometry(radius,56,36)),material,...p);
  }
  function ring(parent, p, radius, thickness, material, upright = false) {
    const id='ring/'+[radius,thickness];
    const geometry=stock.get(id)||keep(id,new T.TorusGeometry(radius,thickness,20,radius>.4?160:96));
    const object=mesh(parent,geometry,material,...p);
    if (!upright) object.rotation.x = -Math.PI / 2;
    return object;
  }
  function typePlate(parent, p, width, text, options = {}) {
    const {
      height = 0.49, ground = '#2d2936', foreground = '#f8ebe1',
      subtitle = '', upright = false, mono = false
    } = options;
    const artwork = makeTexture(1120, Math.round(1120 * height / width), (context, w, h) => {
      context.fillStyle = ground;
      context.fillRect(0, 0, w, h);
      context.fillStyle = foreground;
      context.font = '600 ' + Math.floor(h * (subtitle ? 0.38 : 0.52)) + 'px ' +
        (mono ? 'ui-monospace, monospace' : 'system-ui, sans-serif');
      context.textBaseline = 'middle';
      context.textAlign = 'center';
      context.fillText(text, w / 2, h * (subtitle ? 0.35 : 0.5), w - 38);
      if (subtitle) {
        context.font = '450 ' + Math.floor(h * .24) + 'px system-ui, sans-serif';
        context.fillText(subtitle, w / 2, h * .74, w - 38);
      }
    });
    return plane(parent, width, height, decal(artwork.texture, { side: T.DoubleSide }), p, upright);
  }

  const vignette = makeTexture(256, 256, (context) => {
    const paint = context.createRadialGradient(128, 128, 24, 128, 128, 125);
    paint.addColorStop(0, 'rgba(32,27,42,.48)');
    paint.addColorStop(.52, 'rgba(32,27,42,.25)');
    paint.addColorStop(1, 'rgba(32,27,42,0)');
    context.fillStyle = paint;
    context.fillRect(0, 0, 256, 256);
  });
  function shadow(parent, width, depth, p = [0, -0.64, 0]) {
    return plane(parent, width, depth, decal(vignette.texture, { transparent: true, depthWrite: false }), p);
  }
  function chip(parent, x, y, z, width, height = 0.11, depth = width) {
    const part = group(parent, [x, y, z]);
    plate(part, width, depth, height, .032, polymer(dark, .48), [0, 0, 0], .016);
    const edge = metal(0xb4a184, .34);
    const solder=metal(0xd6c4b3,.29);
    for (let i = 0; i < 11; i++) {
      const offset = (i - 5) * width / 13;
      for (const side of [-1, 1]) {
        box(part,[width/26,.017,.09],edge,[offset,.037,side*(depth/2+.013)]);
        box(part,[width/26,.043,.019],edge,[offset,.023,side*(depth/2+.052)]);
        box(part,[width/22,.014,.044],solder,[offset,.007,side*(depth/2+.064)]);
      }
    }
    const cap = metal(0x615a67, .49);
    plate(part, width * .83, depth * .79, .008, .024, cap, [0, height + .016, 0], .004);
    const etching = metal(0xc6b9ae, .62);
    for (let i = 0; i < 9; i++) {
      box(part, [width * (i % 3 ? .013 : .026), .002, depth * .14], etching,
        [(i - 4) * width * .036, height + .031, depth * .22]);
    }
    const mark=makeTexture(400,140,(c,w,h)=>{
      c.fillStyle='#bfbcb9';c.font='600 76px ui-monospace,monospace';
      c.textAlign='center';c.fillText('RW',w*.5,h*.69);
      for(const side of [-1,1])for(let j=0;j<3;j++)c.fillRect(w*.5+side*86-17,h*.34+14*j,34,5);
    });
    plane(part,width*.58,depth*.22,decal(mark.texture,{transparent:true,depthWrite:false}),[0,height+.031,-depth*.07]);
    const points = metal(0xe4b789);
    disk(part, width * .055, .007, points, [-width * .31, height + .034, -depth * .31], 16);
    return part;
  }
  function traceTexture(w, h, count, seed) {
    const k=Math.min(3,3840/Math.max(w,h));
    const board=makeTexture(Math.round(w*k), Math.round(h*k), context => {
      context.scale(k,k);
      context.fillStyle = '#0a211e';
      context.fillRect(0, 0, w, h);
      const gradient = context.createLinearGradient(0, 0, w, h);
      gradient.addColorStop(0, '#1a554c');
      gradient.addColorStop(1, '#0a2a29');
      context.fillStyle = gradient;
      context.fillRect(6, 6, w - 12, h - 12);
      for (let i = 0; i < count; i++) {
        const row = (i * 97 + seed * 23) % (h - 26) + 13;
        const col = (i * 47 + seed * 33) % (w - 26) + 13;
        const length = (i * 73) % (w * .31) + 11;
        context.lineWidth = i % 6 ? 1.7 : 3.6;
        context.strokeStyle = i % 6 ? '#539889' : '#efbd67';
        context.beginPath();
        context.moveTo(col, row);
        context.lineTo(Math.min(w - 12, col + length), row);
        context.lineTo(Math.min(w - 12, col + length + 14), row + 14);
        context.stroke();
        context.beginPath();
        context.arc(col, row, i % 6 ? 2 : 4, 0, Math.PI * 2);
        context.stroke();
      }
    }).texture;
    board.name='copper-traces';
    return board;
  }
  // Turned, countersunk fasteners with a recessed hex drive. Kept in model
  // coordinates so the recess still has parallax at the highest zoom.
  const steel=metal(0xd0cbc1,.32), blackOxide=polymer(0x151820,.9);
  const thread = new T.CylinderGeometry(.34,.34,.02,6);
  function fastener(parent,p,r=.035){
    const pin=group(parent,p);
    pin.scale.setScalar(r);
    disk(pin,1,.11,blackOxide,[0,0,0]);
    disk(pin,.81,.15,steel,[0,.082,0]);
    mesh(pin,thread,blackOxide,0,.165,0).rotation.y=p[0]*1.93+p[2]*3.2;
    ring(pin,[0,.14,0],.70,.046,steel);
    return pin;
  }
  function chassis(parent,w,d,h,r,material,p,b=.025){
    const k=Math.min(h*.06,b*.31), extra=b-k;
    const m=plate(parent,w+2*extra,d+2*extra,h+2*extra,r+extra,material,
      [p[0],p[1]-extra,p[2]],k);
    const top=h+extra+b;
    const inset=Math.min(.095,Math.min(w,d)*.19);
    const radius=Math.min(.031,inset*.34);
    const seal=plate(m,w+2*b+.003,d+2*b+.003,.009,r+b,blackOxide,[0,top-.046,0],.001);
    seal.castShadow=false;
    for(const side of [-1,1]){
      const x=side*(w*.5-inset);
      for(const z of [-d*.5+inset,d*.5-inset]) fastener(m,[x,top+.001,z],radius);
    }
    if(h>.33){
      const panel=group(m,[0,h*.48,d/2+b]);
      panel.rotation.x=Math.PI/2;
      const W=w-.08,H=h*.66;
      plate(panel,W,H,.005,.025,blackOxide,[0,0,0],.003);
      const n=w>.65 ? 11 : 4;
      for(let i=0;i<n;i++){
        box(panel,[W*.69/n,.033,H*.95],material,[(i-(n-1)/2)*W/n,.021,0]);
      }
    }
    return m;
  }
  const diagramTools = { T, product, display, fastener, chassis, lightGuide, box, disk, bead, glass, group, ink, mesh, metal, plate, plane,
    ring, rod, shadow, tube, typePlate, polymer, traceTexture, decal, chip, makeTexture,
    cream, copper, dark, teal, amber, light, clamp, smooth, mix, colorChips, invalidate,
    refresh() { rendered = false; invalidate(); } };
  const diagrams = buildDiagrams(diagramTools);
  const contacts = ray && renderer.capabilities.isWebGL2 ? window.createContactPass(T,renderer) : null;
  const instrument = ray && window.createResearchInstrument(diagramTools,world);
  // Post chain: MSAA HDR scene -> contact AO / focus / local reflections ->
  // bloom on emissive highlights only -> AgX output -> vignette and grade.
  const sceneTarget = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
  const composer = new T.EffectComposer(renderer, sceneTarget);
  composer.addPass(new T.RenderPass(world, camera));
  const contactStep = { enabled: false, needsSwap: true, clear: false, renderToScreen: false, args: null,
    setSize() {}, dispose() {},
    render(r, write, read) { contacts.draw(...this.args, read, write); } };
  if (contacts) composer.addPass(contactStep);
  const bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .095, .32, 1.65);
  composer.addPass(bloom);
  composer.addPass(new T.OutputPass());
  const grade = new T.ShaderPass({
    uniforms: { tDiffuse: { value: null }, aspect: { value: 1 }, lesson: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float aspect, lesson; varying vec2 vUv;
      void main(){
        vec4 c=texture2D(tDiffuse,vUv);
        // Gentle S-curve and a slightly warm print white.
        vec3 x=clamp(c.rgb,0.,1.);
        float luma = dot(x,vec3(.2126,.7152,.0722));
        x = mix(vec3(luma),x,1.21);
        x=mix(x,x*x*(3.-2.*x),.28);
        x*=vec3(1.006,1.,.988);
        // Lens falloff; a little deeper in a lesson so the active plinth leads.
        vec2 d=(vUv-.5)*vec2(aspect,1.);
        float v=smoothstep(.42,1.05,length(d)/max(.62,.5*aspect));
        x*=1.-v*(.21+.08*lesson);
        // Ordered dither hides banding in the dark sweep.
        x+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
        gl_FragColor=vec4(x,c.a);
      }`
  });
  composer.addPass(grade);
  function invalidate() {
    if (!requested) requested = requestAnimationFrame(render);
  }
  function shot() { return focused?.view() || current.shot; }

  function setAngle(view) {
    yaw = view.yaw;
    pitch = view.pitch;
    magnification = 1;
    inspection.set(0,0,0);
  }

  function pose(view = shot(), angle = { yaw, pitch, magnification }, stop = focused) {
    const target = stop ? stop.point(view.target) : vector(view.target);
    const room = width < 610 && stop ? (view.phoneWidth || view.width || 6.55) : (view.width || 6.55);
    const framing = stop && width >= 610 ? 1.01 : 1;
    const vertical = Math.max(view.scale * (stop ? height / Math.max(1,height-reserve) : 1), room * height / width) * (view.size || 1) * framing / angle.magnification;
    if (stop) target.add(inspection);
    else if (view.pan) target.x += panX;
    return { target, vertical, lens: stop ? angle.magnification : 1, yaw: angle.yaw, pitch: angle.pitch };
  }

  function cancelFlight() {
    if (!flight) return;
    flight.connection?.clear();
    flight.resolve(false);
    flight = undefined;
  }

  function moveCamera(destination, duration, alongAisle = false, connection) {
    cancelFlight();
    const animate = duration && !still.matches && document.documentElement.dataset.motion !== 'paused';
    if (!animate || !displayed) {
      invalidate();
      return Promise.resolve(true);
    }
    return new Promise(resolve => {
      flight = { from: displayed, destination, duration, alongAisle, connection, resolve };
      invalidate();
    });
  }

  function between(a, b, progress) {
    const fraction = clamp(progress);
    return Math.exp(mix(Math.log(a), Math.log(b), fraction));
  }

  function followPart(from, to, connection, progress, heading) {
    const { kind, reverse, begin } = connection;
    const end = connection.end();
    if (kind === 'nest') {
      const pivot = reverse ? end : begin;
      const phase = reverse ? .57 : .36;
      const target = progress <= phase
        ? from.target.clone().lerp(pivot, smooth(progress / phase))
        : pivot.clone().lerp(to.target, smooth((progress - phase) / (1 - phase)));
      return { target, vertical: between(from.vertical, to.vertical, smooth(progress)), raise: 0 };
    }

    const first = .25;
    const last = .76;
    const fraction = clamp((progress - first) / (last - first));
    const lens = kind === 'same' ? .45 : .51;
    const closeFrom = from.vertical * lens;
    const closeTo = to.vertical * lens;
    const lensPhase = closeTo > closeFrom * 4 ? fraction / .57
      : closeFrom > closeTo * 4 ? (fraction - .43) / .57 : fraction;
    const vertical = progress < first
      ? between(from.vertical, closeFrom, smooth(progress / first))
      : progress > last ? between(closeTo, to.vertical, smooth((progress - last) / (1 - last)))
      : between(closeFrom, closeTo, smooth(lensPhase));
    const carrier = connection.draw(fraction, heading, vertical);
    const target = progress < first
      ? from.target.clone().lerp(begin, smooth(progress / first))
      : progress > last ? end.clone().lerp(to.target, smooth((progress - last) / (1 - last))) : carrier;
    return { target, vertical, raise: Math.sin(Math.PI * progress) * .13 };
  }

  function travel(now) {
    if (!flight) return pose();
    if (flight.started === undefined) flight.started = now;
    const progress = clamp((now - flight.started) / flight.duration);
    flight.progress = progress;
    const eased = progress * progress * progress * (progress * (progress * 6 - 15) + 10);
    const { from, alongAisle, connection } = flight;
    const to = flight.destination();
    const distance = from.target.distanceTo(to.target);
    const arch = Math.sin(Math.PI * eased);
    const turning = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw));
    const heading = from.yaw + turning * eased;
    const path = connection && followPart(from, to, connection, progress, heading);
    const target = path?.target || from.target.clone().lerp(to.target, eased);
    if (!path) target.y += arch * (alongAisle ? Math.min(1.45, distance * .077) : Math.min(.48, distance * .045));
    const next = {
      target,
      vertical: path?.vertical ?? between(from.vertical, to.vertical, eased) *
        (1 + (alongAisle ? Math.min(1.18, distance * .049) : 0) * arch),
      lens: mix(from.lens || 1, to.lens || 1, eased),
      yaw: heading,
      pitch: mix(from.pitch, to.pitch, eased) + (path?.raise ?? (alongAisle ? .13 : .072) * arch)
    };
    if (progress >= 1) {
      const completed = flight;
      flight = undefined;
      completed.connection?.clear();
      completed.resolve(true);
      invalidate();
    } else invalidate();
    return next;
  }

  let firstCompile = null;
  const roundedCenter = new T.Vector3();
  function render(now) {
    requested = 0;
    if (!current) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Perf pass (Dec 7): build the opening view's programs in parallel before
    // the first frame instead of one by one inside it (a 300 ms freeze).
    if (!firstCompile && renderer.compileAsync) {
      firstCompile = compileScene(false).catch(() => {}).then(invalidate);
      return;
    }
    // One ratio for rest and flight (no sharpness pop on landing); MSAA 4x
    // in the HDR target does the anti-aliasing instead of 3x supersampling.
    const ratio = Math.min(2, Math.max(devicePixelRatio || 1, 1.5));
    const nextRatio = Math.min(ratio,
      renderer.capabilities.maxTextureSize / Math.max(rect.width, rect.height),
      Math.sqrt(9000000 / (rect.width * rect.height)));
    if (width !== rect.width || height !== rect.height || pixelRatio !== nextRatio) {
      width = rect.width;
      height = rect.height;
      pixelRatio = nextRatio;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
    }
    const compact = width < 700;
    if (options.pick && current.layout && layout !== compact) {
      const old = current.shot;
      const offset = overview ? { yaw: overview.yaw - old.yaw, pitch: overview.pitch - old.pitch }
        : { yaw: yaw - old.yaw, pitch: pitch - old.pitch };
      current.layout(compact);
      layout = compact;
      if (overview) {
        overview.yaw = current.shot.yaw + offset.yaw;
        overview.pitch = clamp(current.shot.pitch + offset.pitch, current.shot.minPitch, current.shot.maxPitch);
      } else if (displayed) {
        yaw = current.shot.yaw + offset.yaw;
        pitch = clamp(current.shot.pitch + offset.pitch, current.shot.minPitch, current.shot.maxPitch);
      } else setAngle(current.shot);
      rendered = false;
    }
    const face = instrument?.size(width,height);
    reserve = focused && face ? face.space : 0;
    displayed = travel(now);
    const { target, vertical } = displayed;
    let distance = 13;
    if (camera.isPerspectiveCamera) {
      camera.aspect = width / height;
      camera.zoom = displayed.lens;
      distance = vertical * camera.zoom / (2 * Math.tan(camera.fov * Math.PI / 360));
      camera.near = clamp(distance * .024, .00028, .1);
    } else {
      camera.left = -vertical * width / height / 2;
      camera.right = -camera.left;
      camera.top = vertical / 2;
      camera.bottom = -camera.top;
    }
    camera.position.set(target.x + distance * Math.cos(displayed.pitch) * Math.sin(displayed.yaw),
      target.y + distance * Math.sin(displayed.pitch),
      target.z + distance * Math.cos(displayed.pitch) * Math.cos(displayed.yaw));
    camera.lookAt(target);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    if (reserve) {
      const progress = flight?.progress ?? 1;
      const offset = returning ? (flight?.alongAisle ? 1 : 1-smooth(progress))
        : !onChapterPick ? smooth(progress) : 1;
      camera.projectionMatrix.elements[9] = -reserve * offset / height;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }

    const diagram = focused?.diagram || current;
    const awaitingDetail = flight?.connection?.kind === 'same' && flight.progress < .36;
    if (!rendered && !awaitingDetail) {
      if (fadeNext) { fadeNext = false; snapshot(); }
      diagram.labels = diagram.update(values);
      renderer.shadowMap.needsUpdate = true;
      rendered = true;
    }
    const local = focused && !flight && !returning;
    const orbit = local && shot().swing===Math.PI;
    current.isolate?.(local ? focused : null);
    focused?.isolateOrbit?.(orbit);
    const scale = local ? shot().size : 1;
    const span = local ? scale * 5.8 / Math.sqrt(magnification) : extent;
    const center = local ? target : roundedCenter.set(Math.round(target.x / 4) * 4, 0, Math.round(target.z / 4) * 4);
    if (!shadowCenter.equals(center) || key.shadow.camera.right !== span) {
      const reach = keyOffset.length();
      Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span,
        near: Math.max(.01, reach - span * 1.5), far: reach + span * 1.5 });
      key.shadow.camera.updateProjectionMatrix();
      key.shadow.bias = -.00016;
      key.shadow.normalBias = .009 * scale;
      shadowCenter.copy(center);
      key.target.position.copy(center);
      key.position.copy(center).add(keyOffset);
      renderer.shadowMap.needsUpdate = true;
    }
    focused?.section(vertical);
    // The key shadow stays on through every flight; the frustum already
    // follows the camera target, so devices never lose their grounding.
    const step = lastTime ? Math.min(.05, (now - lastTime) / 1000) : .016;
    lastTime = now;
    if (current.animate?.(step)) invalidate();
    const progress = flight?.progress ?? 1;
    const lessonMix = !focused ? 0 : flight && homeward ? 1 - smooth(progress)
      : flight && entering ? smooth(progress) : 1;
    current.atmosphere?.(lessonMix, focused);
    if (gallery) {
      key.intensity = mix(.96, 1.58, lessonMix);
      fill.intensity = mix(.34, .47, lessonMix);
    }
    if (focused) {
      const k = vertical;
      lessonSpot.target.position.copy(target);
      lessonSpot.position.set(target.x - .35 * k * Math.cos(displayed.yaw) + .55 * k * Math.sin(displayed.yaw),
        target.y + 1.6 * k, target.z + .35 * k * Math.sin(displayed.yaw) + .55 * k * Math.cos(displayed.yaw));
      lessonSpot.intensity = (gallery ? 4 : 3.8) * k * k * lessonMix;
    } else lessonSpot.intensity = 0;
    const readout = local ? instrumentState?.() : null;
    const palette = sceneLighting[readout?.key];
    key.color.setHex(palette?.[0] ?? 0xfff6ee);
    sweep?.material.color.setHex(palette?.[1] ?? 0x101926);
    instrument?.update(readout,face,focused,camera,vertical,distance,height,displayed.yaw);
    // Contact shading runs in flight too; focus pulls in over the last part
    // of an arrival instead of switching on when the camera lands.
    const arriving = flight && !returning ? smooth((flight.progress - .55) / .45) : 0;
    const pull = local ? 1 : arriving;
    contactStep.enabled = Boolean(contacts);
    contactStep.args = [world, camera, width, height, scale, focused && pull > 0 ? focused : null, distance, pull];
    grade.uniforms.aspect.value = width / height;
    grade.uniforms.lesson.value = focused ? (local ? 1 : returning ? 0 : arriving) : 0;
    // Perf pass (Dec 7): during a flight, redraw the 4096 px shadow map only
    // when something that casts a shadow moved, changed shape or was shown or
    // hidden since the map was last drawn (the frustum and state changes above
    // still force it). Same map, same pixels.
    // World matrices are brought up to date once per frame; the contact depth
    // pass and the scene pass then reuse them instead of recomputing them
    // (nothing moves between the two inside composer.render()).
    world.updateMatrixWorld();
    if (flight) { if (castersChanged()) renderer.shadowMap.needsUpdate = true; }
    else if (renderer.shadowMap.needsUpdate) castersChanged();
    world.matrixWorldAutoUpdate = false;
    try { composer.render(); } finally { world.matrixWorldAutoUpdate = true; }
    component = undefined;
    if (flight || returning) return;
    function project(point) {
      const v = point.project(camera);
      return { x: (v.x + 1) * width * .5, y: (1 - v.y) * height * .5, depth: v.z };
    }
    if (onChapterPick) {
      const part = focused?.component();
      if (part) {
        const { x, y, depth } = project(part.point);
        const inFrame = depth > -1 && depth < 1 && x > 14 && x < width - 14 && y > 14 && y < height - reserve - 14;
        component = { ...part, x, y, inFrame };
      }
    }
    const projectLocal = position => project(focused ? focused.point(position) : vector(position));
    const labels = diagram.labels.map(label => ({ ...label, ...projectLocal(label.point) }));
    const grasp = diagram.grasp?.(values);
    const visibleLabels = magnification > 1 && focused
      ? labels.filter(p=>p.x>0 && p.x<width && p.y>0 && p.y<height-reserve) : labels;
    onFrame(visibleLabels, width, height - reserve, grasp && {
      at: projectLocal(grasp.point), from: projectLocal(grasp.from), to: projectLocal(grasp.to)
    }, component);
  }
  // Fingerprint of every visible shadow caster, written into reused typed buffers (no per-frame garbage).
  let casterPrint = new Float64Array(8192), casterNext = new Float64Array(8192), casterLength = -1, casterAt = 0;
  function casterPut(value) {
    if (casterAt === casterNext.length) { const grown = new Float64Array(casterNext.length * 2); grown.set(casterNext); casterNext = grown; }
    casterNext[casterAt++] = value;
  }
  function casterVisit(node) {
    if (!node.castShadow || !(node.isMesh || node.isLine || node.isPoints)) return;
    const { geometry, material } = node;
    casterPut(node.id); casterPut(geometry.id); casterPut(geometry.drawRange.start); casterPut(geometry.drawRange.count); casterPut(material?.id ?? -1);
    casterPut(material?.visible ? 1 : 0); casterPut(material?.side ?? -1); casterPut(material?.version ?? -1);
    const attributes = geometry.attributes;
    for (const name in attributes) casterPut(attributes[name].version);
    if (geometry.index) casterPut(geometry.index.version);
    if (node.isInstancedMesh) { casterPut(node.count); casterPut(node.instanceMatrix.version); }
    const morph = node.morphTargetInfluences;
    if (morph) for (let i = 0; i < morph.length; i++) casterPut(morph[i]);
    const e = node.matrixWorld.elements;
    for (let i = 0; i < 16; i++) casterPut(e[i]);
  }
  function castersChanged() {
    casterAt = 0;
    world.traverseVisible(casterVisit);
    let changed = casterAt !== casterLength;
    if (!changed) for (let i = 0; i < casterAt; i++) if (casterNext[i] !== casterPrint[i]) { changed = true; break; }
    const swap = casterPrint; casterPrint = casterNext; casterNext = swap; casterLength = casterAt;
    return changed;
  }
  function reset() {
    if (!current || flight) return;
    setAngle(shot());
    invalidate();
  }
  function zoom(factor) {
    if (flight) return magnification;
    magnification = clamp(magnification * factor, 1, 3.6);
    if (magnification === 1) inspection.set(0,0,0);
    invalidate();
    return magnification;
  }
  // A short drag, keyboard arrow and the compact gallery buttons share
  // the same snap positions. On return the selected model stays in view.
  function stepGallery(delta) {
    const view = current?.shot;
    if (!view?.pan || focused || flight || returning) return;
    const next = clamp((Math.round(panX / view.snap) + delta) * view.snap, ...view.pan);
    if (next === panX) return;
    panX = next;
    moveCamera(() => pose(), 420);
  }
  function rotate(x, y) {
    if (flight) return;
    const view = shot();
    const swing = view.swing || .65;
    if (view.pan && !focused) {
      // Phones: swipe sideways between plinths instead of turning the room.
      panX = clamp(panX + x / .0049 * view.width / Math.max(1, width) * 1.1, view.pan[0], view.pan[1]);
      pitch = clamp(pitch + y, view.minPitch, view.maxPitch);
      invalidate();
      return;
    }
    yaw = clamp(yaw + x, view.yaw - swing, view.yaw + swing);
    pitch = clamp(pitch + y, view.minPitch || .31, view.maxPitch || 1.37);
    invalidate();
  }
  // compileAsync skips hidden meshes, and lessons reveal parts the opening
  // hides. Expose all parts just for compile(), then restore visibility.
  function compileAll(...roots) {
    const flipped = [];
    for (const root of roots) root?.traverse(node => {
      if (!node.visible && !node.isLight) { node.visible = true; flipped.push(node); }
    });
    const ready = compileScene(false);
    for (const node of flipped) node.visible = false;
    return ready;
  }
  // Perf pass (Dec 7): a program is keyed by the target it draws into. The
  // scene only ever draws into the composer's HDR target (linear, no tone
  // mapping), so compile against that target; compiling against the canvas
  // built sRGB/AgX variants nothing used and every flight still compiled the
  // real ones mid-air. The same call also builds the two depth variants
  // compile() never covers: the key light's shadow pass and the contact
  // pass's depth override. Pixels are unchanged; only when programs are
  // built moves (to before the flight).
  const shadowSides = { [T.FrontSide]: T.BackSide, [T.BackSide]: T.FrontSide, [T.DoubleSide]: T.DoubleSide };
  const shadowDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  const depthVariants = new Map();
  // Mirrors three r160 WebGLShadowMap.getDepthMaterial: the program depends
  // on side, maps, alpha test, displacement and wireframe only.
  function shadowDepthFor(material) {
    const side = material.shadowSide !== null ? material.shadowSide : shadowSides[material.side];
    const key = [side, material.map?.channel, material.alphaMap?.channel, material.alphaTest > 0, !!material.displacementMap,
      material.wireframe].join();
    let depth = depthVariants.get(key);
    if (!depth) {
      depth = shadowDepth.clone();
      Object.assign(depth, { side, map: material.map, alphaMap: material.alphaMap, alphaTest: material.alphaTest,
        displacementMap: material.displacementMap, displacementScale: material.displacementScale,
        displacementBias: material.displacementBias, wireframe: material.wireframe });
      depthVariants.set(key, depth);
    }
    return depth;
  }
  // Each pass remembers which objects (and material versions) it has already
  // built programs for, so a compile after a chapter flight only visits what
  // the chapter just added instead of every object in the gallery.
  const seen = { scene: new WeakMap(), shadow: new WeakMap(), contact: new WeakMap() };
  function fresh(pass, pick) {
    const nodes = [];
    world.traverse(node => {
      const material = node.material;
      if (!material || !pick(node)) return;
      const print = Array.isArray(material) ? material.map(m => m.id + ':' + m.version).join() : material.id + ':' + material.version;
      if (seen[pass].get(node) === print) return;
      seen[pass].set(node, print);
      nodes.push(node);
    });
    // compile() only needs traverse(); lights and environment come from world.
    return nodes.length ? { traverse(visit) { nodes.forEach(visit); }, traverseVisible() {} } : null;
  }
  function compileDepth(target, nodes, depthFor) {
    if (!nodes) return;
    const swapped = [];
    nodes.traverse(node => { swapped.push([node, node.material]); node.material = depthFor(node); });
    renderer.setRenderTarget(target);
    try { renderer.compile(nodes, camera, world); } finally { for (const [node, material] of swapped) node.material = material; }
  }
  const single = node => !Array.isArray(node.material);
  function compileScene(waitForStill = true) {
    const previous = renderer.getRenderTarget();
    let ready = Promise.resolve();
    try {
      renderer.setRenderTarget(composer.readBuffer);
      const added = fresh('scene', () => true);
      if (added && renderer.compileAsync) ready = renderer.compileAsync(added, camera, world);
      if (key.shadow.map) compileDepth(key.shadow.map, fresh('shadow', node => single(node) && (node.isMesh || node.isLine || node.isPoints) &&
        node.castShadow && !node.customDepthMaterial), node => shadowDepthFor(node.material));
      if (contacts) {
        contacts.warm();
        compileDepth(composer.readBuffer, fresh('contact', single), () => contacts.depth);
      }
    } catch (error) {}
    renderer.setRenderTarget(previous);
    return ready.then(() => primePrograms(waitForStill));
  }
  // A program's first use asks the GPU process for its link status and
  // uniforms, a synchronous round trip that waits behind every queued frame
  // (60-120 ms mid-flight). Make that first use once the parallel link has
  // finished and nothing has drawn for a moment, so the wait lands on a still
  // view instead of a moving one.
  const primed = new WeakSet();
  function primeReady() {
    for (const program of renderer.info.programs) {
      if (primed.has(program) || !program.isReady()) continue;
      program.getUniforms(); program.getAttributes(); primed.add(program);
    }
  }
  function primePrograms(waitForStill) {
    return new Promise(resolve => {
      const check = () => {
        const fresh = renderer.info.programs.filter(program => !primed.has(program));
        if (!fresh.length) return void resolve();
        if ((waitForStill && (flight || requested || drag || performance.now() - lastTime < 240)) ||
          fresh.some(program => !program.isReady())) return void setTimeout(check, 60);
        primeReady();
        resolve();
      };
      check();
    });
  }
  async function enter(id) {
    const stop = current?.focus?.(id);
    if (!stop || focused) return null;
    if (current.shot.pan) panX = stop.station.position.x;
    overview = { yaw, pitch, magnification };
    hover();
    stop.setVisible(true);
    // Compile the wing's materials off the main thread before the camera
    // moves, so the flight does not hitch on first use.
    entering = true;
    if (warming) {
      const room = renderer.domElement.parentElement;
      room?.setAttribute('data-preparing', '');
      await warming;
      room?.removeAttribute('data-preparing');
      if (focused) return null;
      stop.setVisible(true);
    }
    try { await compileAll(stop.station, stop.root); } catch (error) {}
    if (focused) return null;
    current.prewarm?.(false);
    stop.setVisible(true);
    focused = stop;
    values = { amount: stop.amount, variant: 0 };
    setAngle(shot());
    rendered = false;
    const arrived = await moveCamera(() => pose(), 1750);
    entering = false;
    compileScene().catch(() => {});
    return arrived ? stop.amount : null;
  }
  async function leave() {
    if (!focused || returning) return false;
    hover();
    returning = true;
    const stop = focused;
    if (stop.select()) {
      values = { amount: stop.amount, variant: 0 };
      setAngle(shot());
      rendered = false;
      const distance = displayed?.target.distanceTo(focused.point(shot().target)) || 0;
      if (!await moveCamera(() => pose(), clamp(distance * 34 + 540, 690, 1440), true)) {
        returning = false;
        return false;
      }
    } else {
      values = { amount: stop.amount, variant: 0 };
      rendered = false;
    }
    homeward = true;
    const completed = await moveCamera(() => pose(current.shot, overview, null), 1500);
    homeward = false;
    returning = false;
    if (!completed) return false;
    ({ yaw, pitch, magnification } = overview);
    overview = undefined;
    focused = undefined;
    stop.setVisible(false);
    rendered = false;
    invalidate();
    return true;
  }

  function hit(event) {
    if (!ray || !current || flight || returning || (focused && !onChapterPick)) return;
    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    pointer.set(x / bounds.width * 2 - 1, 1 - y / bounds.height * 2);
    camera.updateMatrixWorld();
    ray.setFromCamera(pointer, camera);
    const control = instrument?.pick(ray);
    if (control) return control;
    if (focused && y > height - reserve) return;
    if (focused && component) {
      const radius = event.pointerType === 'touch' ? 22 : 10;
      if (component.inFrame && Math.hypot(component.x - x, component.y - y) <= radius) return component.id;
      const intersects = ray.intersectObject(component.object, true).some(intersection => {
        for (let node = intersection.object; node; node = node.parent) {
          if (!node.visible || node.material?.visible === false) return false;
          if (node === component.object) return !component.accepts || component.accepts(intersection);
        }
        return false;
      });
      if (intersects) return component.id;
    }
    for (const control of focused?.diagram.switches || []) {
      if (ray.intersectObject(control.mesh, true).some(hit => !control.accepts || control.accepts(hit))) return control;
    }
    return (focused || current).pick?.(ray);
  }
  function hover(id) {
    if (!ray || id === hovered) return;
    hovered = id;
    instrument?.hover(id);
    canvas.classList.toggle('is-over-exhibit', Boolean(id));
    (focused || current)?.highlight?.(id);
    if (!focused) options.hover?.(id);
    invalidate();
  }
  function onLeave() { hover(); }
  function onDown(event) {
    if (!current || flight || returning || drag || event.button !== 0) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    const key = hit(event);
    instrument?.press(key);
    if (key?.action === 'scrub') onChapterPick({action:'scrub', value:instrument.scrub(ray)});
    invalidate();
    drag = { dragStart: panX, id: event.pointerId, x: event.clientX, y: event.clientY, key, moved: false,
      part: key && key === component?.id ? component : undefined,
      threshold: event.pointerType === 'touch' ? 11 : 6 };
  }
  function onMove(event) {
    if (!drag) {
      if (event.pointerType !== 'touch') hover(hit(event));
      return;
    }
    if (event.pointerId !== drag.id) return;
    if (drag.key?.action === 'scrub') {
      hit(event);
      if (!flight) onChapterPick?.({action:'scrub', value:instrument.scrub(ray)});
      return;
    }
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < drag.threshold) return;
      drag.moved = true;
      canvas.classList.add('is-dragging');
    }
    if (typeof drag.key === 'object') return;
    rotate((event.clientX - drag.x) * -.0049, (event.clientY - drag.y) * .0047);
    drag.x = event.clientX;
    drag.y = event.clientY;
  }
  function onUp(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const { x, y, key, part, moved, threshold, dragStart } = drag;
    const click = event.type === 'pointerup' && !moved &&
      Math.hypot(event.clientX - x, event.clientY - y) < threshold && key &&
      !flight && (part ? component?.id === key : hit(event) === key);
    drag = undefined;
    const view = current && shot();
    if (view?.pan && !focused && moved && !flight) {
      const steps = panX / view.snap;
      const start = Math.round(dragStart / view.snap);
      const target = Math.abs(steps-start) > .22 ? start+Math.sign(steps-start) : start;
      panX = clamp(target * view.snap, ...view.pan);
      moveCamera(() => pose(), 420);
    }
    instrument?.press(undefined);
    invalidate();
    canvas.classList.remove('is-dragging');
    if (click && key.action !== 'scrub') {
      if (focused) onChapterPick?.(key);
      else options.pick?.(key);
    }
  }
  // Pinch on a trackpad (or Ctrl + wheel) to inspect the part under the pointer.
  function onLens(event) {
    if (!focused || !displayed || flight || returning || !event.ctrlKey) return;
    const bounds = canvas.getBoundingClientRect();
    if (event.clientY - bounds.top >= height - reserve) return;
    event.preventDefault();
    const before = magnification;
    const after = zoom(Math.exp(-clamp(event.deltaY,-40,40)*.016));
    if (after <= 1 || after === before) return;
    const point = new T.Vector3((event.clientX-bounds.left)/width*2-1,
      1-(event.clientY-bounds.top)/height*2, displayed.target.clone().project(camera).z);
    point.unproject(camera).sub(displayed.target);
    inspection.addScaledVector(point,(displayed.lens/before)*(1-before/after));
    inspection.clampLength(0,(shot().width || 6.55)*(shot().size || 1)*.6*(1-1/after));
  }
  function onKey(event) {
    if (current && (!options.pick || focused) && ['+', '=', '-', '0'].includes(event.key)) {
      event.preventDefault();
      if (event.key === '0') reset();
      else zoom(event.key === '-' ? 1 / 1.24 : 1.24);
      return;
    }
    const delta = { ArrowLeft: [-.105, 0], ArrowRight: [.105, 0],
      ArrowDown: [0, -.08], ArrowUp: [0, .08] }[event.key];
    if (!current || !delta) return;
    event.preventDefault();
    if (!focused && current.shot?.pan && delta[0]) stepGallery(Math.sign(delta[0]));
    else rotate(...delta);
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, onUp);
  canvas.addEventListener('wheel', onLens, {passive:false});
  canvas.addEventListener('keydown', onKey);
  const resize = new ResizeObserver(invalidate);
  resize.observe(canvas);
  const scenes = new Map();
  return {
    chapter(name) {
      if (options.walkthrough && !current) {
        focused = current = diagrams.walkway(subject);
        setAngle(shot());
        rendered = false;
        invalidate();
      }
      if (focused) {
        hover();
        component = undefined;
        const connection = focused.connect(name);
        if (focused.select(name)) {
          // The same model changing state (or a jump) cross-fades from the
          // last frame instead of popping (M4).
          fadeNext = !connection || connection.kind === 'same';
          setAngle(shot());
          values = focused.startingValues;
          rendered = false;
          const distance = displayed?.target.distanceTo(focused.point(shot().target)) || 0;
          const duration = connection ? connection.kind === 'nest' ? 1500 : 1600
            : clamp(650 + 44 * distance, 860, 1720);
          // Programs linked since the last still moment get their first use
          // here, before the camera moves, not in the middle of the flight.
          primeReady();
          const settled = moveCamera(() => pose(), duration, true, connection);
          // Neighbouring chapters were just built: compile them while idle.
          settled.then(() => compileScene()).catch(() => {});
          if (connection && flight) return { title: connection.title, settled };
        }
        return;
      }
      if (current) current.group.visible = false;
      if (!scenes.has(name)) {
        const node = group(subject);
        scenes.set(name, { group: node, ...diagrams[name](node) });
      }
      current = scenes.get(name);
      current.group.visible = true;
      if (current.prewarm && !current.warmed) {
        current.warmed = true;
        // At idle after the room is live: compile every wing's first chapters
        // so opening an exhibit never stalls on shader compilation.
        // A click during warm-up waits for it (enter() awaits `warming`)
        // with a brief "preparing" state instead of a frozen flight.
        let done;
        warming = new Promise(resolve => { done = resolve; });
        const warm = async () => {
          if (focused || flight) return setTimeout(warm, 600);
          current.prewarm(true);
          try { await compileScene(); } catch (error) {}
          if (!focused && !entering) current.prewarm(false);
          warming = null; done();
          invalidate();
        };
        setTimeout(warm, 250);
      }
      layout = undefined;
      rendered = false;
      reset();
    },
    state(amount, variant) {
      values = { amount, variant };
      rendered = false;
      invalidate();
    },
    reset,
    zoom,
    enter,
    leave,
    stepGallery,
    refreshInstrument: invalidate,
    onChapterPick(callback, read) {
      instrumentState = read;
      onChapterPick = callback;
      component = undefined;
      invalidate();
    },
    highlight: hover,
    dispose() {
      stock.clear();
      resize.disconnect();
      instrument?.dispose(); veil?.remove();
      contacts?.dispose();
      composer.dispose?.();
      sceneTarget.dispose();
      bloom.dispose();
      cancelAnimationFrame(requested);
      cancelFlight();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.removeEventListener(event, onUp);
      canvas.removeEventListener('wheel', onLens);
      canvas.removeEventListener('keydown', onKey);
      const resources = new Set();
      world.traverse(object => {
        if (object.geometry) resources.add(object.geometry);
        for (const material of [].concat(object.material || [])) {
          if (material.map) resources.add(material.map);
          resources.add(material);
        }
      });
      resources.forEach(resource => resource.dispose());
      vignette.texture.dispose();
      brushedFinish.dispose();
      castFinish.dispose();
      beadFinish.dispose();
      finishes.forEach(texture => texture.dispose());
      key.shadow.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
};
