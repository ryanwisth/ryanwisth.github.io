/* An articulated instrument fixed to the front of the current apparatus.
   Face dimensions use millimetre-like local units. A sliding mount keeps
   labels legible as the lens changes from a room view to a microscopic cutaway. */
window.createResearchInstrument = function(tools, world) {
  const {T, group, mesh, plate, box, plane, metal, polymer, disk, ring, makeTexture, decal, clamp} = tools;
  // Mounting depth at each chapter's front edge, in that chapter's coordinates.
  const mounts = {
    paper: [2.86,1.64,1.84,1.48,1.40,1.42,2.83,2.83,1.82],
    grader: [2.18,1.69,1.57,1.65,1.50,2.23,1.95],
    phone: [1.25,1.25,1.53,1.25,1.5,1.24,1.23,1.24,1.52],
    family: [2.08,2.08,2.14,1.62,1.87,2.08,1.44],
    ledger: [2.01,1.99,2.02,1.62,1.79,1.9,1.96,1.91],
    slot: [1.63,1.62,1.94,1.85,1.70,2.04,1.72,2.25,1.99]
  };
  // One console finish for every exhibit: the plinth's charcoal paint with a
  // satin plaque trim (it was six different coloured dashboards).
  const finishes = {
    paper: [0x2f2e2d,0x9a958d,8], grader:[0x2f2e2d,0x9a958d,8],
    phone: [0x2f2e2d,0x9a958d,8], family:[0x2f2e2d,0x9a958d,8],
    ledger:[0x2f2e2d,0x9a958d,8], slot:[0x2f2e2d,0x9a958d,8]
  };
  const anchor = { key: '', position: new T.Vector3(), quaternion: new T.Quaternion(), unit: 1 };
  const root = group(world);
  root.visible = false;
  const face = group(root);
  const alloy = metal(0x88858a,.67), seal = polymer(0x24232b,.66);
  const metalArm = metal(0x53525c,.73);
  const arms = [-1,1].map(side => ({
    side, sleeve: disk(root,1,1,metalArm,[0,0,0]), rod:disk(root,1,1,alloy,[0,0,0]),
    joint:tools.bead(root,1,alloy,[0,0,0])
  }));
  const up = new T.Vector3(0,1,0);
  const screen = makeTexture(2048,512);
  const ink = decal(screen.texture);
  const dark = polymer(0x252632,.39);
  const shell = polymer(tools.product(0x2f2e2d),.78), accent = metal(tools.product(0x9a958d),.38);
  const samples = [0x31bacb,0xcb618f,0xf4ca46,0xe45450,0x6aba72,0x6d81df,0x201c24,0xfffaed]
    .map(color => new T.MeshPhysicalMaterial({color,roughness:.26,clearcoat:.65}));
  const targets = [];
  const caps = [];
  const led = tools.ink(0xfffbe9);
  let configuration, displayKey, frame, back, knob, play, label, slider, track, readWidth, readHeight;
  let active, held;
  function size(width,height) {
    const narrow = width < 670;
    // Pass 2: a slim control strip (one row on desktop, two tiers on a
    // phone) instead of a dashboard panel.
    const w = narrow ? 352 : 940;
    const h = narrow ? 124 : 60;
    const scale = Math.min((width-20)/w, narrow ? 1.0 : .82, height*(narrow ? .17 : .13)/h);
    return { narrow,w,h,scale,space: h*scale*.82+18 };
  }
  // Plate coordinates use x/z on the face and +y for relief.
  function slab(parent,x,z,w,h,y,thickness,radius,material,bevel=.6) {
    return plate(parent,w,h,thickness,radius,material,[x,y,z],bevel);
  }
  function key(x,z,w,h,command,symbol,material=dark) {
    slab(back,x,z,w+3,h+3,0,1,6,seal);
    const button = group(back,[x,1.5,z]);
    slab(button,0,0,w,h,0,4,5,material,1);
    if (symbol) {
      const tex = makeTexture(160,128,(c)=>{
        c.font='600 90px system-ui'; c.fillStyle='#fff6da';
        c.textAlign='center'; c.textBaseline='middle';
        c.fillText(symbol,80,67);
      });
      plane(button,30,24,decal(tex.texture,{transparent:true}),[0,5.25,0]);
    }
    targets.push({command,button,x,z,w:w+6,h:h+7});
    return button;
  }
  function clear() {
    if (!back) return;
    back.traverse(node=>{
      node.geometry?.dispose();
      const material = node.material;
      if (material?.map && material !== ink) { material.map.dispose(); material.dispose(); }
    });
    face.remove(back);
    targets.length = caps.length = 0;
  }
  function build(layout,state) {
    clear();
    const {w,h,narrow} = layout;
    const [color, trim, radius] = finishes[state.key];
    shell.color.setHex(color);
    accent.color.setHex(trim);
    anchor.key = '';
    back=group(face,[-w/2,0,-h/2]);
    slab(back,w/2,h/2,w,h,-17,8,radius,seal,1.6);
    slab(back,w/2,h/2,w,h,-8,2,radius,accent,1);
    slab(back,w/2,h/2,w,h,-5,4,radius,shell,1.4);
    for (const x of [10,w-10]) for(const z of [12,h-12]) {
      disk(back,3.5,1.4,alloy,[x,1,z],24);
      box(back,[4,.22,.9],seal,[x,1.8,z]).rotation.y=x*.1;
    }
    readWidth = narrow ? 326 : 300;
    readHeight = 44;
    const cx = narrow ? w/2 : 168, cz = narrow ? 29 : h/2;
    slab(back,cx,cz,readWidth+7,readHeight+7,.5,1.5,6,alloy);
    slab(back,cx,cz,readWidth+4,readHeight+4,2,1,5,dark);
    plane(back,readWidth,readHeight,ink,[cx,4,cz]);
    const center = narrow ? 176 : 444, span = narrow ? 326 : 232;
    const row = narrow ? 69 : h/2;
    const bottom = narrow ? 102 : h/2;
    const left = center-span/2, right=center+span/2;
    // Desktop: transport sits right of the mode keys on the same row.
    // Phone: the mode keys move into the readout tier's corners.
    const T0 = narrow ? 13 : 578, T1 = narrow ? 339 : 926;
    const colors = state.id === 'pixel';
    if (colors) {
      const step=span/8;
      samples.forEach((material,i)=>{
        const cap=key(left+step*(i+.5),row,step-8,29,{mode:i},'',material);
        disk(cap,4,1,seal,[0,5.5,0],24);
        caps.push(disk(cap,2.8,1,led,[0,6.2,0],24));
      });
    } else {
      const modes = state.modes.length;
      if (modes && !narrow) {
        key(left+17,row,31,31,{cycle:-1},'‹');
        key(right-17,row,31,31,{cycle:1},'›');
      }
      const width = narrow ? 0 : span-(modes ? 84 : 4);
      label = null;
      if (!narrow) {
        const strip = makeTexture(1440,180);
        label = {strip,width};
        const panel = modes ? key(center,row,width,29,{cycle:1},'') : group(back,[center,0,row]);
        if (!modes) slab(panel,0,0,width,32,.6,1,5,dark);
        plane(panel,width-3,26,decal(strip.texture),[0,modes?5.25:2.7,0]);
      } else if (modes) {
        // Phone: one mode key on the transport tier (cycles forward).
        key(T1-115,bottom,30,32,{cycle:1},'›');
      }
    }
    play=key(T0+17,bottom,32,32,{action:'play'},'▶',accent);
    const pause=group(play,[0,5.5,0]);
    for (const x of [-3.4,3.4])box(pause,[3,.35,13],alloy,[x,0,0]);
    play.userData.pause=pause;
    key(T1-56,bottom,32,32,{action:'previous'},'←');
    key(T1-16,bottom,32,32,{action:'next'},'→');
    if (!narrow) {
      key(T1-98,bottom,31,32,{action:'zoom',factor:1.32},'+');
      key(T1-136,bottom,31,32,{action:'zoom',factor:1/1.32},'−');
    }
    const modeKey = narrow && state.modes.length && !colors;
    slider = {start:T0+53,end:T1-(narrow ? (modeKey ? 148 : 96) : 171),z:bottom};
    const length=slider.end-slider.start;
    slab(back,slider.start+length/2,bottom,length+7,8,1,1,3,seal);
    track=box(back,[1,1.1,2],accent,[slider.start,3,bottom]);
    for (let i=0;i<=20;i++)box(back,[.9,.4,i%5?3:6],seal,[slider.start+i*length/20,1,bottom-10]);
    knob = group(back,[slider.start,4,bottom]);
    disk(knob,13,4,seal,[0,0,0]);
    disk(knob,12,8,alloy,[0,4,0]);
    for (let i=0;i<32;i++) {
      const a=i*Math.PI/16;
      box(knob,[.66,6,.9],metalArm,[11.95*Math.cos(a),4,11.95*Math.sin(a)]).rotation.y=-a;
    }
    disk(knob,10.3,1.5,accent,[0,8,0]);
    ring(knob,[0,8.8,0],8.1,.26,alloy);
    box(knob,[1.4,.6,6],alloy,[0,9,-4.2]);
    targets.push({command:{action:'scrub'},x:slider.start+length/2,z:bottom,w:length+30,h:40});
    displayKey = undefined;
  }
  function paint(state) {
    const {outcome,rows,title,variant,modes,range} = state;
    const native = active?.mesh && state.modes;
    const hint = !native ? '' : active.action==='play' ? (state.playing ? 'Pause' : 'Play') :
      native[active.mode ?? (active.toggle ? (active.toggle===variant ? 0 : active.toggle)
        : (variant+1)%native.length)];
    const signature = JSON.stringify([title,outcome,rows,variant,range,hint]);
    if (signature===displayKey) return;
    displayKey=signature;
    const c=screen.context, w=readWidth, h=readHeight;
    c.setTransform(screen.image.width/w,0,0,screen.image.height/h,0,0);
    const light=c.createLinearGradient(0,0,w,h);
    light.addColorStop(0,'#242630'); light.addColorStop(1,'#0b101a');
    c.fillStyle=light; c.fillRect(0,0,w,h);
    // Lit LCD readout, two lines: chapter (or the hovered key) and the
    // live value — the outcome sentence, or the measured rows as bars.
    c.fillStyle='#ffcd91'; c.font='650 14px system-ui';
    const modeName = modes.length && !label ? '   ·   '+modes[variant] : '';
    c.fillText(hint ? '↳  '+hint : (state.index+1)+' / '+state.total+'   '+title+modeName,8,16,w-16);
    if (rows.length) {
      const column=(w-14)/rows.length;
      rows.forEach(([name,amount,value,color],i)=>{
        const x=8+i*column;
        c.fillStyle='#e0e6ff'; c.font='550 11px system-ui';
        c.fillText(name+'  '+value,x,32,column-7);
        c.fillStyle='#484b56'; c.fillRect(x,37,column-9,3);
        c.fillStyle=color||(i?'#99b8f9':'#ffc88e');
        c.fillRect(x,37,(column-9)*amount,3);
      });
    } else {
      c.fillStyle='#fff6eb'; c.font='550 12.5px system-ui';
      c.fillText(outcome || range,8,34,w-16);
    }
    screen.texture.needsUpdate=true;
    if (!caps.length && label) {
      const {strip,width}=label;
      const c=strip.context;
      c.setTransform(1440/width,0,0,180/26,0,0);
      c.fillStyle='#282633'; c.fillRect(0,0,width,26);
      c.fillStyle='#fff3df'; c.font='650 15px system-ui'; c.textAlign='center';
      const name=modes.length ? modes[variant]+'   '+(variant+1)+'/'+modes.length : range;
      c.fillText(name,width/2,18,width-12);
      strip.texture.needsUpdate=true;
    }
  }
  function link(node,a,b,radius) {
    node.position.copy(a).lerp(b,.5);
    const delta=b.clone().sub(a);
    node.scale.set(radius,delta.length(),radius);
    node.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  function update(state,layout,stop,camera,vertical,distance,height,yaw) {
    root.visible = Boolean(state);
    if (!state) return;
    const {w,h,scale,space,narrow}=layout;
    const signature = [state.key,state.id==='pixel',!!state.modes.length,narrow].join();
    if (signature!==configuration) {
      build(layout,state);
      configuration=signature;
    }
    frame=state;
    // The console is a physical object: it is placed once per chapter, at
    // the front of the plinth as seen from the arrival view, tilted like a
    // lectern. Orbiting or zooming then shows it in true perspective.
    // Read drawer (Dec 7): the view's width changes while the drawer pushes the room in, and the camera pulls back for the
    // narrower frame; the console is placed again for each width so it stays in view, and each width keeps its own
    // placement for the chapter, so closing the drawer puts it back exactly where it stood.
    const chapter = state.key + '/' + state.index + '/' + Math.round(height) + '/' + narrow;
    const place = chapter + '/' + (camera.aspect || 1).toFixed(3);
    if (anchor.chapter !== chapter) { anchor.chapter = chapter; anchor.kept = new Map(); }
    if (anchor.key !== place && !state.flying) {
      anchor.key = place;
      const kept = anchor.kept.get(place);
      if (kept) {
        anchor.unit = kept.unit; anchor.quaternion.copy(kept.quaternion); anchor.position.copy(kept.position);
      } else {
        anchor.unit = vertical*.69/height;
        const holder = new T.Object3D();
        holder.quaternion.copy(camera.quaternion);
        holder.rotateX(Math.PI/2-.52);
        anchor.quaternion.copy(holder.quaternion);
        anchor.position.copy(camera.localToWorld(new T.Vector3(0,anchor.unit*(-height/2+10),-distance*.69)));
        anchor.kept.set(place, { unit: anchor.unit, quaternion: anchor.quaternion.clone(), position: anchor.position.clone() });
      }
    }
    const unit=anchor.unit;
    face.scale.setScalar(unit*scale);
    face.quaternion.copy(anchor.quaternion);
    face.position.copy(anchor.position);
    // The projection offset already raises the optical centre by half the ledge height.
    const depth=mounts[state.key][state.index];
    for (const {side,sleeve,rod,joint} of arms) {
      // No articulated arms: the console stands on its own.
      sleeve.visible = rod.visible = joint.visible = false;
      continue;
      const start=stop.point([side*1.36,-.22,depth-.16]);
      const end=face.localToWorld(new T.Vector3(side*w*.31,-11,-h*.44));
      const middle=start.clone().lerp(end,.57);
      link(sleeve,start,middle,unit*2.0);
      link(rod,middle,end,unit*1.45);
      joint.position.copy(start);
      joint.scale.setScalar(unit*8);
    }
    caps.forEach((led,i)=>{led.visible=i===state.variant;});
    paint(state);
    const length=state.amount*(slider.end-slider.start);
    knob.position.x=slider.start+length;
    knob.rotation.y=(.5-state.amount)*4;
    track.scale.x=Math.max(.001,length);
    track.position.x=slider.start+length/2;
    play.children[1].visible=!state.playing;
    play.userData.pause.visible=state.playing;
    for (const {button,command} of targets) {
      if (!button) continue;
      const disabled = (command.action==='previous' && !state.index) ||
        (command.action==='next' && state.index===state.total-1);
      button.visible=!disabled;
      button.position.y=command===held || command.mode===state.variant ? -.4 : command===active ? 3 : 1.5;
    }
  }
  function local(ray) {
    if (!root.visible || !back) return;
    const origin=back.worldToLocal(ray.ray.origin.clone());
    const direction=back.worldToLocal(ray.ray.at(1,new T.Vector3())).sub(origin);
    if (direction.y>=0) return;
    return origin.addScaledVector(direction,(7-origin.y)/direction.y);
  }
  return {
    size,update,
    pick(ray) {
      const p=local(ray);
      if (!p) return;
      return targets.find(({x,z,w,h,button})=>button?.visible!==false &&
        Math.abs(p.x-x)<=w/2 && Math.abs(p.z-z)<=h/2)?.command;
    },
    scrub(ray) {
      const p=local(ray);
      return p ? clamp((p.x-slider.start)/(slider.end-slider.start)) : frame.amount;
    },
    press(command) { held=command; },
    hover(command) { active=command; },
    dispose() {
      clear();
      screen.texture.dispose();
      for (const material of [ink,shell,accent,dark,seal,led,alloy,metalArm,...samples]) material.dispose();
    }
  };
};

