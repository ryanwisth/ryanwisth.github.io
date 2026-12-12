window.researchScenes.ledger = function ledgerScenes(t) {
  'use strict';

  /* Claim Ledger, pass 2 (Dec 6 2026): every chapter is staged on a walnut
     desk around one leather-bound ledger. Claims are lines on ruled pages and
     index cards in a tray; verdicts are rubber-stamp impressions; the drag
     handle rides a brass desk instrument with a lit readout. All label text
     and numbers are the authored ones. */
  const { T, group, shot, grip, move, tag, point, archPath, plate, plane, box, bead, disk,
    rod, ring, smooth, mix, clamp }=t;
  const P=t.product;
  const Y0=-.075;               // blotter surface
  const TAU=Math.PI*2;

  // ---------- shared materials (paper, card, ink, brass, walnut) ----------
  function canvasTexture(w,h,draw){ return t.makeTexture(w,h,draw); }
  // Periodic, wavy grain: growth rings bend around the two knots and
  // fine pores follow the same warp. Compute the veneer once per exhibit.
  const woodArt=canvasTexture(1024,512,(c,w,h)=>{
    const img=c.createImageData(w,h);
    let seed=498;
    for(let x=0;x<w;x++){
      const a=x*TAU/w;
      const bow=.7*Math.sin(a*2)+.4*Math.sin(a*5)+.08*Math.sin(a*13);
      const knot=Math.pow((1+Math.cos(a-4.1))*.5,28);
      for(let y=0;y<h;y++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const b=y*TAU/h;
        const grain=b*43+bow*(Math.sin(b*2)+2)+knot*Math.sin(4*b)*5.4;
        const pore=Math.pow(.5+.5*Math.sin(grain*3),8);
        const v=6*Math.sin(grain)+9*Math.cos(grain-b*39)-18*pore+17*(seed/4294967296-.5);
        const i=(y*w+x)*4;
        img.data[i]=101+v; img.data[i+1]=55+v*.67; img.data[i+2]=31+v*.42; img.data[i+3]=255;
      }
    }
    c.putImageData(img,0,0);
  });
  woodArt.texture.wrapS=woodArt.texture.wrapT=T.RepeatWrapping;
  woodArt.texture.repeat.set(.112,.228);
  const edgeArt=canvasTexture(64,256,(c,w,h)=>{
    c.fillStyle='#eee4cc';c.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=4){c.fillStyle=y%8?'rgba(115,92,60,.22)':'rgba(255,255,255,.45)';c.fillRect(0,y,w,1.3);}
  });
  edgeArt.texture.wrapS=edgeArt.texture.wrapT=T.RepeatWrapping;
  edgeArt.texture.repeat.set(1,7);
  const M={
    walnut:new T.MeshStandardMaterial({map:woodArt.texture,bumpMap:woodArt.texture,bumpScale:.008,roughness:.46,metalness:0}),
    walnutEnd:t.polymer(P(0x3a2414),.6),
    blotter:t.polymer(P(0x22382c),.9),
    blotterEdge:t.polymer(P(0x182a20),.8),
    leather:t.polymer(P(0x5b211c),.66),
    leatherDark:t.polymer(P(0x3a1411),.72),
    pageTop:t.polymer(P(0xd6ccb4),.95),
    pageEdge:new T.MeshStandardMaterial({map:edgeArt.texture,color:0xcfc6b0,roughness:.95,metalness:0}),
    card:t.polymer(P(0xdcd4c2),.93),
    cardEdge:t.polymer(P(0xd9cfb9),.9),
    brass:t.metal(P(0xc39a5c),.3),
    brassDark:t.metal(P(0x8d6a3a),.42),
    steel:t.metal(P(0xb4b6b8),.22),
    rubber:t.polymer(P(0x2a2321),.85),
    wood:t.polymer(P(0x8a5a32),.5),
    woodDark:t.polymer(P(0x4a2e1a),.45),
    felt:t.polymer(P(0x1f3b2d),.98),
    ribbon:t.polymer(P(0x8e1b22),.55),
    resin:t.polymer(P(0x141313),.25),
    enamel:t.polymer(P(0xa3271f),.4),
    risk:t.polymer(P(0xb8432f),.6),
    thread:new T.MeshStandardMaterial({color:new T.Color(0xb0302a),roughness:.8})
  };
  const tabColors=[0x8e2b25,0x2d4b6e,0x5f6e33,0xb07a2a,0x5b3d6b].map(c=>t.polymer(P(c),.7));
  // Paper is tinted below white so the gallery spot and the lesson key never blow it out.
  const paperMat=tex=>new T.MeshStandardMaterial({map:tex,color:0xd2cabb,roughness:.92,metalness:0,envMapIntensity:.25});
  const inkMat=(tex,extra={})=>new T.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:.85,
    metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,...extra});

  const TYPE='"American Typewriter","Courier New",ui-monospace,monospace';
  const HAND='italic 600 {s}px "Snell Roundhand","Apple Chancery","Segoe Print",cursive';
  const hand=s=>HAND.replace('{s}',Math.round(s));
  function paperGround(c,w,h,gutter=0,tone='#f2ead6'){
    c.fillStyle=tone;c.fillRect(0,0,w,h);
    for(let i=0;i<1500;i++){c.fillStyle=i%3?'rgba(110,84,50,.06)':'rgba(255,255,255,.35)';c.fillRect((i*137.7)%w,(i*917.3)%h,2.2,.7);}
    if(gutter){
      const x0=gutter<0?0:w,g=c.createLinearGradient(x0,0,x0-gutter*w*.18,0);
      g.addColorStop(0,'rgba(60,38,18,.42)');g.addColorStop(1,'rgba(60,38,18,0)');
      c.fillStyle=g;c.fillRect(0,0,w,h);
    }
  }
  function ruling(c,w,h,top,step,{margin=true,cols=[]}={}){
    c.strokeStyle='rgba(64,104,150,.42)';c.lineWidth=1.5;
    for(let y=top+step;y<h-step*.3;y+=step){c.beginPath();c.moveTo(w*.04,y);c.lineTo(w*.96,y);c.stroke();}
    c.strokeStyle='rgba(176,52,48,.6)';c.lineWidth=1.7;
    for(const y of [top-3,top+3]){c.beginPath();c.moveTo(w*.04,y);c.lineTo(w*.96,y);c.stroke();}
    if(margin)for(const x of [w*.13,w*.142]){c.beginPath();c.moveTo(x,h*.03);c.lineTo(x,h*.97);c.stroke();}
    c.strokeStyle='rgba(64,104,150,.5)';
    for(const f of cols){c.beginPath();c.moveTo(f*w,top-3);c.lineTo(f*w,h*.97);c.stroke();}
  }
  function scribble(c,x,y,len,seed=1){
    // Filler prose: word-shaped grey strokes, no readable words.
    c.fillStyle='rgba(70,62,58,.38)';
    let cx=x,k=seed;
    while(cx<x+len){k=(k*9301+49297)%233280;const word=22+(k/233280)*70;c.fillRect(cx,y-11,Math.min(word,x+len-cx),9);cx+=word+12;}
  }
  function typed(c,x,y,text,size,color='#2b2a33'){c.fillStyle=color;c.font='600 '+Math.round(size)+'px '+TYPE;c.fillText(text,x,y);return c.measureText(text).width;}
  const stampCache=new Map();
  function stampArt(glyph,color){
    const key=glyph+color;
    if(stampCache.has(key))return stampCache.get(key);
    const art=canvasTexture(256,256,(c,w,h)=>{
      c.clearRect(0,0,w,h);c.strokeStyle=c.fillStyle=color;
      c.lineWidth=14;c.beginPath();c.arc(w/2,h/2,w*.42,0,TAU);c.stroke();
      c.lineWidth=5;c.beginPath();c.arc(w/2,h/2,w*.33,0,TAU);c.stroke();
      c.font='800 '+Math.round(h*.42)+'px Georgia, "Times New Roman", serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText(glyph,w/2,h*.53);
      c.globalCompositeOperation='destination-out';
      for(let i=0;i<900;i++){c.fillStyle='rgba(0,0,0,'+(.25+(i%5)*.15)+')';c.fillRect((i*71.3)%w,(i*173.9)%h,2+(i%3),1.5+(i%4));}
      c.globalCompositeOperation='source-over';
    });
    stampCache.set(key,art.texture);
    return art.texture;
  }

  // ---------- desk ----------
  function desk(parent,w=8.1,d=4.2,blot=[.64,.8,-.35]){
    t.shadow(parent,w+1.3,d+1.2,[0,-.52,.1]);
    plate(parent,w-.34,d-.34,.17,.1,M.walnutEnd,[0,-.47,0],.02);
    plate(parent,w,d,.16,.12,[M.walnut,M.walnutEnd],[0,-.28,0],.03);
    plate(parent,w-.31,d-.31,.022,.1,M.brass,[0,-.323,0],.004);
    const blotter=plate(parent,w*blot[0],d*blot[1],.01,.03,[M.blotter,M.blotterEdge],[blot[2],-.09,0],.004);
    for(const sx of [-1,1])box(parent,[.12,.022,d*blot[1]+.03],M.leatherDark,[blot[2]+sx*(w*blot[0]/2),-.08,0]);
    for (const edge of [-1,1]) {
      const z=edge*(d/2-.084);
      box(parent,[w-.35,.005,.013],M.brass,[0,-.09,z]);
      for (const side of [-1,1]) {
        const x=side*(w/2-.17);
        disk(parent,.046,.007,M.brass,[x,-.089,z],24);
        box(parent,[.045,.01,.009],M.walnutEnd,[x,-.089,z]).rotation.y=side*.5;
      }
    }
    return blotter;
  }
  function namePlate(parent,p,w,text,{h=.2,upright=false}={}){
    const g=group(parent,p);
    const art=canvasTexture(512,Math.max(72,Math.round(512*h/w)),(c,W,H)=>{
      const gr=c.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#caa56b');gr.addColorStop(.5,'#e6c88f');gr.addColorStop(1,'#a8844e');
      c.fillStyle=gr;c.fillRect(0,0,W,H);
      c.strokeStyle='rgba(60,40,15,.55)';c.lineWidth=H*.05;c.strokeRect(H*.08,H*.08,W-H*.16,H-H*.16);
      c.font='600 '+Math.round(H*.5)+'px Georgia, serif';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle='rgba(255,240,210,.55)';c.fillText(text,W/2,H/2+2,W-H*.5);
      c.fillStyle='#2a1c0d';c.fillText(text,W/2,H/2,W-H*.5);
    });
    const face=new T.MeshStandardMaterial({map:art.texture,metalness:.7,roughness:.36,envMapIntensity:1.1});
    if(upright){box(g,[w+.03,h+.03,.022],M.brassDark,[0,0,-.013]);plane(g,w,h,face,[0,0,.0],true);}
    else{box(g,[w+.03,.022,h+.03],M.brassDark,[0,0,0]);plane(g,w,h,face,[0,.0125,0]);}
    return g;
  }

  // ---------- the bound ledger ----------
  function ledger(parent,p,{pw=2.05,pd=2.8,thick=.12,left,right,ribbon=true,tabs=true}={}){
    const g=group(parent,p);
    for(const s of [-1,1]){
      plate(g,pw+.1,pd+.16,.026,.06,[M.leather,M.leatherDark],[s*(pw/2+.05),0,0],.01);
      for(const e of [-1,1]){
        const x=s*(pw+.07),z=e*(pd/2+.05);
        box(g,[.2,.036,.04],M.brass,[x-s*.08,.02,z]);
        box(g,[.04,.036,.2],M.brass,[x,.02,z-e*.08]);
      }
    }
    rod(g,[0,.0,-pd/2-.09],[0,.0,pd/2+.09],.07,M.leather);
    for(const e of [-1,1])rod(g,[-.06,.05,e*(pd/2+.005)],[.06,.05,e*(pd/2+.005)],.022,tabColors[0]);
    // Gold headbands, alternating signatures at the fore edge and a cloth bookmark.
    for (const e of [-1,1]) {
      rod(g,[-.08,.065,e*(pd/2+.022)],[.08,.065,e*(pd/2+.022)],.018,M.brass);
    }
    const pages=[-1,1].map(s=>{
      const block=group(g,[s*(pw/2+.005),.04,0]);
      block.rotation.z=s*.028;
      plate(block,pw-.03,pd,thick,.02,[M.pageTop,M.pageEdge],[0,0,0],.004);
      for(let i=1;i<5;i++){
        box(block,[pw-.075,.003,.005],M.pageEdge,[0,thick*i/5,pd/2+.005]);
      }
      const tex=s<0?left:right;
      if(tex)block.userData.face=plane(block,pw-.06,pd-.03,paperMat(tex),[0,thick+.007,0]);
      return block;
    });
    if(tabs)for(let i=0;i<5;i++){
      plate(pages[1],.16,.3,.007,.03,tabColors[i],[pw/2+.03,thick*(.2+.13*i),-pd/2+.42+i*.5],.003);
    }
    if(ribbon){
      box(pages[1],[.07,.004,pd*.5],M.ribbon,[-pw/2+.16,thick+.012,pd*.25]);
      const tail=box(g,[.07,.2,.005],M.ribbon,[.16,.06,pd/2+.012]);tail.rotation.x=.18;
      const fork=box(g,[.07,.08,.005],M.ribbon,[.19,-.07,pd/2+.03]);fork.rotation.z=.25;
    }
    return {g,pages,top:thick+.007,pw,pd,
      // page-local canvas fraction -> parent-local position
      at(side,fx,fz,lift=0){return [p[0]+side*(pw/2+.005)+(fx-.5)*(pw-.06),p[1]+.04+thick+.012+lift,p[2]+(fz-.5)*(pd-.03)];}};
  }
  function pageCanvas(pw,pd,draw,base=760){
    const w=base,h=Math.round(base*(pd-.03)/(pw-.06));
    return canvasTexture(w,h,draw);
  }

  // ---------- index cards ----------
  function indexCard(parent,p,id,content,w=2,d=.62,{tab=0,accent=null,size=1}={}){
    const tile=group(parent,p);
    const tabW=Math.min(.42,w*.24),tabD=.13,tabX=tab*(w/2-tabW/2-.04);
    plate(tile,w,d,.01,.02,[M.card,M.cardEdge],[0,0,0],.004);
    plate(tile,tabW,tabD+.04,.01,.03,[M.card,M.cardEdge],[tabX,0,-d/2-tabD/2+.01],.004);
    if(accent!==null)box(tile,[w*.86,.004,.035],t.polymer(P(accent),.7),[w*.03,.02,d*.36]);
    const W=640,H=Math.round(W*(d+tabD)/w),tabPx=Math.round(H*tabD/(d+tabD));
    const art=canvasTexture(W,H,null);
    const face=new T.MeshStandardMaterial({map:art.texture,color:0xd8d0c2,alphaTest:.5,roughness:.9,metalness:0,envMapIntensity:.25});
    const facePlane=plane(tile,w,d+tabD,face,[0,.0185,-tabD/2]);
    facePlane.castShadow=false;
    let text;
    function write(next){
      if(text===next)return;text=next;
      const c=art.context;c.clearRect(0,0,W,H);
      const tx=W/2+tabX/w*W,tw=W*tabW/w;
      c.fillStyle='#f6f0e2';c.fillRect(tx-tw/2,0,tw,tabPx+8);c.fillRect(0,tabPx,W,H-tabPx);
      for(let i=0;i<500;i++){c.fillStyle=i%3?'rgba(110,84,50,.07)':'rgba(255,255,255,.4)';c.fillRect((i*137.7)%W,tabPx+(i*91.3)%(H-tabPx),2,.7);}
      const body=H-tabPx;
      c.fillStyle=['#962e23','#1a514b','#234266'][tab+1] || '#3c4053';
      c.fillRect(tx-tw/2,0,tw,tabPx+2);
      c.fillStyle='#fff8e8';c.font='700 '+Math.round(tabPx*.78)+'px Georgia, serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText(id,tx,tabPx*.56);
      c.textAlign='left';c.textBaseline='alphabetic';
      c.strokeStyle='rgba(185,52,48,.75)';c.lineWidth=2.4;
      const red=tabPx+body*.4;c.beginPath();c.moveTo(0,red);c.lineTo(W,red);c.stroke();
      c.strokeStyle='rgba(70,110,160,.4)';c.lineWidth=1.5;
      for(let y=red+body*.17;y<H-4;y+=body*.17){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
      typed(c,W*.05,red-body*.09,next,Math.min(body*.27*size,W*1.6/Math.max(8,next.length)),'#25232b');
      art.texture.needsUpdate=true;
    }
    write(content);
    return {tile,write};
  }

  // ---------- rubber stamps, ink pads, impressions ----------
  function inkPad(parent,p,ink){
    const g=group(parent,p);
    plate(g,.62,.5,.04,.06,M.steel,[0,0,0],.012);
    plate(g,.5,.38,.012,.04,t.polymer(P(ink),.95),[0,.045,0],.004);
    return g;
  }
  function rubberStamp(parent,p,glyph,ink){
    const s=group(parent,p);
    plate(s,.36,.36,.03,.03,M.rubber,[0,.008,0],.006);
    plate(s,.42,.42,.11,.05,[M.wood,M.woodDark],[0,.045,0],.02);
    disk(s,.065,.2,M.wood,[0,.3,0]);
    ring(s,[0,.2,0],.07,.016,M.brass);
    bead(s,.12,M.woodDark,[0,.47,0]);
    plane(s,.24,.24,inkMat(stampArt(glyph,'#'+ink.toString(16).padStart(6,'0')),{transparent:true}),[0,.186,0]);
    return s;
  }
  function impression(parent,p,size,glyph,inkHex){
    const m=plane(parent,size,size,inkMat(stampArt(glyph,inkHex),{opacity:0}),p);
    m.castShadow=false;m.receiveShadow=false;
    return m;
  }
  // u in 0..1: inked on the pad, carried over the target, pressed, lifted aside.
  function stampMotion(s,pad,target,park,u){
    let pos;
    if(u<.45)pos=archPath(pad,[target[0],target[1]+.5,target[2]],smooth(u/.45),.8);
    else if(u<.66)pos=[target[0],target[1]+.5*(1-smooth((u-.45)/.21)),target[2]];
    else if(u<.8)pos=target.slice();
    else pos=archPath(target,park,smooth((u-.8)/.2),.4);
    move(s,pos);
    s.rotation.z=.25*Math.sin(Math.PI*clamp(u/.45));
    return smooth((u-.62)/.06);
  }

  // ---------- brass desk instrument: rail, knurled knob, lit readout ----------
  function readout(parent,p,w=1.05,h=.36,{tilt=.62,lines=2}={}){
    const g=group(parent,p);
    plate(g,w+.18,.34,.05,.06,M.brassDark,[0,0,0],.012);
    const face=group(g,[0,.24,0]);face.rotation.x=-tilt;
    box(face,[w+.12,h+.12,.12],M.brass,[0,0,-.06]);
    const W=640,H=Math.round(640*h/w);
    const art=canvasTexture(W,H,null);
    const screen=t.display(art.texture,'lcd');
    screen.emissive=new T.Color(0xffffff);screen.emissiveMap=art.texture;screen.emissiveIntensity=.95;
    plane(face,w,h,screen,[0,0,.002],true);
    for(const s of [-1,1])t.fastener(face,[s*(w/2+.035),h/2+.03,.0],.018).rotation.x=Math.PI/2;
    let last;
    return {g,write(rows,force=false){
      const key=JSON.stringify(rows);
      if(key===last&&!force)return;last=key;
      const c=art.context;
      c.fillStyle='#0b0f0c';c.fillRect(0,0,W,H);
      const g2=c.createLinearGradient(0,0,0,H);g2.addColorStop(0,'rgba(255,255,255,.05)');g2.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle=g2;c.fillRect(0,0,W,H);
      const n=rows.length||1;
      rows.forEach((row,i)=>{
        const parts=Array.isArray(row)?row:[[row,1]];
        const size=Math.min(H/(n+.5),W*1.45/Math.max(6,parts.reduce((a,[s])=>a+s.length+2,0)));
        c.font='600 '+Math.round(size)+'px Menlo, ui-monospace, monospace';
        c.textBaseline='middle';
        let total=parts.reduce((a,[s])=>a+c.measureText(s).width,0)+(parts.length-1)*size*.6;
        let x=(W-total)/2;const y=H*(i+.5)/n+H*.02;
        for(const [s,state] of parts){
          const col=state===2?'#ff6a55':state===3?'#8dff9a':state?'#ffbf6b':'#3c3326';
          c.fillStyle=col;c.shadowColor=state?col:'transparent';c.shadowBlur=state?10:0;
          c.fillText(s,x,y);x+=c.measureText(s).width+size*.6;
        }
        c.shadowBlur=0;
      });
      art.texture.needsUpdate=true;
    }};
  }
  function instrument(parent,from,to,{read=null}={}){
    const g=group(parent);
    const a=new T.Vector3(...from),b=new T.Vector3(...to);
    const dir=b.clone().sub(a);const len=dir.length();dir.normalize();
    const side=new T.Vector3(-dir.z,0,dir.x).multiplyScalar(.15);
    rod(g,from,to,.024,M.steel);
    for(const e of [a,b]){
      box(g,[.2,.2,.2],M.brass,[e.x,e.y-.02,e.z]);
      box(g,[.26,.04,.26],M.brassDark,[e.x,Y0+.01,e.z]);
      rod(g,[e.x,Y0+.02,e.z],[e.x,e.y-.1,e.z],.03,M.brass);
    }
    // scale strip with ticks
    const mid=a.clone().add(b).multiplyScalar(.5).add(side);
    const strip=box(g,[len,.012,.09],M.brassDark,[mid.x,Y0+.012,mid.z]);
    strip.rotation.y=-Math.atan2(dir.z,dir.x);
    const ticks=new T.InstancedMesh(new T.BoxGeometry(.012,.008,1),M.resin,21);
    const m4=new T.Matrix4();
    for(let i=0;i<=20;i++){
      const q=a.clone().lerp(b,i/20).add(side);
      m4.makeRotationY(-Math.atan2(dir.z,dir.x)+Math.PI/2);
      m4.scale(new T.Vector3(1,1,i%5?.04:.08));
      m4.setPosition(q.x,Y0+.022,q.z);ticks.setMatrixAt(i,m4);
    }
    ticks.castShadow=false;g.add(ticks);
    // carriage + knurled knob
    const knob=group(g,from);
    box(knob,[.28,.13,.24],M.brass,[0,0,0]);
    disk(knob,.13,.14,M.brassDark,[0,.14,0]);
    const ridges=new T.InstancedMesh(new T.BoxGeometry(.018,.12,.03),M.brass,28);
    for(let i=0;i<28;i++){const an=i/28*TAU;m4.makeRotationY(-an);m4.setPosition(Math.cos(an)*.13,.14,Math.sin(an)*.13);ridges.setMatrixAt(i,m4);}
    ridges.castShadow=false;knob.add(ridges);
    disk(knob,.1,.03,M.brass,[0,.225,0]);
    bead(knob,.035,M.enamel,[0,.245,0]);
    const pointer=box(knob,[.014,.01,.16],M.enamel,[0,-.13,0]);
    pointer.position.add(side.clone().multiplyScalar(.6));
    pointer.rotation.y=-Math.atan2(dir.z,dir.x)+Math.PI/2;
    const lcd=read?readout(parent,read.p,read.w,read.h,read):null;
    return {knob,lcd,
      set(amount){move(knob,point(from,to,amount));},
      grasp(amount){return grip(from,to,amount);}};
  }
  const RAIL=[[-3.15,Y0+.17,1.78],[1.75,Y0+.17,1.78]];
  const READ={p:[2.75,Y0,1.6],w:1.1,h:.38};

  // =====================================================================
  // 1. Mark claims: highlight claims in the report, lift them onto index
  //    cards and file them in the card tray. The tab (ID) never changes.
  // =====================================================================
  const reportLines=[['A','Staffing time',2],['B','Some shifts covered',5],['C','Cost estimate',8]];
  function drawReportPage(c,w,h,marked){
    paperGround(c,w,h,1);
    const top=h*.17,step=h*.072;
    ruling(c,w,h,top,step);
    c.fillStyle='#5a5040';c.font='600 '+Math.round(h*.028)+'px Georgia, serif';c.fillText('Original report',w*.16,h*.07);
    c.fillStyle='#2b2a33';c.font='italic 600 '+Math.round(h*.046)+'px Georgia, serif';c.fillText('Staffing',w*.16,top-h*.025);
    const spots=[];
    for(let r=0;r<11;r++){
      const y=top+step*(r+1)-step*.22;
      const line=reportLines.find(l=>l[2]===r);
      if(line){
        const tw=typed(c,w*.17,y,line[1],step*.52);
        if(marked){c.fillStyle='#b23a33';c.font=hand(step*.7);c.fillText(line[0],w*.035,y+2);}
        spots.push({y,tw});
      } else scribble(c,w*.17,y,w*(.62+.15*Math.sin(r*2.1)),r+3);
    }
    return spots;
  }
  function drawRegisterPage(c,w,h){
    paperGround(c,w,h,-1);
    const top=h*.17,step=h*.072;
    ruling(c,w,h,top,step,{cols:[.3,.82]});
    c.fillStyle='#2f3933'; c.font='italic 600 '+Math.round(h*.046)+'px Georgia, serif';
    c.fillText('Claim register',w*.16,top-h*.025);
    for(const [title,x] of [['ID',.176],['Statement',.33],['Ref.',.836]]) {
      typed(c,w*x,top+step*.69,title,step*.39,'#734438');
    }
  }
  function report(parent){
    desk(parent);
    const bx=-1.45,bz=-.05,pw=2.0,pd=2.75;
    let spots=[];
    const leftArt=pageCanvas(pw,pd,(c,w,h)=>{spots=drawReportPage(c,w,h,true);});
    const rightArt=pageCanvas(pw,pd,drawRegisterPage);
    const book=ledger(parent,[bx,Y0,bz],{pw,pd,left:leftArt.texture,right:rightArt.texture});
    const [CW,CH]=[leftArt.image.width,leftArt.image.height];
    // Marker sweeps, one per claim line, scaled from the left edge.
    const marker=new T.MeshStandardMaterial({color:new T.Color(0xf3cf4a),transparent:true,opacity:.55,depthWrite:false,
      roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const sweeps=spots.map(({y,tw})=>{
      const W=(tw+CW*.03)/CW*(pw-.06),D=CH*.05/CH*(pd-.03);
      const geo=new T.PlaneGeometry(W,D);geo.translate(W/2,0,0);
      const m=t.mesh(book.pages[0],geo,marker,(.165-.5)*(pw-.06),book.top+.003,(y/CH-.5)*(pd-.03)-D*.3);
      m.rotation.x=-Math.PI/2;m.castShadow=false;
      return m;
    });
    // Edit claim B: struck through and rewritten in red ink above the line.
    const editArt=canvasTexture(760,160,(c,w,h)=>{
      c.clearRect(0,0,w,h);
      c.strokeStyle='#a3231f';c.lineWidth=5;c.beginPath();c.moveTo(w*.165,h*.78);c.lineTo(w*.165+spots[1].tw*w/CW,h*.74);c.stroke();
      c.fillStyle='#a3231f';c.font=hand(h*.36);c.fillText('All shifts covered',w*.2,h*.42);
    });
    const edit=plane(book.pages[0],pw-.06,(pd-.03)*160/760*(pw-.06)/(pd-.03),inkMat(editArt.texture,{opacity:0}),
      [0,book.top+.004,(spots[1].y/CH-.5)*(pd-.03)-(pd-.03)*.03]);
    edit.scale.set(1,1,1);edit.castShadow=false;
    // Card tray: open walnut box with a brass rod through the cards.
    const tx=2.2,tz=-.2;
    const tray=group(parent,[tx,Y0,tz]);
    plate(tray,2.5,2.1,.04,.05,[M.walnut,M.walnutEnd],[0,0,0],.01);
    box(tray,[2.5,.58,.07],M.walnut,[0,.31,-1.02]);
    box(tray,[2.5,.2,.07],M.walnut,[0,.12,1.02]);
    for(const s of [-1,1]){const side=box(tray,[.07,.4,2.1],M.walnut,[s*1.22,.21,0]);side.castShadow=true;}
    namePlate(tray,[0,.129,1.072],.76,'CLAIMS',{h:.13,upright:true});
    for(const side of [-1,1]) {
      box(tray,[.052,.202,.026],M.brass,[side*1.157,.12,1.06]);
      box(tray,[.06,.011,2.03],M.brass,[side*1.22,.408,0]);
    }
    rod(tray,[0,.09,-1.0],[0,.09,1.0],.016,M.brass);
    const cards=reportLines.map(([id,text],i)=>indexCard(parent,[0,0,0],id,text,2.0,.62,{tab:[-1,0,1][i]}));
    const slots=[0,1,2].map(i=>[tx,Y0+.287+.038*(2-i),tz-.575+.544*i]);
    const startOf=i=>book.at(-1,.5,spots[i].y/CH-.02,.012);
    // Provenance thread from the report line to card B.
    const thread=rod(parent,[0,0,0],[0,1,0],.008,M.thread);
    const instr=instrument(parent,...RAIL,{read:READ});
    return {
      ports:{claimB:cards[1].tile},
      carry:{claimB:()=>({node:cards[1].tile,width:2.0})},
      part:cards[1].tile,
      shot:{...shot([.1,.25,0],8.95,5.38,.16,.73),minPitch:.42},
      grasp:({amount})=>instr.grasp(amount),
      update({amount,variant}){
        instr.set(amount);
        const filed=[];
        sweeps.forEach((m,i)=>{m.scale.x=Math.max(.001,clamp((amount-.04-.07*i)/.14));});
        cards.forEach(({tile},i)=>{
          const k=smooth((amount-.2-.1*i)/.3);
          tile.visible=k>.001;
          move(tile,archPath(startOf(i),slots[i],k,.9+.15*i));
          tile.rotation.set(.5*k,0,.12*Math.sin(Math.PI*k)*(i-1));
          filed.push(k>.98);
        });
        const editing=Boolean(variant)&&amount>.55;
        edit.material.opacity=editing?1:0;
        cards[1].write(editing?'All shifts covered':reportLines[1][1]);
        const a=new T.Vector3(...startOf(1)),b=cards[1].tile.position.clone().add(new T.Vector3(-.75,0,-.05));
        const line=b.clone().sub(a);
        thread.position.copy(a).lerp(b,.5);thread.scale.y=Math.max(.001,line.length());
        thread.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),line.normalize());
        thread.visible=amount>.14&&cards[1].tile.visible;
        instr.lcd.write([[['A',filed[0]?1:0],['B',filed[1]?1:0],['C',filed[2]?1:0]],[[filed[1]?'Claim B · stable ID':' ',1]]]);
        return [tag([-2.45,.5,-1.55],'Source report'),tag([2.3,1.0,-.2],'Claim B · stable ID','light')];
      }
    };
  }

  // =====================================================================
  // 2. Priority: loose cards on the ledger slide into a four-slot queue
  //    rack. Rechecks and edits first, then the higher risk × impact card,
  //    whose red risk tab stands taller.
  // =====================================================================
  function priority(parent){
    desk(parent);
    const bx=-1.45,pw=2.0,pd=2.75;
    const leftArt=pageCanvas(pw,pd,(c,w,h)=>{drawReportPage(c,w,h,true);});
    const rightArt=pageCanvas(pw,pd,drawRegisterPage);
    ledger(parent,[bx,Y0,-.05],{pw,pd,left:leftArt.texture,right:rightArt.texture});
    const rx=2.35,rz=-.25;
    const rack=group(parent,[rx,Y0,rz]);
    plate(rack,2.3,3.15,.05,.06,[M.walnut,M.walnutEnd],[0,0,0],.012);
    const slotZ=[-1.13,-.38,.37,1.12];
    for(const z of [-1.51,-.755,0,.755,1.51].map(v=>v))rod(rack,[-1.1,.1,z],[1.1,.1,z],.02,M.brass);
    for(const z of slotZ)plate(rack,2.1,.66,.006,.03,M.blotter,[0,.06,z],.002);
    namePlate(parent,[3.75,Y0+.01,rz+slotZ[2]],.52,'First',{h:.2});
    namePlate(parent,[3.75,Y0+.01,rz+slotZ[3]],.52,'Next',{h:.2});
    const quick=[['↻','Recheck'],['Δ','Edited']].map(([g,s])=>indexCard(parent,[0,0,0],g,s,1.85,.56,{tab:-1}));
    const ranked=[indexCard(parent,[0,0,0],'A','Staffing time',1.85,.56,{tab:0}),
      indexCard(parent,[0,0,0],'B','Some shifts covered',1.85,.56,{tab:.6})];
    const flags=ranked.map(({tile})=>{
      const f=box(tile,[.13,1,.03],M.risk,[.82,.5,-.22]);f.castShadow=true;return f;
    });
    const pile=[[-.55,-.75,.35],[-.35,-.15,-.3],[-.6,.45,.2],[-.3,.95,-.42]];
    const cardsInPile=[quick[0],ranked[1],quick[1],ranked[0]];
    const instr=instrument(parent,...RAIL,{read:READ});
    return {
      ports:{claimB:ranked[1].tile},
      part:ranked[1].tile,
      shotStyle:'orbit',
      shot:shot([.6,.5,0],8.81,5.46,.15,.58),
      grasp:({amount})=>instr.grasp(amount),
      update({amount,variant}){
        instr.set(amount);
        const order=[quick[0],quick[1],ranked[variant?1:0],ranked[variant?0:1]];
        const seated=[];
        order.forEach((card,slot)=>{
          const i=cardsInPile.indexOf(card),[px,pz,ry]=pile[i];
          const k=smooth((amount-.05-.12*slot)/.5);
          const from=[px,Y0+.2+.016*i,pz],to=[rx,Y0+.08,rz+slotZ[slot]];
          move(card.tile,archPath(from,to,k,.55+.1*slot));
          card.tile.rotation.set(-.1*k,ry*(1-k),0);
          seated.push(k>.98);
        });
        ranked.forEach(({write},i)=>write(i===0?(variant?'Staffing · 3 × 1':'Staffing · 3 × 2'):(variant?'Coverage · 3 × 2':'Coverage · 3 × 1')));
        const scores=[variant?3:6,variant?6:3];
        flags.forEach((f,i)=>{const hgt=.07*scores[i]*(.35+.65*smooth(amount/.4));f.scale.y=hgt;f.position.y=hgt/2+.02;});
        const glyph=c=>c===quick[0]?'↻':c===quick[1]?'Δ':c===ranked[0]?'A':'B';
        instr.lcd.write([order.map((c,s)=>[glyph(c),seated[s]?1:0]),[[amount>.8?'First · Next':'Risk × impact',1]]]);
        return [tag([rx,.95,rz+slotZ[2]-.2],amount>.8?'Higher score reviewed first':'Risk × impact','light'),
          tag([rx-.6,.7,rz+slotZ[0]],'Edits and rechecks stay ahead')];
      }
    };
  }

  // =====================================================================
  // 3. Validate a batch: a five-column ledger spread. The pen fills every
  //    cell; a rubber stamp then commits (✓, gate arm lifts) or blocks (✕).
  // =====================================================================
  const checkCols=[['Claim',-1,.36],['Risk',-1,.77],['Case',1,.2],['Evidence',1,.5],['Verdict',1,.8]];
  const examples=['Shift coverage','Roster differs','Two shifts staffed','Roster page 2','Needs review'];
  const rowsZ=[.33,.52,.71];
  function checklist(parent){
    desk(parent);
    const bx=-1.25,bz=-.05,pw=2.15,pd=2.9;
    const page=side=>pageCanvas(pw,pd,(c,w,h)=>{
      paperGround(c,w,h,side<0?1:-1);
      const top=h*.2,step=h*.19;
      c.strokeStyle='rgba(64,104,150,.45)';c.lineWidth=1.6;
      for(let y=top;y<h*.86;y+=step*.5){c.beginPath();c.moveTo(w*.04,y);c.lineTo(w*.96,y);c.stroke();}
      c.strokeStyle='rgba(176,52,48,.6)';c.lineWidth=2;
      for(const y of [top-4,top+2]){c.beginPath();c.moveTo(w*.04,y);c.lineTo(w*.96,y);c.stroke();}
      const cols=checkCols.filter(cc=>cc[1]===side);
      const edges=side<0?[.15,.57,.96]:[.05,.35,.65,.95];
      for(const f of edges){c.beginPath();c.moveTo(f*w,h*.08);c.lineTo(f*w,h*.86);c.stroke();}
      c.fillStyle='#3b2c22';c.font='700 '+Math.round(h*.034)+'px Georgia, serif';c.textAlign='center';
      for(const [name,,f] of cols)c.fillText(name,f*w,top-h*.035);
      if(side>0){c.strokeStyle='rgba(176,52,48,.5)';c.beginPath();c.moveTo(w*.05,h*.86);c.lineTo(w*.95,h*.86);c.stroke();}
      c.textAlign='left';
    });
    const leftArt=page(-1),rightArt=page(1);
    const book=ledger(parent,[bx,Y0,bz],{pw,pd,left:leftArt.texture,right:rightArt.texture,tabs:true});
    // One handwriting texture per column, shared by its three rows.
    const colMats=examples.map(text=>{
      const art=canvasTexture(512,112,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#1d2a4a';c.font=hand(h*.6);c.fillText(text,6,h*.7,w-10);});
      return inkMat(art.texture);
    });
    const cellW=(pw-.06)*.28,cellD=.2;
    const cells=[];
    rowsZ.forEach((fz,row)=>checkCols.forEach(([,side,f],j)=>{
      const geo=new T.PlaneGeometry(cellW,cellD);geo.translate(cellW/2,0,0);
      const blk=book.pages[side<0?0:1];
      const x=(f-.5)*(pw-.06)-cellW/2,z=(fz-.5)*(pd-.03);
      const m=t.mesh(blk,geo,colMats[j],x,book.top+.003,z);m.rotation.x=-Math.PI/2;m.castShadow=false;
      const frame=plane(blk,cellW+.06,cellD+.08,new T.MeshBasicMaterial({color:0xff4a32,transparent:true,opacity:.0,
        depthWrite:false,toneMapped:false}),[x+cellW/2,book.top+.004,z]);
      frame.castShadow=false;
      const hit=plane(blk,cellW+.06,cellD+.1,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),[x+cellW/2,book.top+.006,z]);
      cells.push({m,frame,hit,row,j,side,x,z});
    }));
    // Fountain pen.
    const pen=group(parent,[0,0,0]);
    const tip=[.08,.2,.05],tail=[.42,1.05,.3];
    rod(pen,[0,.0,0],tip,.012,M.brass);
    rod(pen,tip,tail,.045,M.resin);
    rod(pen,point(tip,tail,.4),point(tip,tail,.45),.05,M.brass);
    rod(pen,point(tip,tail,.5),point(tip,tail,.85),.006,M.brass).position.x+=.045;
    const rest=[.6,Y0+.03,-1.35];
    box(parent,[.9,.04,.24],M.brass,[.85,Y0+.02,-1.3]);
    // Stamps.
    const okInk=0x2c7a46,noInk=0xa3271f;
    inkPad(parent,[1.45,Y0,.25],okInk);inkPad(parent,[1.45,Y0,1.05],noInk);
    const ok=rubberStamp(parent,[1.45,Y0+.06,.25],'✓',okInk),no=rubberStamp(parent,[1.45,Y0+.06,1.05],'✕',noInk);
    const target=book.at(1,.5,.92,.0);
    const prints=[impression(parent,[target[0],target[1]+.004,target[2]],.5,'✓','#2c7a46'),
      impression(parent,[target[0],target[1]+.004,target[2]],.5,'✕','#a3271f')];
    // Commit gate: a brass post with an enamelled arm that lifts.
    const gx=2.65,gz=-1.25;
    disk(parent,.2,.06,M.brassDark,[gx,Y0+.03,gz]);
    rod(parent,[gx,Y0,gz],[gx,Y0+1.05,gz],.06,M.brass);
    const latch=group(parent,[gx,Y0+1.05,gz]);
    disk(latch,.11,.16,M.brass,[0,0,0]).rotation.z=Math.PI/2;
    box(latch,[.1,.1,2.55],M.enamel,[0,0,1.3]);
    for(let i=0;i<4;i++)box(latch,[.105,.105,.18],M.brass,[0,0,.45+i*.6]);
    box(latch,[.16,.2,.3],M.brassDark,[0,0,-.25]);
    rod(parent,[gx,Y0,1.35],[gx,Y0+.95,1.35],.04,M.brass);
    for(const s of [-1,1])box(parent,[.03,.18,.05],M.brass,[gx+s*.08,Y0+1.03,1.35]);
    const status=bead(parent,.09,t.ink(0xcac47a),[gx,Y0+1.25,gz]);
    const instr=instrument(parent,...RAIL,{read:READ});
    return {
      switches:cells.filter(c=>c.row===1&&c.j>=3).map(c=>({mesh:c.hit,toggle:5-c.j})),
      part:latch,
      shotStyle:'overhead',
      shot:shot([-.1,.4,0],8.7,5.49,.12,.79),
      grasp:({amount})=>instr.grasp(amount),
      update({amount,variant}){
        instr.set(amount);
        const prog=clamp(amount/.56)*15;
        const missing=c=>c.row===1&&((variant===1&&c.j===4)||(variant===2&&c.j===3));
        let head=null;
        const colDone=[1,1,1,1,1];
        cells.forEach((c,n)=>{
          const f=clamp(prog-n);
          const gone=missing(c);
          c.m.scale.x=gone?.001:Math.max(.001,f);
          c.frame.material.opacity=gone&&prog>n?.55:0;
          if(gone&&prog>n)colDone[c.j]=2;else if(f<1&&colDone[c.j]!==2)colDone[c.j]=0;
          if(f>0&&f<1&&!gone)head=c;
        });
        const s=clamp(prog/.4)*clamp((15.3-prog)/.4);
        let tipAt=rest;
        if(head){
          const blkX=head.side<0?-1:1;
          const f=clamp(prog-cells.indexOf(head));
          tipAt=[bx+blkX*(pw/2+.005)+head.x+f*cellW,Y0+.04+book.top+.01+.03*Math.abs(Math.sin(f*30)),bz+head.z+.04];
        } else if(prog>0&&prog<15) tipAt=book.at(1,.5,.5,.05);
        move(pen,point(rest,tipAt,s));
        const done=amount>.62;
        const blocked=Boolean(variant);
        const u=clamp((amount-.6)/.4);
        const active=blocked?no:ok,idle=blocked?ok:no;
        const pad=blocked?[1.45,Y0+.06,1.05]:[1.45,Y0+.06,.25];
        const alpha=stampMotion(active,pad,target,[target[0]+.75,target[1],target[2]-.15],u);
        move(idle,blocked?[1.45,Y0+.06,.25]:[1.45,Y0+.06,1.05]);idle.rotation.z=0;
        prints[0].material.opacity=blocked?0:alpha;prints[1].material.opacity=blocked?alpha:0;
        latch.rotation.x=-(blocked?0:smooth((amount-.72)*3.6))*1.2;
        status.material.color.set(done&&alpha>.5?(blocked?0xe0442c:0x7fe08f):0xcac47a);
        const names=checkCols.map(([n],j)=>[n,colDone[j]===2?2:colDone[j]?1:0]);
        instr.lcd.write([names.slice(0,3),[...names.slice(3),[alpha>.5?(blocked?'✕':'✓'):'·',alpha>.5?(blocked?2:3):0]]]);
        return [tag([-1.62,1.0,-.9],variant===1?'Verdict missing':variant===2?'Evidence missing':'All fields present','light'),
          tag([gx,Y0+1.5,gz+.2],done?(blocked?'Batch blocked':'Batch commits'):'Commit gate',done&&blocked?'alert':'dark')];
      }
    };
  }

  // =====================================================================
  // 4. Recompute edits: brass tally tokens leave the two roster cards and
  //    drop into felt pockets; the lit counter rolls up the count.
  // =====================================================================
  function numbers(parent){
    desk(parent,8.1,4.2,[.8,.84,0]);
    const board=group(parent,[0,Y0,.25]);
    plate(board,6.6,.95,.05,.1,[M.walnut,M.walnutEnd],[0,0,0],.015);
    const pockets=[];
    for(let i=0;i<6;i++){
      const x=(i-2.5)*1.04;
      const felt=disk(board,.25,.012,M.felt,[x,.068,0]);
      const rim=ring(board,[x,.075,0],.26,.022,i===5?t.metal(P(0x9aa79c),.35):M.brass);
      pockets.push({x,felt,rim});
    }
    const coins=[];
    for(let i=0;i<5;i++){
      const c=group(parent);
      disk(c,.2,.06,M.brass,[0,0,0]);
      ring(c,[0,.031,0],.16,.012,M.brassDark);
      disk(c,.08,.07,M.brassDark,[0,0,0]);
      coins.push(c);
    }
    const sources=[indexCard(parent,[-1.79,Y0+.01,-.95],'A','Monday roster · 3',2.4,.66,{tab:-1}).tile,
      indexCard(parent,[1.19,Y0+.01,-.95],'B','Tuesday roster · 2',2.4,.66,{tab:-1}).tile];
    const report=indexCard(parent,[0,Y0+.01,1.08],'Σ','Claimed total · 5',3.1,.55,{tab:0});
    const flag=group(parent,[2.6,Y0,-.35]);
    rod(flag,[0,0,0],[0,.75,0],.025,M.brass);
    namePlate(flag,[0,.62,.02],1.25,'Missing entry',{h:.25,upright:true});
    const instr=instrument(parent,[-2.6,Y0+.17,1.78],[1.2,Y0+.17,1.78],{read:{p:[2.1,Y0,1.62],w:1.1,h:.42}});
    return {
      part:coins[4],
      shotStyle:'macro',
      shot:shot([.2,.35,.2],8.52,5.3,.16,.56),
      grasp:({amount})=>instr.grasp(amount),
      update({amount,variant}){
        instr.set(amount);
        report.write(variant?'Claimed total · 6':'Claimed total · 5');
        flag.visible=Boolean(variant)&&amount>.72;
        flag.rotation.x=-.9*(1-smooth((amount-.72)/.12));
        let count=0;
        coins.forEach((c,i)=>{
          const slide=smooth(amount*1.42-.084*i);
          const home=[(i<3?-1.79:1.19)+(i%3-1)*.5,Y0+.06,-.95];
          const to=[pockets[i].x,Y0+.11,.25];
          const p=archPath(home,to,slide,.7);move(c,p);
          c.rotation.x=Math.sin(Math.PI*slide)*1.2;
          count+=slide;
        });
        const show=Boolean(variant);
        pockets[5].felt.visible=pockets[5].rim.visible=show;
        pockets[5].rim.material.color.set(show&&amount>.69?0xff5a3c:0x9aa79c);
        pockets[5].rim.material.emissive.set(show&&amount>.69?0x7a1608:0);
        const whole=Math.floor(count+1e-6),frac=count-whole;
        const roll=frac>.5?String(Math.min(6,whole+1)):String(whole);
        instr.lcd.write([[[roll,1]],[[variant?'Claimed total · 6':'Claimed total · 5',variant&&amount>.75?2:1]]]);
        return [tag([0,1.15,.2],amount>.85?'Counted total · 5':'Lower the recomputed total','light'),
          ...(variant?[tag([2.6,.5,.25],'Empty socket',amount>.75?'alert':'dark')]:[])];
      }
    };
  }

  // =====================================================================
  // 5. Self-review: the evidence card is pinned to the verdict with a
  //    thread; the verdict goes to the human-check tray (flag up) or into
  //    the ledger.
  // =====================================================================
  function witness(parent){
    desk(parent,8.1,4.2,[.84,.84,0]);
    // Reviewer's notebook.
    const pad=group(parent,[-2.55,Y0,-.4]);
    const padArt=canvasTexture(520,640,(c,w,h)=>{paperGround(c,w,h,0,'#f4eedb');ruling(c,w,h,h*.14,h*.075);
      for(let r=0;r<9;r++)scribble(c,w*.17,h*.14+h*.075*(r+1)-8,w*(.55+.2*Math.sin(r)),r+11);});
    plate(pad,1.7,2.1,.06,.04,[M.card,M.cardEdge],[0,0,0],.006);
    plane(pad,1.66,2.06,paperMat(padArt.texture),[0,.071,0]);
    for(let i=0;i<11;i++)ring(pad,[-.75+i*.15,.07,-1.04],.05,.008,M.steel,true).rotation.y=Math.PI/2;
    // Human-check wire in-tray.
    const tray=group(parent,[.05,Y0,-.95]);
    plate(tray,1.8,1.3,.025,.05,M.brassDark,[0,0,0],.006);
    for(const [a,b] of [[[-.9,.3,-.65],[.9,.3,-.65]],[[-.9,.3,.65],[.9,.3,.65]],[[-.9,.3,-.65],[-.9,.3,.65]],[[.9,.3,-.65],[.9,.3,.65]]])
      rod(tray,a,b,.016,M.brass);
    for(const s of [-1,1])for(const e of [-1,1])rod(tray,[s*.9,0,e*.65],[s*.9,.3,e*.65],.016,M.brass);
    for(let i=1;i<6;i++)rod(tray,[-.9+i*.3,.02,-.65],[-.9+i*.3,.3,-.65],.008,M.brass);
    const flagArm=group(tray,[.98,.12,.2]);
    rod(flagArm,[0,0,0],[0,.75,0],.018,M.steel);
    box(flagArm,[.03,.22,.32],M.enamel,[0,.66,.17]);
    // Ledger with a lifting cover.
    const bk=group(parent,[2.45,Y0,-.4]);
    plate(bk,1.6,2.1,.03,.05,[M.leather,M.leatherDark],[0,0,0],.008);
    plate(bk,1.52,2.02,.18,.02,[M.pageTop,M.pageEdge],[.02,.04,0],.004);
    const cover=group(bk,[-.8,.255,0]);
    plate(cover,1.62,2.12,.03,.05,[M.leather,M.leatherDark],[.81,0,0],.008);
    for(const z of [-.7,.7])box(cover,[1.5,.008,.05],M.brass,[.81,.042,z]);
    namePlate(parent,[-2.55,Y0+.01,.95],1.1,'Reviewer');
    namePlate(parent,[.05,Y0+.01,-.05],1.2,'Human check');
    namePlate(parent,[2.45,Y0+.01,.95],1.0,'Ledger');
    const note=indexCard(parent,[0,0,0],'A','Verdict',1.3,.55,{tab:-1}).tile;
    const flag=indexCard(parent,[0,0,0],'↗','Review needed',1.15,.42,{tab:-1,accent:0xa3271f}).tile;
    const notes=indexCard(parent,[0,0,0],'A','Reviewer’s own notes',2.5,.6,{tab:-1,accent:0xb97b58});
    const source=indexCard(parent,[0,0,0],'↗','Independent roster',2.5,.6,{tab:-1,accent:0x3f7a8c});
    const thread=rod(parent,[0,0,0],[0,1,0],.008,M.thread.clone());
    const instr=instrument(parent,[-3.15,Y0+.17,1.82],[1.75,Y0+.17,1.82],{read:{p:[2.75,Y0,1.65],w:1.2,h:.36}});
    const home=[-2.55,Y0+.1,-.55];
    return {
      part:note,
      shotStyle:'eye',
      shot:shot([0,.4,0],7.8,4.9,.07,.62),
      grasp:({amount})=>instr.grasp(amount),
      update({amount,variant}){
        instr.set(amount);
        const ev=smooth(amount/.43),vp=smooth((amount-.43)/.5);
        const src=variant?source:notes;
        notes.tile.visible=!variant;source.tile.visible=Boolean(variant);
        move(src.tile,archPath([-1.55,Y0+.01,1.4],[-2.3,Y0+.1,.25],ev,.45));
        src.tile.rotation.y=.18*ev;
        const dest=variant?[2.5,Y0+.27,-.35]:[.05,Y0+.1,-.95];
        move(note,archPath(home,dest,vp,.9));
        note.rotation.y=.3*Math.sin(Math.PI*vp);
        cover.rotation.z=variant?2.7*smooth((amount-.4)/.3)*(1-.12*smooth((amount-.9)/.1)):0;
        const flagged=!variant&&amount>.68;
        flagArm.rotation.x=flagged?0:-1.45;
        flagArm.rotation.z=flagged?0:0;
        flag.visible=flagged;
        flag.position.set(note.position.x+.3,note.position.y+.04,note.position.z-.28);flag.rotation.y=-.2;
        const a=src.tile.position.clone().add(new T.Vector3(.9,.02,0)),b=note.position.clone().add(new T.Vector3(.0,.02,.2));
        const line=b.clone().sub(a);
        thread.position.copy(a).lerp(b,.5);thread.scale.y=Math.max(.001,line.length());
        thread.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),line.normalize());
        thread.material.color.set(variant?0x2f6f80:0xb0302a);
        thread.visible=ev>.05;
        instr.lcd.write([[['Reviewer',1],['→',vp>.5?1:0],[variant?'Ledger':'Human check',vp>.98?(variant?3:2):0]],
          [[vp>.98&&!variant?'↗':' ',2]]]);
        return [tag([.05,1.1,-.95],amount>.76&&!variant?'Flagged for a person':'Source of evidence','light')];
      }
    };
  }

  // =====================================================================
  // 6. Keep the history: a vellum leaf turns over the earlier entry. The
  //    old verdict (stamped ✓) stays visible underneath; a recheck also
  //    files the claim card back to the queue.
  // =====================================================================
  function log(parent){
    desk(parent);
    const bx=-.75,bz=-.1,pw=2.05,pd=2.8;
    const leftArt=pageCanvas(pw,pd,(c,w,h)=>{
      paperGround(c,w,h,1);ruling(c,w,h,h*.17,h*.072);
      typed(c,w*.17,h*(.17+.072*6)-h*.016,'01 · Some shifts covered',h*.036);
    });
    // stampArt returns a texture; draw its canvas.
    {const c=leftArt.context,img=stampArt('✓','#2c7a46').image,w=leftArt.image.width,h=leftArt.image.height;
      c.save();c.translate(w*.62,h*.53);c.rotate(-.12);c.globalAlpha=.85;c.drawImage(img,-w*.13,-w*.13,w*.26,w*.26);c.restore();
      leftArt.texture.needsUpdate=true;}
    const rightArt=pageCanvas(pw,pd,(c,w,h)=>{paperGround(c,w,h,-1);ruling(c,w,h,h*.17,h*.072);});
    const book=ledger(parent,[bx,Y0,bz],{pw,pd,left:leftArt.texture,right:rightArt.texture});
    // Vellum leaf hinged at the gutter.
    const LW=pw-.04,LD=pd-.02;
    const hinge=group(parent,[bx,Y0+.04+book.top-.012,bz]);
    const W=760,H=Math.round(760*LD/LW);
    const backArt=canvasTexture(W,H,null);
    const frontArt=canvasTexture(256,Math.round(256*LD/LW),(c,w,h)=>{c.fillStyle='rgba(238,234,220,.42)';c.fillRect(0,0,w,h);
      c.strokeStyle='rgba(120,110,90,.25)';c.strokeRect(2,2,w-4,h-4);});
    const vellum=(tex)=>new T.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:.6,metalness:0,side:T.FrontSide});
    const front=plane(hinge,LW,LD,vellum(frontArt.texture),[LW/2+.01,.0,0]);front.castShadow=false;
    const back=plane(hinge,LW,LD,vellum(backArt.texture),[LW/2+.01,-.002,0]);back.rotation.x=Math.PI/2;back.castShadow=false;
    let leafText;
    function writeLeaf(text){
      if(text===leafText)return;leafText=text;
      const c=backArt.context;c.save();c.clearRect(0,0,W,H);c.translate(W,H);c.rotate(Math.PI);
      c.fillStyle='rgba(240,236,224,.38)';c.fillRect(0,0,W,H);
      c.strokeStyle='rgba(140,130,110,.35)';c.lineWidth=2;c.strokeRect(3,3,W-6,H-6);
      const y=H*(.17+.072*4)-H*.016;
      c.fillStyle='rgba(243,207,74,.45)';c.fillRect(W*.15,y-H*.04,W*.8,H*.055);
      typed(c,W*.17,y,text,H*.034,'#1e2440');
      c.restore();backArt.texture.needsUpdate=true;
    }
    // Return-to-queue tray.
    const qx=2.75,qz=-.6;
    const q=group(parent,[qx,Y0,qz]);
    plate(q,1.7,1.25,.04,.05,[M.walnut,M.walnutEnd],[0,0,0],.01);
    for(const s of [-1,1]){box(q,[1.7,.16,.06],M.walnut,[0,.1,s*.6]);box(q,[.06,.16,1.25],M.walnut,[s*.82,.1,0]);}
    namePlate(parent,[qx,Y0+.01,.3],1.5,'Return to queue');
    const card=indexCard(parent,[0,0,0],'A','02 · All shifts covered',1.6,.5,{tab:-1});
    const recheck=impression(card.tile,[.5,.022,.05],.34,'↻','#a3271f');
    const instr=instrument(parent,...RAIL,{read:READ});
    return {
      part:hinge,
      shotStyle:'orbit',
      shot:shot([0,.45,0],8.82,5.29,.2,.61),
      grasp:({amount})=>instr.grasp(amount),
      update({amount,variant}){
        instr.set(amount);
        const k=smooth(amount/.7);
        hinge.rotation.z=mix(.03,Math.PI-.03,k);
        hinge.position.y=Y0+.04+book.top-.012+.02*Math.sin(Math.PI*k);
        writeLeaf(variant?'02 · All shifts covered · recheck':'02 · All shifts covered');
        const c=smooth((amount-.55)/.35);
        card.tile.visible=Boolean(variant)&&amount>.5;
        move(card.tile,archPath(book.at(1,.5,.45,.03),[qx,Y0+.08,qz],c,.8));
        recheck.material.opacity=smooth((amount-.88)/.08);
        const landed=k>.98;
        instr.lcd.write([[['01',1],['·',landed?1:0],['02',landed?1:0]],[[variant&&amount>.86?'↻ Return to queue':' ',2]]]);
        return [tag([-1.75,.35,.45],'Earlier verdict stays','light'),
          ...(variant&&amount>.86?[tag([qx,.7,qz],'Queue for recheck')]:[])];
      }
    };
  }

  // =====================================================================
  // 7. When to stop: two stacks of reviewed batch sheets. A brass height
  //    gauge rides the right stack down from 27% to 7%.
  // =====================================================================
  function rates(parent){
    desk(parent,7.9,4.1,[.7,.82,-.3]);
    const S=.072;
    // One band per percentage point: eight sheet edges and a darker batch seam.
    const bandArt=canvasTexture(64,64,(c,w,h)=>{c.fillStyle='#efe6cf';c.fillRect(0,0,w,h);
      for(let y=4;y<h;y+=7){c.fillStyle='rgba(120,96,64,.25)';c.fillRect(0,y,w,1.4);}
      c.fillStyle='rgba(80,58,36,.55)';c.fillRect(0,0,w,2.5);});
    const stacks=[];
    for(let i=0;i<2;i++){
      const x=(i-.5)*2.5;
      const tex=bandArt.texture.clone();tex.needsUpdate=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;
      const side=new T.MeshStandardMaterial({map:tex,color:0xc4b9a2,roughness:.95,metalness:0});
      const block=t.mesh(parent,new T.BoxGeometry(1.5,1,1.95),[side,side,M.pageTop,M.pageTop,side,side],x,0,-.35);
      const topArt=pageCanvas(1.56,2.01,(c,w,h)=>{paperGround(c,w,h,0);ruling(c,w,h,h*.16,h*.07);
        for(let r=0;r<10;r++)scribble(c,w*.17,h*.16+h*.07*(r+1)-8,w*(.6+.15*Math.sin(r*1.7)),r+i*7);},420);
      const top=plane(parent,1.48,1.93,paperMat(topArt.texture),[x,0,-.35]);
      const weight=group(parent,[x,0,-.35]);
      disk(weight,.28,.12,M.brass,[.2,.06,.3]);bead(weight,.07,M.brassDark,[.2,.16,.3]);
      for(const z of [-.5,.5]){box(weight,[1.53,.02,.03],M.thread,[0,-.01,z]);}
      stacks.push({x,block,tex,top,weight});
    }
    // Back scale board with brass hairlines and the authored % plates.
    plate(parent,6.0,.12,2.7,.03,M.walnut,[0,Y0,-1.6],.02).castShadow=true;
    for(let n=0;n<=30;n+=10){
      const y=Y0+n*S;
      box(parent,[5.2,.018,.02],M.brass,[.3,y+.01,-1.48]);
      namePlate(parent,[-2.62,y+.12,-1.47],.62,n+'%',{h:.22,upright:true});
    }
    // Height gauge.
    const gx=2.45,gz=.55;
    plate(parent,.6,.5,.06,.05,M.brassDark,[gx,Y0,gz],.012);
    rod(parent,[gx+.1,Y0,gz],[gx+.1,Y0+2.45,gz],.05,M.steel);
    const axis=[[gx,Y0+27*S+.1,gz],[gx,Y0+7*S+.1,gz]];
    const scriber=group(parent,axis[0]);
    box(scriber,[.28,.22,.26],M.brass,[.1,0,0]);
    box(scriber,[1.5,.03,.08],M.brassDark,[-.5,-.08,-.45]).rotation.y=2.498;
    disk(scriber,.11,.1,M.brassDark,[.33,0,0]).rotation.z=Math.PI/2;
    const lcd=readout(parent,[3.2,Y0,1.35],1.0,.4);
    return {
      part:stacks[1].block,
      shotStyle:'eye',
      shot:shot([0,.95,0],7.6,5.63,.07,.37),
      grasp:({amount})=>grip(...axis,amount),
      update({amount}){
        const ns=[27,mix(27,7,amount)];
        ns.forEach((n,i)=>{
          const st=stacks[i],h=n*S;
          st.block.scale.y=h;st.block.position.y=Y0+h/2;
          st.tex.repeat.set(1,n);
          st.top.position.y=Y0+h+.004;st.weight.position.y=Y0+h;
        });
        move(scriber,point(...axis,amount));
        const now=Math.round(ns[1]);
        lcd.write([[['27%',1],['→',1],[now+'%',now<27?3:1]]]);
        return [tag([-1.25,ns[0]*S+.45,-.35],'Batches 1–9 · 27%','light'),
          tag([1.25,ns[1]*S+.45,-.35],'Batches 10–29 · '+Math.round(mix(27,7,amount))+'%','light')];
      }
    };
  }

  // =====================================================================
  // 8. Check the checker: two long ledger strips with matching record IDs
  //    slide edge to edge; a brass reading rule with a lens lights each
  //    matching pair as it passes.
  // =====================================================================
  function validation(parent){
    desk(parent,8.3,4.2,[.9,.84,0]);
    const N=27,step=.245,SW=N*step+.3;
    const strip=(label,flip)=>pageCanvas(SW,.9,(c,w,h)=>{
      paperGround(c,w,h,0,flip?'#f0ead8':'#f4eedd');
      c.strokeStyle='rgba(64,104,150,.45)';c.lineWidth=2;
      for(let i=0;i<=N;i++){const x=w*(.15/SW)+i*w*step/SW;c.beginPath();c.moveTo(x,h*.1);c.lineTo(x,h*.9);c.stroke();}
      // Pass 3: size the numbers to their cell so two-digit IDs no longer run together.
      c.fillStyle='#24252d';c.font='700 '+Math.round(Math.min(h*.28,w*step/SW*.5))+'px '+TYPE;c.textAlign='center';c.textBaseline='middle';
      for(let i=0;i<N;i++){const x=w*(.15/SW)+(i+.5)*w*step/SW;c.fillText(String(i+1),x,flip?h*.25:h*.75);
        c.fillStyle='rgba(70,62,58,.35)';c.fillRect(x-w*.008,flip?h*.5:h*.3,w*.016,h*.2);c.fillStyle='#24252d';}
      c.strokeStyle='rgba(176,52,48,.6)';c.beginPath();c.moveTo(0,flip?h*.05:h*.95);c.lineTo(w,flip?h*.05:h*.95);c.stroke();
    },2048);
    const backArt=strip('manual',false),frontArt=strip('replay',true);
    const back=group(parent,[0,Y0,-.62]);
    plate(back,SW,.9,.02,.02,[M.card,M.cardEdge],[0,0,0],.004);
    plane(back,SW,.9,paperMat(backArt.texture),[0,.026,0]);
    const rail=group(parent,[0,Y0,.95]);
    plate(rail,SW,.9,.02,.02,[M.card,M.cardEdge],[0,0,0],.004);
    plane(rail,SW,.9,paperMat(frontArt.texture),[0,.026,0]);
    box(rail,[SW+.1,.06,.08],M.brass,[0,.04,.5]);
    for(const s of [-1,1])rod(parent,[s*(SW/2+.15),Y0+.05,-1.2],[s*(SW/2+.15),Y0+.05,1.6],.035,M.steel);
    for(const s of [-1,1])box(rail,[.14,.1,.2],M.brassDark,[s*(SW/2+.15),.05,.5]);
    // Lamps between the strips, one per record pair.
    const lamps=new T.InstancedMesh(new T.SphereGeometry(.05,16,10),new T.MeshBasicMaterial({toneMapped:false}),N);
    const m4=new T.Matrix4(),col=new T.Color();
    for(let i=0;i<N;i++){m4.makeTranslation((i-13)*step,Y0+.06,-.12);lamps.setMatrixAt(i,m4);lamps.setColorAt(i,col.set(0x2a2622));}
    lamps.castShadow=false;parent.add(lamps);
    const lampBed=box(parent,[SW,.03,.1],M.brassDark,[0,Y0+.015,-.12]);lampBed.castShadow=false;
    // Reading rule: a brass straightedge with a lens, pulled by the front knob.
    const from=[-3.45,Y0+.17,1.85],to=[3.45,Y0+.17,1.85];
    const instr=instrument(parent,from,to);
    const register=group(parent,[0,Y0+.09,0]);
    box(register,[.09,.03,3.0],M.brass,[0,0,.35]);
    const lens=t.glass(0xe8f0ff,.18);
    disk(register,.2,.02,lens,[0,.03,-.12]);
    ring(register,[0,.03,-.12],.2,.02,M.brass);
    const lcd=readout(parent,[0,Y0,-1.55],1.1,.38,{tilt:.3});
    return {
      shotStyle:'overhead',
      shot:shot([0,.4,0],8.89,5.21,.16,.61),
      grasp:({amount})=>instr.grasp(amount),
      update({amount}){
        instr.set(amount);
        const al=smooth((amount-.08)/.5);
        rail.position.z=mix(.95,.38,al);rail.position.x=mix(step*.5,0,al);
        const rx=mix(-3.45,3.45,amount);
        register.position.x=rx;
        let current=0;
        for(let i=0;i<N;i++){
          const x=(i-13)*step,passed=x<rx;
          if(passed)current=i+1;
          lamps.setColorAt(i,col.set(!passed?0x2a2622:al>.98?0x6dff8a:0xffb347));
        }
        lamps.instanceColor.needsUpdate=true;
        lcd.write([[[current?String(current):'·',current?1:0],[al>.98&&current?'✓':' ',3]]]);
        return [tag([0,.6,-1.15],'Manual review'),tag([0,.95,.8],amount>.91?'27 pairs aligned':'Compare matching record IDs','light')];
      }
    };
  }
  return { report,priority,checklist,numbers,witness,log,rates,validation };
};
