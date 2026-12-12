window.researchScenes.slot = function slotScenes(t) {
  'use strict';

  const {T,group,stand,shot,grip,move,tag,point,archPath,plate,plane,box,bead,disk,rod,ring,tube,screen,label,
    metal,polymer,ink,fluidTexture,decal,handheld,laptop,chip,documentTile,typePlate,conduit,progressRail,
    mountingScrews,clamp,smooth,mix,cream,green,blue,ochre,wine,graphite,dark,quartz} = t;

  const shells=[0xd1cbbd,0x738297,0x914451,0x34435e];
  const carriers=['#77b4ac','#cfab6c','#b684ae','#9eb788'];
  const DMG=['#0f380f','#306230','#9bbc0f'];
  // Top of every chapter plinth built by stand(): base y -.36 + plate .153 + bevel.
  const FLOOR=-.18;
  const P=t.product;
  const plastic=(hex,r=.6)=>polymer(P(hex),r);
  // Render on the native-sized grid first so the TV magnifies whole texels.
  const landscape = document.createElement('canvas');
  landscape.width = 160;
  landscape.height = 144;
  const pixels = landscape.getContext('2d', { willReadFrequently: true });
  let landscapeKey;
  function pixelArt(c,w,h,palette,state=0) {
    const offset = Math.floor(state * 8);
    const signature = palette.join() + '/' + offset;
    if (signature !== landscapeKey) {
      landscapeKey = signature;
      const fill = (index, x, y, w, h) => {
        pixels.fillStyle = palette[index];
        pixels.fillRect(x, y, w, h);
      };
      fill(0,0,0,160,144);
      for (let i = 0; i < 65; i++) fill(2, (71*i)%160, (23*i*i)%88, 1, 1);
      for (let y = -13; y <= 13; y++) {
        const r = Math.round(Math.sqrt(169-y*y));
        fill(2,121-r,48+y,2*r,1);
      }
      for (let x = 0; x < 160; x++) {
        const ridge = Math.round(52 + Math.abs((x + offset) % 71 - 35) + 3*Math.sin(x*.34));
        fill(1,x,ridge,1,106-ridge);
        if (ridge < 68) fill(2,x,ridge,1,Math.ceil((68-ridge)*.42));
        const shore = Math.round(92 + 6*Math.sin((x+offset)*.08));
        fill(0,x,shore,1,106-shore);
      }
      fill(1,0,106,160,38);
      for (let i = 0; i < 95; i++) {
        const x = (i*83)%160;
        fill(Math.abs(x-119)<16 ? 2 : 0,x,107+(i*13)%36,2+i%9,1);
      }
    }
    c.imageSmoothingEnabled = false;
    c.drawImage(landscape, 0, 0, w, h);
  }
  function game(display,opts={}) {
    // DMG pea-green LCD: darkest, mid and lightest of the four greens.
    const { title='Link ready', piece=-1, progress=0, palette=DMG, racing=false, blank=false, blocks=-1 }=opts;
    screen(display,(c,w,h)=>{
      if(blank){c.fillStyle=palette[2];c.fillRect(0,0,w,h);}
      else pixelArt(c,w,h,palette,progress*7);
      c.fillStyle='#0f380fe8';c.fillRect(0,0,w,h*.20);
      label(c,w*.064,h*.135,title,w*.073,'#9bbc0f',670);
      if(piece>=0){
        const a=w*.5,b=h*.47,u=w*.107;
        c.fillStyle=piece?'#83c6bb':'#e8bc6c';
        c.beginPath();
        if(piece) c.roundRect(a-u*.81,b-u*.81,u*1.62,u*1.62,u*.22);
        else {c.moveTo(a,b-u);c.lineTo(a+u,b);c.lineTo(a,b+u);c.lineTo(a-u,b);c.closePath();}
        c.fill();
      }
      if(blocks>=0){
        // Receive progress drawn the way the handheld would: eight cells.
        const x0=w*.08,y0=h*.70,W=w*.84,H=h*.17,cell=W/8;
        c.fillStyle='#9bbc0f';c.fillRect(x0-w*.02,y0-h*.03,W+w*.04,H+h*.06);
        c.strokeStyle='#0f380f';c.lineWidth=w*.012;c.strokeRect(x0-w*.01,y0-h*.015,W+w*.02,H+h*.03);
        for(let i=0;i<8;i++){
          c.fillStyle=i<blocks?'#0f380f':'#8bac0f';
          c.fillRect(x0+i*cell+w*.008,y0+h*.012,cell-w*.016,H-h*.024);
        }
      }
      if(racing)for(let i=0;i<4;i++){
        c.fillStyle='#243c37';c.fillRect(w*.09,h*(.30+i*.134),w*.82,h*.082);
        const x = w*(.11+((progress*1.3+i*.16)%1)*.63), y = h*(.315+i*.134);
        c.fillStyle='#131128';
        for (const axle of [.01,.055]) c.fillRect(x+w*axle,y-.008*h,.015*w,.070*h);
        c.fillStyle=carriers[i]; c.fillRect(x,y,w*.086,h*.054);
        c.fillStyle='#fcf3da'; c.fillRect(x,y+.022*h,w*.086,.008*h);
        c.fillStyle='#303248'; c.fillRect(x+.035*w,y+.006*h,.014*w,.041*h);
        for (let row = 0; row < 4; row++) {
          c.fillStyle='#fbf5d9';
          c.fillRect(w*(.852+.017*(row%2)),y+h*(row*.02-.014),w*.017,h*.02);
        }
      }
    });
  }

  // ---- Physical control + lit readout shared by every chapter -------------
  // The draggable handle runs along grasp(); a knurled knob rides a machined
  // slot there, and a small backlit LCD on its carriage repeats the state the
  // chapter already names.
  let knurlGeometry;
  function knurled() {
    if (knurlGeometry) return knurlGeometry;
    const g = new T.CylinderGeometry(1, 1, 1, 48, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      if (Math.hypot(x, z) < .99) continue;
      const k = Math.round(Math.atan2(x, z) / (Math.PI * 2) * 48);
      const s = ((k % 2) + 2) % 2 ? .88 : 1;
      pos.setX(i, x * s); pos.setZ(i, z * s);
    }
    g.computeVertexNormals();
    return knurlGeometry = g;
  }
  function readout(parent, p, w = 1.12, h = .36, tilt = .78) {
    const housing = group(parent, p);
    housing.rotation.x = tilt;
    plate(housing, w + .12, h + .12, .06, .05, metal(P(0x3a3d42), .4), [0, -.04, 0], .014);
    plate(housing, w + .03, h + .03, .01, .02, polymer(P(0x07090a), .3), [0, .03, 0], .004);
    const art = t.makeTexture(768, Math.round(768 * h / w));
    const lit = t.display(art.texture, 'oled');
    lit.emissiveIntensity = 1.05;
    plane(housing, w, h, lit, [0, .046, 0]);
    let last;
    return {
      housing,
      set(top, big, tone = 'ok') {
        const key = top + '|' + big + '|' + tone;
        if (key === last) return;
        last = key;
        const c = art.context, W = art.image.width, H = art.image.height;
        c.fillStyle = '#050d07'; c.fillRect(0, 0, W, H);
        c.fillStyle = 'rgba(155,188,15,.07)';
        for (let x = 0; x < W; x += 5) c.fillRect(x, 0, 1, H);
        for (let y = 0; y < H; y += 5) c.fillRect(0, y, W, 1);
        const color = tone === 'alert' ? '#ff8a5c' : tone === 'dim' ? '#e8c46c' : '#b8f05a';
        c.fillStyle = color; c.textBaseline = 'top';
        c.globalAlpha = .72;
        c.font = '600 ' + Math.round(H * .2) + 'px ui-monospace, Menlo, monospace';
        c.fillText(top, W * .05, H * .09, W * .9);
        c.globalAlpha = 1;
        let size = H * .36;
        c.font = '700 ' + Math.round(size) + 'px ui-monospace, Menlo, monospace';
        let lines = [big];
        if (c.measureText(big).width > W * .9) {
          const words = big.split(' '), half = Math.ceil(words.length / 2);
          lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')];
          size = H * .25;
          c.font = '700 ' + Math.round(size) + 'px ui-monospace, Menlo, monospace';
        }
        lines.forEach((line, i) => c.fillText(line, W * .05, H * (lines.length > 1 ? .38 : .45) + i * size * 1.12, W * .9));
        art.texture.needsUpdate = true;
      }
    };
  }
  function control(parent, [from, to], opts = {}) {
    const { marks = 12, screen: showScreen = true, readoutOffset = [0, .2, -.44] } = opts;
    const [x0, y, z] = from, x1 = to[0], len = x1 - x0, cx = (x0 + x1) / 2;
    const rail = group(parent, [cx, y, z]);
    const anodized = metal(P(0x5b6065), .36), black = polymer(P(0x0c0d0f), .9);
    const body = Math.max(.08, y - .045 - FLOOR);
    box(rail, [len + .42, body, .3], anodized, [0, -.045 - body / 2, 0]);
    box(rail, [len + .08, .014, .055], black, [0, -.04, 0]);
    const tick = metal(P(0xc9c6bd), .3);
    for (let i = 0; i <= marks; i++) {
      const major = i % 4 === 0 || i === marks;
      box(rail, [.012, .006, major ? .08 : .045], tick, [-len / 2 + len * i / marks, -.043, .1 + (major ? .0175 : 0)]);
    }
    for (const s of [-1, 1]) t.fastener(rail, [s * (len / 2 + .14), -.045, 0], .03);
    const knob = group(rail, [-len / 2, 0, 0]);
    disk(knob, .05, .07, metal(P(0x9a9ea3), .3), [0, -.02, 0], 24);
    const grip = new T.MeshStandardMaterial({ color: 0x8d9196, metalness: .9, roughness: .38, flatShading: true });
    t.mesh(knob, knurled(), grip, 0, .055, 0).scale.set(.13, .1, .13);
    disk(knob, .112, .012, metal(P(0xd8d6d0), .22), [0, .109, 0], 48);
    box(knob, [.018, .004, .1], ink(P(0xffa64d)), [0, .118, -.045]);
    let panel;
    if (showScreen) {
      rod(knob, [0, .02, -.08], [0, readoutOffset[1] - .05, readoutOffset[2] + .05], .022, anodized);
      panel = readout(knob, readoutOffset);
    }
    return {
      rail, knob,
      set(amount, top, big, tone) {
        knob.position.x = -len / 2 + len * clamp(amount);
        if (panel && top !== undefined) panel.set(top, big, tone);
      }
    };
  }

  // ---- Real parts ----------------------------------------------------------
  // DMG link plug: grey shell, keyed shroud with six contacts, grip ribs and a
  // stepped strain relief. Tip points along local -x; the cord leaves at +x.
  function linkPlug(parent, p, yaw = 0) {
    const plug = group(parent, p);
    plug.rotation.y = yaw;
    const shell = plastic(0x8f8d93, .55), dark2 = plastic(0x2a2a30, .7);
    plate(plug, .42, .3, .12, .045, shell, [0, -.06, 0], .02);
    plate(plug, .14, .22, .08, .02, dark2, [-.27, -.04, 0], .01);
    const gold = metal(P(0xd8ad59), .3);
    for (let i = 0; i < 6; i++) box(plug, [.06, .008, .018], gold, [-.31, .0, (i - 2.5) * .03]);
    for (let i = 0; i < 5; i++) box(plug, [.018, .012, .24], shell, [-.1 + i * .05, .085, 0]);
    for (let i = 0; i < 4; i++) {
      const boot = disk(plug, .07 - i * .011, .05, dark2, [.235 + i * .045, 0, 0], 28);
      boot.rotation.z = Math.PI / 2;
    }
    return plug;
  }
  const cordMaterial = () => plastic(0x2f2d35, .62);

  let cartArt;
  function cartridgeLabel() {
    if (cartArt) return cartArt;
    const paper = fluidTexture(225, 220);
    screen(paper, (c, w, h) => {
      pixelArt(c, w, h, DMG);
      c.fillStyle = '#ece6d4'; c.fillRect(0, 0, w, h * .24);
      c.fillStyle = '#38254e'; c.font = 'italic bold 38px Arial'; c.fillText('Game', 18, 42);
    });
    const contacts = t.makeTexture(256, 32, (c, w, h) => {
      c.fillStyle = '#211f26'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d8ad59';
      for (let i = 0; i < 32; i++) c.fillRect(3 + i * 7.9, 4, 4.6, h - 6);
    });
    return cartArt = { label: paper.texture, contacts: contacts.texture };
  }
  // Game Pak: grey shell with the cut corner, a recessed label well framed by
  // a raised lip, grip ridges below the label and the edge connector.
  function cartridge(parent, p, size = 1, color = ochre) {
    const cart = group(parent, p);
    cart.scale.setScalar(size);
    const shell = plastic(0x9d9ba1, .58);
    const art = cartridgeLabel();
    plate(cart, .72, .85, .075, [.02, .02, .025, .12], shell, [0, -.02, 0], .012);
    plate(cart, .70, .07, .018, .01, shell, [0, .055, -.385], .006);
    for (const [w, d, x, z] of [[.6, .03, 0, -.318], [.6, .03, 0, .158], [.03, .476, -.3, -.08], [.03, .476, .3, -.08]])
      box(cart, [w, .018, d], shell, [x, .072, z]);
    plate(cart, .57, .45, .004, .01, polymer(color, .6), [0, .061, -.08], .002);
    plane(cart, .54, .42, decal(art.label), [0, .068, -.08]);
    for (let i = 0; i < 5; i++) box(cart, [.46, .011, .014], shell, [0, .072, .215 + i * .034]);
    const arrow = t.mesh(cart, new T.CylinderGeometry(.035, .035, .008, 3), shell, 0, .072, .385);
    arrow.rotation.y = Math.PI;
    plate(cart, .644, .06, .03, .01, plastic(0x24212e), [0, -.005, .43], .004);
    plane(cart, .62, .045, decal(art.contacts), [0, .03, .446], true);
    return cart;
  }
  function dock(parent, x, z, size = 1, color = shells[0]) {
    // A rubber desk cradle props the top edge so the screen faces the viewer.
    const unit = handheld(parent, [x, FLOOR + .414 * size, z], size, color);
    unit.unit.rotation.x = .14;
    const rubber = plastic(0x1f2024, .85);
    const shoe=group(parent,[x,FLOOR,z]);
    shoe.scale.setScalar(size);
    plate(shoe,1.90,2.99,.018,.155,metal(P(0x807566),.4),[0,.003,0],.004);
    plate(shoe,1.86,2.95,.018,.139,rubber,[0,.021,0],.003);
    const prop = .37 * size;
    box(parent, [1.25 * size, prop, .34 * size], rubber, [x, FLOOR + prop / 2, z - .95 * size]);
    box(parent, [1.35 * size, .05, .16 * size], rubber, [x, FLOOR + .025, z + 1.33 * size]);
    return unit;
  }
  // Link indicator bead on a handheld (unit-local), lit by colour.
  function linkLed(unit, p = [.55, .15, -1.18]) {
    const material = ink(P(0x7dff6a));
    bead(unit, .036, material, p);
    ring(unit, [p[0], p[1] - .01, p[2]], .05, .008, metal(P(0x8b8f93), .3));
    return material;
  }
  const LED = { ok: 0x7dff6a, off: 0x2b3b2d, alert: 0xff5a3c, amber: 0xffb347 };
  function pair(parent) {
    return [dock(parent,-2.71,0,1.20,shells[0]),dock(parent,2.70,0,1.20,shells[1])];
  }
  function jewel(parent,p,color) {
    // The traded item travels in a four-prong setting like a cut stone.
    const setting=group(parent,p);
    const girdle=metal(0xd2bb8a,.29);
    const facets=new T.MeshPhysicalMaterial({color,roughness:.24,
      metalness:.52,reflectivity:.82,clearcoat:1,flatShading:true,emissive:color,emissiveIntensity:.12});
    const size=.16;
    const sides=(color>>16)>0xa1?6:8;
    t.mesh(setting,new T.CylinderGeometry(.081,size,.061,sides),facets,0,.066,0);
    t.mesh(setting,new T.CylinderGeometry(size,.016,.121,sides),facets,0,-.025,0);
    ring(setting,[0,.026,0],.154,.008,girdle);
    for(const s of [-1,1])for(const k of [-1,1])
      rod(setting,[s*.095,-.026,k*.095],[s*.107,.051,k*.107],.009,girdle);
    return setting;
  }
  // Radio pulses: thin additive rings spreading from a handheld's top edge.
  function pulses(parent, p, count = 4) {
    const rings = [];
    for (let k = 0; k < count; k++) {
      const material = new T.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: .6,
        blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
      material.userData.focusGuide = true;
      const r = t.mesh(parent, new T.TorusGeometry(1, .011, 6, 112), material, ...p);
      r.rotation.x = -Math.PI / 2;
      rings.push(r);
    }
    return {
      set(phase, on) {
        rings.forEach((r, k) => {
          const f = ((phase + k / count) % 1 + 1) % 1;
          r.visible = on;
          r.scale.setScalar(.16 + 1.61 * f);
          r.material.opacity = .78 * (1 - f);
        });
      }
    };
  }

  function trade(parent){
    stand(parent,0,.05,8.9,4.5,0x425d55);
    const models=pair(parent);
    const arcs=[
      conduit(parent,[-2.73,.31,-.73],[2.67,.31,-.73],ochre,1.86),
      conduit(parent,[2.71,.31,-.61],[-2.72,.31,-.61],green,.81)
    ];
    const objects=[jewel(parent,[-2.71,.53,-.71],ochre),jewel(parent,[2.71,.50,-.71],green)];
    // The Game Link cable the radio replaces lies coiled between the two
    // handhelds: two real plugs and a loose loop of cord.
    const cordY=FLOOR+.045;
    linkPlug(parent,[-.95,FLOOR+.07,.95],0);
    linkPlug(parent,[.95,FLOOR+.07,.95],Math.PI);
    tube(parent,[[-.62,cordY,.95],[-.25,cordY,1.22],[.25,cordY+.02,1.18],[.55,cordY+.01,.78],[.05,cordY+.05,.5],
      [-.5,cordY+.01,.72],[-.35,cordY+.06,1.12],[.25,cordY,1.27],[.62,cordY,.95]],.034,cordMaterial());
    typePlate(parent,[0,FLOOR+.005,1.62],1.28,'LINK CABLE',{height:.19,ground:'#292539'});
    const leds=[];
    for (const { unit } of models) {
      plate(unit,.31,.14,.05,.04,metal(0xbda989),[0,-.03,-1.395],.009);
      leds.push(linkLed(unit));
    }
    const waves=[pulses(parent,[-2.71,.62,-1.05]),pulses(parent,[2.70,.62,-1.05])];
    const axis=[[-2.62,.16,2.02],[2.62,.16,2.02]];
    const knob=control(parent,axis);
    let last;

    return {
      ports: { serial: objects[0] },
      carry: { serial: () => ({ node: objects[0], width: .352 }) },
      switches: models.flatMap(m=>m.switches),
      part: objects[0],
      shot:{...shot([0,.58,0],9.45,5.12,.13,.61),minPitch:.22},
      grasp:({amount})=>grip(...axis,amount),
      update({amount,variant}){
        const step=variant===2?0:amount;
        objects.forEach((object,i)=>{
          object.rotation.y=step*Math.PI*.83+i*.7;
          object.rotation.z=.48*Math.cos(step*Math.PI)*(i?-1:1);
          move(object,arcs[i].move(step));
          arcs[i].packet.visible=variant!==2&&step<.9;
        });
        waves.forEach((w,i)=>w.set(amount*2.4+i*.5,variant!==2));
        leds.forEach(m=>m.color.setHex(variant===2?LED.alert:LED.ok));
        models.forEach(({unit},i)=>{unit.rotation.y=variant===2?(i?-.22:.22):0;});
        const key=[variant,step>.85].join(':');
        if(key!==last){
          last=key;
          models.forEach(({display},i)=>game(display,{title:variant===2?'Waiting for link':variant===1?'Emulator A':i?'Emulator B':'Emulator A',
            piece:step>.85?1-i:i,blank:variant===2}));
        }
        const note=variant===2?'No emulated cable':'Same bytes as the cable';
        knob.set(amount,['Mixed emulators','Same emulator','Link absent'][variant],note,variant===2?'alert':'ok');
        return [tag([-2.71,.48,1.28],'Host'),tag([2.68,.48,1.28],'Guest'),
          tag([0,.62,.95],note,'light')];
      }
    };
  }

  function first(parent){
    stand(parent,0,0,8.33,3.4,0x435d54);
    // One large handheld; the Game Link plug slides in from the right into the
    // EXT socket on its side. The socket LED is the cable check.
    const size=1.3, ux=-.9, uz=-.1;
    const player=handheld(parent,[ux,FLOOR+.21*size,uz],size,shells[0]);
    const socketX=ux+.845*size, socketZ=uz-.8*size, socketY=FLOOR+.17*size;
    box(parent,[.07,.13,.3],plastic(0x15141a,.8),[socketX+.02,socketY,socketZ]);
    for(let i=0;i<6;i++)box(parent,[.02,.012,.012],metal(P(0xd8ad59),.3),[socketX+.05,socketY,socketZ+(i-2.5)*.035]);
    const checkpoint=bead(parent,.06,ink(ochre),[socketX-.32,FLOOR+.21*size+.2,socketZ-.36]);
    checkpoint.scale.y=.55;
    ring(parent,[checkpoint.position.x,checkpoint.position.y-.015,checkpoint.position.z],.085,.012,metal(P(0x8b8f93),.3));
    const halo=new T.MeshBasicMaterial({color:0xffc078,transparent:true,opacity:.0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
    const glow=t.mesh(parent,new T.CircleGeometry(.32,40),halo,checkpoint.position.x,checkpoint.position.y+.005,checkpoint.position.z);
    glow.rotation.x=-Math.PI/2;
    const plug=linkPlug(parent,[2.6,socketY+.03,socketZ],0);
    plug.scale.setScalar(1.5);
    const cord=cordMaterial();
    t.mesh(plug,new T.CylinderGeometry(.034,.034,3.2,20),cord,1.95,0,0).rotation.z=Math.PI/2;
    tube(plug,[[3.5,0,0],[3.9,-.02,.05],[4.15,-.25,.35],[4.25,-.65,.7]],.034,cord);
    const seated=socketX+.47, far=2.9;
    const axis=[[-1.95,.19,1.28],[2.4,.19,1.28]];
    const knob=control(parent,axis);
    let key;
    return {
      shotStyle:'macro',
      ports: { cable: checkpoint },
      switches: player.switches,
      part: checkpoint,
      shot:shot([.35,.45,-.25],7.9,5.1,.15,.57),
      grasp:({amount})=>grip(...axis,amount),
      update({amount,variant}){
        const past=amount>.60;
        const progress=clamp(amount+(variant?-.35:.27));
        plug.position.x=mix(far,seated,smooth((progress-.34)/.48));
        const color=past?(variant?0xff5a3c:0x7dff6a):(progress>.8?0xffd27a:0xc59551);
        checkpoint.material.color.set(color);
        halo.color.set(color); halo.opacity=past?.55:.12;
        glow.scale.setScalar(past?1.25:.6);
        const next=[past,variant].join(':');
        if(key!==next){
          key=next;
          game(player.display,{title:past?(variant?'Link missed':'Game sees link'):'Open multiplayer'});
        }
        const text=past?(variant?'Link missed':'Cable detected'):'Cable check';
        knob.set(amount,['Link already made','Link arrives late'][variant],text,past&&variant?'alert':past?'ok':'dim');
        return [tag([checkpoint.position.x,.95,checkpoint.position.z],text,past&&variant?'alert':'light')];
      }
    };
  }

  function host(parent){
    stand(parent,0,0,8.33,4.02,0x46625a);
    const start=-3.17,end=3.14;
    // Seven real frames of the game on a machined carrier: a frame lights
    // when the host clock has passed it.
    const art=t.makeTexture(320,288,c=>pixelArt(c,320,288,DMG));
    art.texture.magFilter=T.NearestFilter;
    const lit=t.display(art.texture,'oled'); lit.emissiveIntensity=.9;
    const held=t.display(art.texture,'oled'); held.emissive.setHex(0xffc382); held.emissiveIntensity=1.1;
    const off=new T.MeshStandardMaterial({color:0x29331f,map:art.texture,roughness:.5,metalness:0});
    plate(parent,7.25,1.62,.05,.08,metal(P(0x8f969a),.34),[(start+end)/2,FLOOR,-.04],.015);
    const frames=[];
    for(let i=0;i<7;i++){
      const x=mix(start,end,i/6);
      plate(parent,.78,1.24,.05,.05,plastic(0x1a1b20,.45),[x,FLOOR+.065,0],.012);
      frames.push(plane(parent,.64,.575,off,[x,FLOOR+.13,-.22]));
      typePlate(parent,[x,FLOOR+.13,.39],.48,String(i+1),{height:.3,mono:true});
    }
    // Host clock carriage: a turned dial whose hand sweeps as it travels.
    const puck=group(parent,[start,.12,-1.17]);
    plate(puck,.53,.52,.18,.057,metal(P(0x6f8f86),.35),[0,0,0],.034);
    // Input carriage carries the A button that was pressed.
    const reply=group(parent,[start,.2,.72]);
    plate(reply,.39,.41,.12,.054,metal(P(0x8a8d92),.35),[0,0,0],.026);
    const enamel=new T.MeshPhysicalMaterial({color:0x981744,roughness:.47,clearcoat:.2,clearcoatRoughness:.44});
    disk(reply,.15,.05,plastic(0x35343e,.8),[0,.16,0],36);
    const button=disk(reply,.12,.07,enamel,[0,.2,0],48);
    for(const sled of [reply,puck]){
      const silver=metal(0xbabaa9,.56);
      disk(sled,.153,.031,silver,[0,.21,0]);
      disk(sled,.132,.026,polymer(0x1b1920),[0,.227,0]);
      ring(sled,[0,.244,0],.101,.006,silver);
      const arm=group(sled,[0,.245,0]);
      box(arm,[.020,.007,.104],metal(sled===reply?0xae783e:0x6db6c8,.57),[0,0,-.04]);
      sled.hand=arm;
      for (const side of [-1,1]){
        const sleeve=disk(sled,.048,.35,silver,[0,.082-sled.position.y,side*.135]);
        sleeve.rotation.z=Math.PI/2;
        rod(parent,[start,.082,sled.position.z+side*.135],[end,.082,sled.position.z+side*.135],.025,silver);
      }
    }
    button.position.y=.3;
    const frameMarks=[.02,1.52].map((x,i)=>{
      plate(parent,.71,1.59,.019,.061,polymer(i?0x4e6783:0x79543e,.87),[x,FLOOR+.005,-.08],.007);
      typePlate(parent,[x,FLOOR+.01,-1.62],1.14,i?'Next frame':'This frame',{height:.29});
      return rod(parent,[x,.105,-1.34],[x,.105,.94],.03,ink(i?0x577090:0x7ea4b7));
    });
    const axis=[[start,.28,1.5],[end,.28,1.5]];
    const knob=control(parent,axis,{marks:30});
    return{
      shotStyle:'orbit',
      part: reply,
      shot:shot([0,.6,-.17],8.02,5.49,.08,.57),
      grasp:({amount})=>grip(...axis,amount),
      update({amount,variant}){
        const cursor=variant?(amount<.36?amount/.72:amount<.72?.5:.5+.5*(amount-.72)/.28):amount;
        const holding=variant&&amount>.36&&amount<.72;
        puck.position.x=mix(start,end,cursor);
        puck.hand.rotation.y=-Math.PI*8*cursor;
        const land=clamp(amount/(variant?.71:.48));
        reply.hand.rotation.y=-Math.PI*4*land;
        reply.position.x=mix(start,variant?1.52:.02,Math.min(1,land));
        button.position.y=land>=1?.2:.3;
        frames.forEach((f,i)=>{f.material=cursor>=i/6-.001?(holding&&i===3?held:lit):off;});
        const landed=amount>(variant?.71:.48);
        frameMarks.forEach((bar,i)=>bar.material.color.setHex(i===Number(variant)&&landed?0xffc382:0x698597));
        const text=variant?'Late input':'On-time input';
        knob.set(amount,'Host clock',text,holding?'dim':'ok');
        return [tag([puck.position.x,.59,-1.26],'Host clock','light'),
          tag([reply.position.x,.528,.79],text)];
      }
    };
  }
  function players(parent){
    stand(parent,0,0,8.6,4.4,0x425d55);
    // Four handhelds fanned on an arc, tops pointing out from one centre.
    const size=.88, C=[0,4.1], R=4.35, angles=[-.66,-.22,.22,.66];
    const at=(i,L,h=0)=>{const a=angles[i],x=C[0]+R*Math.sin(a),z=C[1]-R*Math.cos(a),phi=-a;
      return [x+L*Math.sin(phi),h,z+L*Math.cos(phi)];};
    const machines=angles.map((a,i)=>{
      const [x,,z]=at(i,0);
      const m=handheld(parent,[x,FLOOR+.21*size,z],size,shells[i]);
      m.unit.rotation.y=-a;
      m.led=linkLed(m.unit);
      return m;
    });
    // The one physical Game Pak, seated in the host's slot and lit from below.
    const hostCartridge=cartridge(machines[0].unit,[0,-.07,-1.58],1.3,wine);
    const glowArt=t.makeTexture(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,4,64,64,62);
      g.addColorStop(0,'rgba(255,214,140,.9)');g.addColorStop(1,'rgba(255,214,140,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
    const glow=plane(machines[0].unit,1.9,1.4,new T.MeshBasicMaterial({map:glowArt.texture,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,opacity:.7}),[0,-.19,-1.62]);
    const from=at(0,-1.58*size,FLOOR+.25);
    const guest=machines.slice(1).map((_,i)=>{
      const to=at(i+1,-.6*size,FLOOR+.45);
      return {route:conduit(parent,from,to,i===0?green:blue,.66+.37*i),
        data:cartridge(parent,from,.33,green)};
    });
    const axis=[[-2.76,.19,2.45],[2.76,.19,2.45]];
    const knob=control(parent,axis);
    let last;
    return{
      shotStyle:'overhead',
      switches: machines.flatMap(m=>m.switches.map(({mesh})=>({mesh,action:"play"}))),
      part: hostCartridge,
      shot:shot([0,.4,0],8.4,6.17,-.03,1.04),
      grasp:({amount})=>grip(...axis,amount),
      update({amount}){
        const arrived=guest.map(({route,data},i)=>{
          const f=clamp(amount*1.66-i*.17);
          move(data,route.move(f));
          data.visible=amount<.75&&f<1;
          route.packet.visible=data.visible;
          return f>=1;
        });
        glow.material.opacity=.45+.5*amount;
        machines.forEach((m,i)=>m.led.color.setHex(i===0||arrived[i-1]?LED.ok:LED.off));
        const frame=Math.floor(clamp((amount-.58)/.42)*17);
        const k=frame+'/'+arrived.join();
        if(last!==k){
          last=k;
          machines.forEach(({display},i)=>game(display,{title:i?'Guest '+i:'Host cartridge',progress:frame/17,
            racing:amount>.45&&(i===0||arrived[i-1]),blank:i>0&&!arrived[i-1]}));
        }
        const text=amount>.75?'Same four local states':'Small download';
        knob.set(amount,'Only physical cartridge',text);
        return [tag([from[0],.87,from[2]],'Only physical cartridge','light'),
          tag([1.37,1.04,1.77],text)];
      }
    };
  }
  function send(parent){
    stand(parent,0,.05,8.9,4.5,0x425d55);
    const models=pair(parent);
    const leds=models.map(({unit})=>linkLed(unit));
    const card=cartridge(parent,[-2.67,.32,-.80],.78,blue);
    const manual=documentTile(parent,[-2.63,.37,-.78],'Book',cream,.57,.68);
    const save=documentTile(parent,[2.61,.25,-.68],'Save',ochre,.59,.46);
    // A real desk bin: open perforated steel can with a rolled rim.
    const can=new T.MeshStandardMaterial({color:0x9a9ea3,metalness:.85,roughness:.38,side:T.DoubleSide});
    const binX=.18,binZ=1.0;
    t.mesh(parent,new T.CylinderGeometry(.46,.38,.62,48,1,true),can,binX,FLOOR+.31,binZ);
    disk(parent,.38,.02,metal(P(0x6d7175),.4),[binX,FLOOR+.01,binZ],48);
    ring(parent,[binX,FLOOR+.62,binZ],.46,.018,metal(P(0xc4c7cb),.25));
    for(let i=0;i<3;i++)ring(parent,[binX,FLOOR+.14+i*.16,binZ],.39+i*.026,.006,metal(P(0x7e8287),.4));
    typePlate(parent,[binX,FLOOR+.005,1.62],.87,'Recycle bin');
    const a=[-2.64,.27,-.71],b=[2.62,.34,-.62];
    const arc=conduit(parent,a,b,green,1.46);
    const axis=[[-2.75,.21,2.05],[2.73,.21,2.05]];
    const knob=control(parent,axis,{marks:8});
    let last;
    return{
      shotStyle:'eye',
      switches: models.flatMap(m=>m.switches),
      part: models[1].surface,
      shot:shot([0,.75,0],8.87,5.77,.17,.60),
      grasp:({amount})=>grip(...axis,amount),
      update({amount,variant}){
        const disconnected = amount >= .46 && (variant || amount < .66);
        const max = amount < .46 ? amount / .92 : disconnected ? .50 : .50 + .50 * (amount - .66) / .34;
        const stored = amount < .16 ? 0 : Math.floor(clamp(max) * 8 + .00001);
        arc.packet.visible = !disconnected;
        leds.forEach(m=>m.color.setHex(disconnected?LED.alert:LED.ok));
        card.rotation.z=.19*Math.sin(2*Math.PI*max);
        manual.rotation.z=card.rotation.z*.83;
        const q=arc.move(max);move(card,q);move(manual,[q[0]+.26,q[1]+.24,q[2]]);
        move(save,archPath([2.60,.24,-.61],[binX,FLOOR+.2,binZ],clamp((amount-.17)*2.4),.9));
        const key=stored+'/'+disconnected;
        if(last!==key){
          last=key;
          game(models[0].display,{title:'Send game'});
          game(models[1].display,{title:stored===8?'Game received':amount>.14?'Receiving':'Accept first',blocks:stored});
        }
        const text=stored+' / 8 example blocks';
        knob.set(amount,['Reconnect','Stay offline'][variant],text,disconnected?'alert':'ok');
        return [tag([2.62,1.05,-.45],text,'light'),
          ...(disconnected?[tag([.15,1.38,-.46],'Link dropped','alert')]:[])];
      }
    };
  }
  function palette(parent){
    stand(parent,0,-.08,7.81,4.44,0x4c665a);
    const console=handheld(parent,[-1.93,.01,-.14],1.42,shells[0]);
    // The magnified view: one lit panel showing each pixel as it looks under
    // a microscope (DMG cells cast a shadow; colour screens split into RGB).
    const board=group(parent,[1.87,-.04,-.26]);
    t.chassis(board,3.51,2.91,.19,.105,metal(graphite),[0,0,0],.04);
    const cols=12,rows=10,cell=96;
    const micro=t.makeTexture(cols*cell,rows*cell);
    const panel=plane(board,3.24,2.7,t.display(micro.texture,'oled'),[0,.262,0]);
    panel.material.emissiveIntensity=1.0;
    const cover=plate(board,3.3,2.76,.006,.03,t.glass(0x161a20,.08),[0,.268,0],.003);
    cover.castShadow=false;
    const samples=[
      [0x37583c,0x879556,0xc6d083],
      [0x266c65,0xa55f8a,0xf0c88b],
      [0x376c9b,0x5aaa84,0xe7c785]
    ];
    // Loupe held over the marked region of the handheld screen.
    const lens=group(parent,[-1.59,.78,-1.16]);
    ring(lens,[0,0,0],.36,.035,metal(P(0x2b2d31),.35));
    plate(lens,.7,.7,.004,.35,t.glass(0xdfe8ee,.18),[0,-.002,0],.002).castShadow=false;
    rod(lens,[.36,0,.0],[1.05,-.12,.55],.035,metal(P(0x2b2d31),.4));
    rod(parent,[-.54,.66,-.61],[-.54,FLOOR,-.61],.03,metal(P(0x9a9ea3),.3));
    disk(parent,.22,.04,metal(P(0x3a3d42),.4),[-.54,FLOOR+.02,-.61],40);
    const axis=[[.39,.47,1.68],[3.38,.47,1.68]];
    const knob=control(parent,axis);
    let last, drawn;
    let gridPalette = -1;
    let gridPixels;
    return{
      shotStyle:'macro',
      switches: console.switches,
      part: panel,
      shot:shot([.7,.5,-.1],8.37,5.53,.18,.69),
      grasp:({amount})=>grip(...axis,amount),
      update({amount,variant}){
        const key=[variant,amount>.86].join(':');
        if(last!==key){
          last=key;
          game(console.display,{title:['Game Boy','Game Boy Color','Game Boy Advance'][variant],
            palette:samples[variant].map(n=>'#'+n.toString(16)),piece:-1});
          const {context:c,image} = console.display;
          c.save();c.strokeStyle='#fddca1';c.lineWidth=3;c.strokeRect(image.width*.64,image.height*.24,image.width*.24,image.height*.24);c.restore();
          console.display.texture.needsUpdate=true;
        }
        if(gridPalette!==variant){
          gridPalette=variant;
          gridPixels=pixels.getImageData(0,0,160,144).data;
        }
        const shown=Math.min(cols,Math.ceil(amount*cols-1e-6));
        const draw=variant+'/'+shown;
        if(drawn!==draw){
          drawn=draw;
          const c=micro.context;
          c.fillStyle='#07080a';c.fillRect(0,0,cols*cell,rows*cell);
          for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
            const x=i*cell,y=j*cell;
            if(i>=shown){
              c.fillStyle='#16181d';c.fillRect(x+6,y+6,cell-12,cell-12);
              continue;
            }
            const idx=(Math.floor(103+i*3.1)+160*Math.floor(35+j*3.45))*4;
            const r=gridPixels[idx],g=gridPixels[idx+1],b=gridPixels[idx+2];
            if(variant===0){
              // Reflective DMG: grey-green substrate, dark cells with a soft drop shadow.
              c.fillStyle='#b9c48a';c.fillRect(x,y,cell,cell);
              c.fillStyle='rgba(30,40,20,.28)';c.fillRect(x+14,y+14,cell-14,cell-14);
              c.fillStyle=`rgb(${r},${g},${b})`;c.fillRect(x+7,y+7,cell-16,cell-16);
              c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x+7,y+7,cell-16,5);
            }else{
              // Backlit colour LCD: three vertical sub-pixels per cell.
              const sw=(cell-14)/3;
              [[r,0,0],[0,g,0],[0,0,b]].forEach(([R,G,B],s)=>{
                c.fillStyle=`rgb(${Math.max(R,18)},${Math.max(G,18)},${Math.max(B,18)})`;
                c.fillRect(x+6+s*(sw+1),y+6,sw-1,cell-12);
              });
            }
          }
          micro.texture.needsUpdate=true;
        }
        board.scale.z=variant===2?.80:1;
        const text=amount>.86?'Saved palette restored':'Display settings';
        knob.set(amount,['Game Boy','Game Boy Color','Game Boy Advance'][variant],text);
        return [tag([1.82,.67,-1.96],'Same display enlarged','light'),
          tag([-1.93,.52,1.77],text)];
      }
    };
  }
  function tv(parent){
    stand(parent,0,0,8.13,3.55,0x425f55);
    // A flat-panel TV on two blade feet: thin bezel, rear electronics bulge,
    // power LED. The handheld feeds it through an HDMI-style lead.
    const tvZ=-.75, tvY=.16;
    const set=group(parent,[0,tvY,tvZ]); set.rotation.x=Math.PI/2-.03;
    const body=plastic(0x18181c,.42), back=plastic(0x232327,.7);
    plate(set,5.99,3.29,.14,.06,body,[0,-.12,-1.75],.02);
    plate(set,4.1,2.1,.3,.22,back,[0,-.45,-1.85],.05);
    plate(set,5.92,3.22,.012,.05,polymer(P(0x050506),.3),[0,.035,-1.75],.004);
    const checker=fluidTexture(850,472,1.25);
    const screenPanel = plane(set,5.70,3.0,t.display(checker.texture,'oled'),[0,.058,-1.75]);
    screenPanel.material.emissiveIntensity=1.05;
    const ar=t.glass(0x111219,.066);
    ar.roughness=.20; ar.clearcoatRoughness=.175;
    plate(set,5.74,3.04,.004,.03,ar,[0,.062,-1.75],.002).castShadow=false;
    disk(set,.018,.012,ink(P(0xff5533)),[2.7,.065,-.17],16);
    const feet=metal(P(0x2c2d31),.35);
    for(const s of [-1,1]){
      box(parent,[.08,.42,.08],feet,[s*2.45,FLOOR+.21,tvZ-.02]);
      box(parent,[.13,.045,1.05],feet,[s*2.45,FLOOR+.022,tvZ+.12]);
    }
    const slotUnit=handheld(parent,[2.75,FLOOR+.21*.62,.82],.62,shells[0]);
    slotUnit.unit.rotation.y=-.35;
    tube(parent,[[2.45,FLOOR+.05,.12],[2.1,FLOOR+.04,-.3],[1.5,FLOOR+.05,-.75],[1.1,FLOOR+.25,-1.1],[.9,.3,-1.0]],.03,cordMaterial());
    const sound=group(parent);
    const headphones=group(sound,[-2.45,.82,.6]);
    const loop=t.mesh(headphones,new T.TorusGeometry(.83,.061,28,128,Math.PI),metal(0xaabcb0),0,.38,0);
    for(const s of [-1,1]){
      const cup=disk(headphones,.246,.29,polymer(graphite),[s*.79,.32,0]);
      cup.rotation.z=s*Math.PI/2;
      cup.scale.z=.82;
      t.ring(cup,[0,.149,0],.192,.060,polymer(0x241f24,.75));
      disk(cup,.229,.043,metal(0x8f8d92,.61),[0,-.151,0]);
      t.ring(cup,[0,-.165,0],.217,.008,polymer(dark));
      for(const side of [-1,1]){
        rod(headphones,[s*.81,.63,0],[s*.79,.37,side*.21],.025,metal(0xc1bbab));
      }
    }
    const pad=t.mesh(headphones,new T.TorusGeometry(.814,.079,20,72,1.6),polymer(dark,.94),0,.38,0);
    pad.rotation.z=.77;pad.scale.z=1.94;
    // Headphone stand: weighted base, post and a padded cradle.
    disk(sound,.36,.05,metal(P(0x3a3d42),.4),[-2.45,FLOOR+.025,.6],48);
    rod(sound,[-2.45,FLOOR,.6],[-2.45,.82+1.18,.6],.035,metal(P(0x9a9ea3),.3));
    box(sound,[.12,.06,.32],polymer(P(0x1d1d21),.8),[-2.45,.82+1.2,.6]);
    const pipes=[
      conduit(sound,[-.3,FLOOR+.1,-.45],[-2.1,1.0,.6],ochre,1.43),
      conduit(sound,[.3,FLOOR+.1,-.45],[-2.0,.85,.6],green,.42)
    ];
    const axis=[[-2.46,.22,1.62],[2.46,.22,1.62]];
    const knob=control(parent,axis,{marks:23});
    let drawn;
    return{
      shotStyle:'eye',
      part: () => !sound.visible ? {object:screenPanel,anchor:[2.75,1.34,0]} : headphones,
      shot:shot([0,1.45,-.4],7.6,5.6,.04,.39),
      grasp:({amount})=>grip(...axis,amount),
      update({amount,variant}){
        sound.visible=Boolean(variant);
        const key=variant?'audio':amount.toFixed(3);
        if(drawn!==key){
          drawn=key;
          game(slotUnit.display,{title:['TV fit','Audio wait'][variant]});
          screen(checker,(c,w,h)=>{
            c.fillStyle='#050506';c.fillRect(0,0,w,h);
            const factor=variant?.6:(1+amount*4)/5;
            const rh=h*factor,rw=rh*160/144;
            const x=(w-rw)/2,y=(h-rh)/2;
            c.save();c.translate(x,y);pixelArt(c,rw,rh,DMG,0);c.restore();
            if(variant){c.fillStyle='rgba(5,5,6,.55)';c.fillRect(0,0,w,h);}
          });
        }
        if(variant){
          pipes[0].move(amount);
          pipes[1].move(clamp(amount*1.36));
          const text=amount>.74?'About 60 ms less delay added by Slot':'Revised AAC path';
          knob.set(amount,'Audio wait',text);
          return [tag([-1.2,2.3,.1],'Previous audio wait'),
            tag([-.38,.81,.99],text,'light')];
        }
        const text=(1+4*amount).toFixed(1)+'× width and height · modeled';
        knob.set(amount,'TV fit',(1+4*amount).toFixed(1)+'×');
        return [tag([-1.35,3.75,-.75],text,'light')];
      }
    };
  }

  function rig(parent){
    stand(parent,0,.20,8.52,4.42,0x486359,-.53);
    const main=laptop(parent,[0,-.28,-1.25],.77);
    const xs=[-2.7,-.9,.9,2.7], uz=.45, size=.72, uy=FLOOR+.05+.21*size;
    const nest=metal(P(0x9aa0a6),.32), jaw=plastic(0x26272c,.75);
    const strips=[];
    const testers=xs.map((x,i)=>{
      // Each handheld sits in a machined nest with two clamp jaws.
      plate(parent,1.42,2.15,.04,.06,nest,[x,FLOOR,uz],.01);
      for(const s of [-1,1])box(parent,[.1,.16,.7],jaw,[x+s*.66,FLOOR+.12,uz]);
      const strip=ink(P(0x7dff6a));
      box(parent,[1.1,.03,.035],strip,[x,FLOOR+.06,uz+1.09]);
      strips.push(strip);
      return handheld(parent,[x,uy,uz],size,shells[i]);
    });
    // Gantry: two posts and an aluminium extrusion carrying one solenoid
    // pusher above each A button, each wired back to the Mac.
    const alu=metal(P(0xb7bcc2),.3), slotDark=polymer(P(0x1b1c20),.8);
    const by=1.75, bz=uz+.37*size;
    for(const s of [-1,1]){
      box(parent,[.16,by-FLOOR,.16],alu,[s*3.75,(by+FLOOR)/2,bz]);
      box(parent,[.4,.05,.5],alu,[s*3.75,FLOOR+.025,bz]);
    }
    box(parent,[7.66,.17,.17],alu,[0,by,bz]);
    for(const y of [-.04,.04])box(parent,[7.6,.02,.02],slotDark,[0,by+y,bz+.086]);
    const coil=metal(P(0xb87333),.32), steel=metal(P(0xc9cbd1),.24), rubber=plastic(0x18181b,.9);
    const pins=[], lamps=[];
    xs.forEach((x,i)=>{
      const ax=x+.51*size;
      box(parent,[.3,.22,.08],alu,[ax,by-.12,bz+.1]);
      disk(parent,.13,.4,steel,[ax,by-.4,bz],36);
      disk(parent,.136,.24,coil,[ax,by-.4,bz],36);
      const lamp=ink(P(0x7dff6a));
      bead(parent,.035,lamp,[ax+.0,by-.4,bz+.14]);
      lamps.push(lamp);
      const pin=group(parent,[ax,.42,bz]);
      disk(pin,.05,.05,rubber,[0,0,0],24);
      disk(pin,.026,1.0,steel,[0,.52,0],20);
      pins.push(pin);
      tube(parent,[[ax,by-.2,bz-.06],[ax*.8,by+.25,bz-.4],[ax*.45,1.0,-1.5],[ax*.15,.05,-1.95]],.016,plastic(0x2a2a30,.6));
    });
    const router=group(parent,[3.3,FLOOR,-1.55]);
    plate(router,1.0,.6,.16,.08,plastic(0xe8e6e1,.5),[0,0,0],.02);
    for(const s of [-1,1])rod(router,[s*.38,.15,-.22],[s*.46,.95,-.3],.025,plastic(0x2a2a30,.6));
    const routerLeds=[];
    for(let i=0;i<4;i++){const m=ink(P(0xffb347));bead(router,.022,m,[-.3+i*.2,.12,.3]);routerLeds.push(m);}
    const signal=conduit(parent,[-2.63,.23,.0],[2.74,.21,.0],green,1.03);
    const axis=[[-3.44,.20,2.32],[3.44,.20,2.32]];
    const knob=control(parent,axis);
    let snapshot;

    return{
      shotStyle:'orbit',
      switches: testers.flatMap(m=>m.switches),
      part: signal.packet,
      shot:shot([0,.85,-.1],9.7,6.4,.16,.58),
      grasp:({amount})=>grip(...axis,amount),
      update({amount,variant}){
        const v=amount>.68,n=Math.floor(amount*7);
        const diverged=variant===1&&v;
        pins.forEach((pin,i)=>{
          const press=Math.sin((amount*7-Math.floor(amount*7))*Math.PI);
          testers[i].switches[0].mesh.position.y=.172-.013*press;
          const bad=diverged&&i===2;
          pin.position.y=.42-.2*press+(bad?.34:0);
          const color=bad?LED.alert:variant===2?LED.amber:LED.ok;
          lamps[i].color.setHex(color);
          strips[i].color.setHex(bad?LED.alert:variant===2?LED.amber:amount>.05?LED.ok:LED.off);
        });
        router.visible=variant===2;
        signal.packet.visible=variant!==2;
        signal.move(amount);
        if(snapshot!==n+variant*10){
          snapshot=n+variant*10;
          testers.forEach(({display},i)=>game(display,{title:diverged&&i===2?'Mismatch':'Player '+(i+1),progress:(n-(diverged&&i===2?1:0))/7,racing:true}));
          game(main.display,{title:variant===2?'Diagnostic only':'Test controller'});
        }
        const text=diverged?'One state differs':'Compare about once a second';
        knob.set(amount,['Direct handheld radio','Compare game state','Router test'][variant],text,diverged?'alert':variant===2?'dim':'ok');
        return [tag([-3.75,2.15,bz],['Direct handheld radio','Compare game state','Router test'][variant],'light'),
          tag([1.8,.5,1.95],text,diverged?'alert':'dark')];
      }
    };
  }
  function results(parent){
    const counts=[8,6,6,6,2];
    const labels=['Kart','Crystal','Red','One cart','Send'];
    stand(parent,0,0,8.63,4.06,0x3c594e);
    // Stepped rack of test Game Paks: one cartridge per direct-radio check.
    // A passed check lifts its cartridge out of the slot and lights its lamp.
    const total=28, pitch=.58, x0=-1.6;
    const shelf=metal(P(0x8e959b),.34), groove=polymer(P(0x15161a),.8);
    const slots=[];
    counts.forEach((count,row)=>{
      const z=(row-2)*.66, y=FLOOR+(4-row)*.2;
      if(y>FLOOR+.01)box(parent,[5.9,y-FLOOR,.6],shelf,[.55,(y+FLOOR)/2,z]);
      box(parent,[5.9,.014,.62],metal(P(0xa9afb4),.3),[.55,y+.007,z]);
      box(parent,[count*pitch-.04,.012,.12],groove,[x0+(count-1)*pitch/2,y+.016,z]);
      typePlate(parent,[-2.86,y+.02,z],1.30,labels[row],{height:.32});
      for(let i=0;i<count;i++)slots.push([x0+i*pitch,y,z]);
    });
    // Instanced parts: shell, label and lamp.
    const proto=plate(parent,.5,.56,.07,[.02,.02,.02,.09],plastic(0x9d9ba1,.58),[0,0,0],.01);
    parent.remove(proto);
    const bodies=new T.InstancedMesh(proto.geometry,proto.material,total);
    const art=cartridgeLabel();
    const labelMat=new T.MeshBasicMaterial({map:art.label,toneMapped:false});
    const faces=new T.InstancedMesh(new T.PlaneGeometry(.4,.34),labelMat,total);
    const lampMat=new T.MeshBasicMaterial({toneMapped:false});
    const lamps=new T.InstancedMesh(new T.SphereGeometry(.04,20,12),lampMat,total);
    for(const m of [bodies,faces,lamps]){m.castShadow=m===bodies;m.receiveShadow=m===bodies;parent.add(m);}
    const tilt=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2-.12,0,0));
    const one=new T.Vector3(1,1,1), M=new T.Matrix4(), L=new T.Matrix4(), O=new T.Matrix4();
    const faceOffset=new T.Matrix4().compose(new T.Vector3(0,.09,-.06),new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0)),one);
    const lampOffset=new T.Matrix4().makeTranslation(.17,.06,-.25);
    const color=new T.Color();
    let lastN=-1;
    function place(n){
      slots.forEach(([x,y,z],j)=>{
        const up=j<n?.2:0;
        M.compose(new T.Vector3(x,y+.27+up,z),tilt,one);
        bodies.setMatrixAt(j,M);
        faces.setMatrixAt(j,L.multiplyMatrices(M,faceOffset));
        lamps.setMatrixAt(j,O.multiplyMatrices(M,lampOffset));
        lamps.setColorAt(j,color.setHex(j<n?0x9dff7a:0x22302a));
        faces.setColorAt(j,color.setHex(j<n?0xffffff:0x6c6c6c));
        bodies.setColorAt(j,color.setHex(j<n?0xffffff:0x9a9a9a));
      });
      for(const m of [bodies,faces,lamps]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere?.();}
    }
    const axis=[[-2.77,.28,2.0],[3.15,.28,2.0]];
    const knob=control(parent,axis,{marks:28});
    const demo=handheld(parent,[3.55,1.0,.35],.7,shells[0]);
    demo.unit.rotation.x=1.1;
    rod(parent,[3.55,FLOOR,.0],[3.55,.6,-.05],.03,metal(P(0x9a9ea3),.3));
    box(parent,[.8,.04,.5],metal(P(0x3a3d42),.4),[3.55,FLOOR+.02,.3]);
    let lastScenario=-1;
    return{
      shotStyle:'eye',
      shot:shot([.3,.75,-.25],8.45,5.68,.09,.68),
      grasp:({amount})=>grip(...axis,amount),
      update({amount}){
        const n=Math.round(amount*28);
        let accumulated=0;
        const index=counts.findIndex(count=> (accumulated+=count)>n);
        const scenario=index===-1?5:index;
        if(lastScenario!==scenario){
          lastScenario=scenario;
          game(demo.display,{title:['Race','Crystal trade','Red trade','One cartridge','Receive game','Save unchanged'][scenario],
            racing:scenario===0||scenario===3,piece:scenario===1?0:scenario===2?1:-1,progress:.58});
        }
        if(n!==lastN){lastN=n;place(n);}
        const text=n+' / 28 counted';
        knob.set(amount,labels[Math.min(4,scenario)],text);
        return [tag([3.55,2.05,.35],text,'light')];
      }
    };
  }
  return { trade,'link-first':first,host,players,send,palette,tv,rig,results };
};
