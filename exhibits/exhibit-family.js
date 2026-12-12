window.researchScenes.family = function familyScenes(t) {
  'use strict';

  const { T, group, stand, shot, grip, move, tag, point, archPath, plate, plane, box, bead, disk, ring,
    rod, label, screen, metal, polymer, ink, fluidTexture, typePlate,
    mountingScrews, clamp, smooth, mix, cream, ochre, graphite, quartz } = t;
  const { mesh, lightGuide, display, makeTexture } = t;

  const Europe=0xa2554e;
  const America=0x6b83ba;
  const subjects=[50,109];
  const names=['Ada','Sam'];
  let selectedPerson=0;
  const UP=new T.Vector3(0,1,0);

  // ---------------------------------------------------------------------
  // Dec 6 pass 2: shared cast-bronze workshop parts (local to this exhibit).
  // ---------------------------------------------------------------------
  let seed=11;
  const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  function tiled(art,u=1,v=1){
    art.texture.wrapS=art.texture.wrapT=T.RepeatWrapping;
    art.texture.repeat.set(u,v);
    return art.texture;
  }
  // Fissured bark for the cast tree: vertical cracks, raised plates, pits.
  const barkArt=makeTexture(256,1024,(c,w,h)=>{
    c.fillStyle='#a4a19c';c.fillRect(0,0,w,h);
    for(let i=0;i<520;i++){
      const g=170+Math.floor(rnd()*70);
      c.fillStyle=`rgba(${g},${g},${g},.45)`;
      const x=rnd()*w,y=rnd()*h,pw=3+rnd()*14,ph=10+rnd()*48;
      for(const dx of [-w,0,w])for(const dy of [-h,0,h])c.fillRect(x+dx,y+dy,pw,ph);
    }
    for(let i=0;i<230;i++){
      const g=34+Math.floor(rnd()*60);
      const x=rnd()*w,y=rnd()*h,len=70+rnd()*300,wid=1.2+rnd()*4.2;
      const pts=[[x,y]];for(let k=1;k<=9;k++)pts.push([pts[k-1][0]+(rnd()-.5)*9,y+len*k/9]);
      c.strokeStyle=`rgb(${g},${g-3},${g-6})`;c.lineWidth=wid;c.lineCap='round';
      for(const dx of [-w,0,w])for(const dy of [-h,0]){
        c.beginPath();pts.forEach(([px,py],k)=>k?c.lineTo(px+dx,py+dy):c.moveTo(px+dx,py+dy));c.stroke();
      }
    }
  });
  const barkTex=tiled(barkArt);
  // Diamond knurl for every control knob.
  const knurlArt=makeTexture(128,128,(c,w,h)=>{
    c.fillStyle='#d8d8d8';c.fillRect(0,0,w,h);c.strokeStyle='#3c3c3c';c.lineWidth=3;
    for(let i=-w;i<2*w;i+=16){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+h,h);c.stroke();
      c.beginPath();c.moveTo(i,h);c.lineTo(i+h,0);c.stroke();
    }
  });
  const knurlTex=tiled(knurlArt,10,3);
  const brassHex=0xe5b668, bronzeHex=0x9a7448;
  const knurled=new T.MeshStandardMaterial({color:0xc9c2b5,metalness:.95,roughness:.34,
    map:knurlTex,bumpMap:knurlTex,bumpScale:1.4,roughnessMap:knurlTex});
  const steel=new T.MeshStandardMaterial({color:0xd2cdc4,metalness:.96,roughness:.2,envMapIntensity:1.2});
  const darkBronze=new T.MeshStandardMaterial({color:0x4a3a2b,metalness:.82,roughness:.48});
  // Engraved brass: the lettering is cut into the plate (dark fill + bump).
  function engraved(text,w,h,{color=brassHex,ink='#2b211a',font=.58,mono=true,ground='#efe6d4'}={}){
    const W=512,H=Math.max(32,Math.round(512*h/w));
    const art=makeTexture(W,H,(c)=>{
      c.fillStyle=ground;c.fillRect(0,0,W,H);
      for(let i=0;i<W;i+=2){c.fillStyle=`rgba(255,255,255,${.05+.08*rnd()})`;c.fillRect(i,0,1,H);}
      c.strokeStyle='rgba(60,45,30,.55)';c.lineWidth=4;c.strokeRect(10,10,W-20,H-20);
      c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
      c.font='700 '+Math.floor(H*font)+'px '+(mono?'ui-monospace, monospace':'Georgia, serif');
      c.fillText(text,W/2,H*.53,W-44);
    });
    return new T.MeshStandardMaterial({color,metalness:.45,roughness:.48,map:art.texture,
      bumpMap:art.texture,bumpScale:-.006,emissive:0x57371a,emissiveMap:art.texture});
  }
  function brassPlate(parent,p,w,h,text,options={}){
    const g=group(parent,p);
    box(g,[w+.04,h+.04,.035],darkBronze,[0,0,-.02]);
    plane(g,w,h,engraved(text,w,h,options),[0,0,.0],true);
    return g;
  }
  // A lit instrument readout. Shows only labels the chapter already shows,
  // plus a bar for the control's position.
  function readout(parent,p,w=.66,h=.24){
    const W=512,H=Math.round(512*h/w);
    const art=makeTexture(W,H);
    const lit=display(art.texture,'lcd');
    lit.emissive=new T.Color(0xffffff);lit.emissiveMap=art.texture;lit.emissiveIntensity=.95;
    const g=group(parent,p);
    box(g,[w+.07,h+.07,.06],darkBronze,[0,0,-.035]);
    plane(g,w,h,lit,[0,0,.0],true);
    for(const s of [-1,1])t.fastener?.(g,[s*(w/2+.018),0,.0],.012);
    let shown='';
    return {group:g,set(text,frac=0){
      const key=text+'|'+Math.round(clamp(frac)*48);
      if(key===shown)return;shown=key;
      const c=art.context;
      c.fillStyle='#120d08';c.fillRect(0,0,W,H);
      const glow=c.createLinearGradient(0,0,0,H);glow.addColorStop(0,'#2a1c0c');glow.addColorStop(1,'#0d0905');
      c.fillStyle=glow;c.fillRect(6,6,W-12,H-12);
      c.fillStyle='#ffc46b';c.shadowColor='#ff9d2b';c.shadowBlur=14;
      c.textAlign='center';c.textBaseline='middle';
      c.font='700 '+Math.floor(H*.36)+'px ui-monospace, monospace';
      c.fillText(text,W/2,H*.38,W-40);
      c.shadowBlur=0;
      c.strokeStyle='#ffc46b88';c.lineWidth=3;c.strokeRect(28,H*.7,W-56,H*.16);
      c.fillStyle='#ffc46b';c.fillRect(32,H*.7+4,(W-64)*clamp(frac),H*.16-8);
      art.texture.needsUpdate=true;
      t.invalidate?.();
    }};
  }
  // Rail with a knurled sleeve that runs along the grasp segment.
  function railControl(parent,from,to,{rail=true,screenAt=[0,.36,.04],tilt=-.32,size=[.7,.24],ticks=12}={}){
    const a=new T.Vector3(...from),b=new T.Vector3(...to);
    const dir=b.clone().sub(a).normalize();
    if(rail){
      rod(parent,from,to,.024,steel);
      for(const e of [from,to]){
        const stop=disk(parent,.06,.07,metal(brassHex,.3),e);
        stop.quaternion.setFromUnitVectors(UP,dir);
      }
      for(let i=1;i<ticks;i++){
        const p=point(from,to,i/ticks);p[1]-=.045;
        box(parent,[.012,.05,i%4?.05:.11],darkBronze,p).quaternion.setFromUnitVectors(new T.Vector3(1,0,0),dir);
      }
    }
    const carriage=group(parent,from);
    const sleeve=group(carriage);sleeve.quaternion.setFromUnitVectors(UP,dir);
    mesh(sleeve,new T.CylinderGeometry(.088,.088,.2,40,1),knurled);
    for(const s of [-1,1])disk(sleeve,.096,.03,steel,[0,s*.115,0],40);
    const stalk=rod(carriage,[0,0,0],[screenAt[0]*.8,screenAt[1]-.12,screenAt[2]*.8],.014,steel);
    stalk.castShadow=true;
    const lcd=readout(carriage,screenAt,...size);
    lcd.group.rotation.x=tilt;
    return {carriage,lcd,set(u,text,frac=u){move(carriage,point(from,to,u));lcd.set(text,frac);}};
  }

  function marker(parent, p, color, size=1) {
    const collar=group(parent,p);collar.scale.setScalar(size);
    const setting=metal(0xb7cbbc,.26);
    disk(collar,.22,.088,setting,[0,-.05,0]);
    disk(collar,.18,.059,polymer(color),[0,.013,0]);
    bead(collar,.125,new T.MeshPhysicalMaterial({ color, roughness:.19, metalness:.08,
      clearcoat:1, clearcoatRoughness:.095 }),[0,.103,0]).scale.y=.64;
    const pin = metal(0x9c7b67,.37);
    for (let detail=0;detail<5;detail++) {
      ring(collar,[0,-.046+detail*.012,0],.214,.004,pin);
    }
    ring(collar,[0,.03,0],.19,.015,setting);
    ring(collar,[0,.064,0],.114,.008,pin);
    for (let i=0;i<4;i++){
      const a=Math.PI*(.25+i*.5);
      const claw=bead(collar,.012,setting,[.124*Math.cos(a),.08,.124*Math.sin(a)]);
      claw.scale.y=2.15;
    }
    for(const x of [-.142,.142]) disk(collar,.018,.021,ink(0xefead3),[x,.075,0],13);
    return collar;
  }

  // Tapered, curved branch tubes written into one dynamic geometry.
  function branchBuffer(capacity,S=9,R=10){
    const vpe=(S+1)*(R+1),n=capacity*vpe;
    const geometry=new T.BufferGeometry();
    const pos=new Float32Array(n*3),nrm=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3);
    const index=new Uint32Array(capacity*S*R*6);
    let k=0;
    for(let e=0;e<capacity;e++){const base=e*vpe;
      for(let i=0;i<S;i++)for(let j=0;j<R;j++){
        const a=base+i*(R+1)+j,b=a+R+1;
        index[k++]=a;index[k++]=a+1;index[k++]=b;index[k++]=a+1;index[k++]=b+1;index[k++]=b;
      }}
    geometry.setIndex(new T.BufferAttribute(index,1));
    const attr=(name,arr,size)=>{const at=new T.BufferAttribute(arr,size);at.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,at);return at;};
    const P=attr('position',pos,3),N=attr('normal',nrm,3),U=attr('uv',uv,2),C=attr('color',col,3);
    geometry.boundingSphere=new T.Sphere(new T.Vector3(0,2.3,0),4.2);
    const cos=[],sin=[];for(let j=0;j<=R;j++){cos.push(Math.cos(j/R*Math.PI*2));sin.push(Math.sin(j/R*Math.PI*2));}
    return {geometry,
      write(e,a,b,r0,r1,cr,cg,cb){
        const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,hl=Math.hypot(dx,dz);
        const nx=hl<1e-5?1:-dz/hl,nz=hl<1e-5?0:dx/hl;
        const rise=Math.max(dy,0);
        const p1x=a.x,p1y=a.y+.55*rise,p1z=a.z;
        const p2x=b.x-dx*.28,p2y=b.y-.22*rise,p2z=b.z-dz*.28;
        let v=0,px=a.x,py=a.y,pz=a.z,o=e*vpe;
        for(let i=0;i<=S;i++){
          const s=i/S,q=1-s;
          const w0=q*q*q,w1=3*q*q*s,w2=3*q*s*s,w3=s*s*s;
          const x=w0*a.x+w1*p1x+w2*p2x+w3*b.x,y=w0*a.y+w1*p1y+w2*p2y+w3*b.y,z=w0*a.z+w1*p1z+w2*p2z+w3*b.z;
          const d0=3*q*q,d1=6*q*s,d2=3*s*s;
          let tx=d0*(p1x-a.x)+d1*(p2x-p1x)+d2*(b.x-p2x),ty=d0*(p1y-a.y)+d1*(p2y-p1y)+d2*(b.y-p2y),tz=d0*(p1z-a.z)+d1*(p2z-p1z)+d2*(b.z-p2z);
          let tl=Math.hypot(tx,ty,tz);if(tl<1e-6){tx=0;ty=1;tz=0;tl=1;}tx/=tl;ty/=tl;tz/=tl;
          let bx=ty*nz,by=tz*nx-tx*nz,bz=-ty*nx;const bl=Math.hypot(bx,by,bz)||1;bx/=bl;by/=bl;bz/=bl;
          v+=Math.hypot(x-px,y-py,z-pz)*1.4;px=x;py=y;pz=z;
          // A slight swell at both ends lets the branch melt into its knot.
          const r=(r0+(r1-r0)*s)*(1+.22*Math.pow(Math.abs(2*s-1),6));
          for(let j=0;j<=R;j++,o++){
            const ux=cos[j]*nx+sin[j]*bx,uy=sin[j]*by,uz=cos[j]*nz+sin[j]*bz;
            pos[o*3]=x+r*ux;pos[o*3+1]=y+r*uy;pos[o*3+2]=z+r*uz;
            nrm[o*3]=ux;nrm[o*3+1]=uy;nrm[o*3+2]=uz;
            uv[o*2]=j/R*1.5;uv[o*2+1]=v;
            col[o*3]=cr;col[o*3+1]=cg;col[o*3+2]=cb;
          }
        }
      },
      commit(count){
        geometry.setDrawRange(0,count*S*R*6);
        P.needsUpdate=N.needsUpdate=U.needsUpdate=C.needsUpdate=true;
      }};
  }

  function tree(parent, mode, bare=false) {
    if(!bare) stand(parent,0,0,7.66,4.26);
    const graph=group(parent);
    const {people,links:edges}=window.familySample;
    const ancestry=subjects.map(id=>{
      const parents=person=>edges.filter(([a,b])=>b===person&&people[a][0]<people[b][0]);
      const first=parents(id);
      const second=first.flatMap(([a])=>parents(a));
      return [first,second].map(level=>new Set(level));
    });
    const regions=[0x70caff,0xf8b962,0xfa836f,0x878bff,0xd476c9,0xf8df8f,0x93ccd4];
    // Dec 6 pass 2b: one cast-bronze tree. Every parent-to-child link is a
    // curved, tapered bark tube; girth grows with the descendants carried,
    // so the central line reads as a trunk. Knots blend the joints; each
    // person is a small cast medallion with an enamel face in the colour of
    // their birth region, seated on the knot.
    const children=people.map(()=>[]);
    edges.forEach(([a,b])=>{ if(people[a][0]<people[b][0]) children[a].push(b); });
    const carried=people.map(()=>-1);
    const count=i=>{ if(carried[i]>=0) return carried[i]; carried[i]=0;
      let n=0; for(const c of children[i]) n+=1+count(c); return carried[i]=n; };
    people.forEach((_,i)=>count(i));
    const girth=i=>Math.min(.13,.015+.0069*Math.sqrt(carried[i]+1));
    const barkMat=new T.MeshStandardMaterial({vertexColors:true,map:barkTex,bumpMap:barkTex,bumpScale:.095,
      roughnessMap:barkTex,roughness:.58,metalness:.72,envMapIntensity:1.25});
    const branches=branchBuffer(edges.length);
    const wood=mesh(graph,branches.geometry,barkMat);
    wood.frustumCulled=false;
    const glowBuf=branchBuffer(16,9,12);
    const glow=mesh(graph,glowBuf.geometry,lightGuide(0xffcf73));
    glow.frustumCulled=false;glow.castShadow=false;
    const knotMat=new T.MeshStandardMaterial({map:barkTex,bumpMap:barkTex,bumpScale:.095,roughnessMap:barkTex,
      roughness:.58,metalness:.72,envMapIntensity:1.25});
    const knots=new T.InstancedMesh(new T.SphereGeometry(1,16,12),knotMat,people.length);
    // Cast cup with a beaded rim, holding a round enamel bead: reads as a
    // coloured bead from every side, seated in bronze on its knot.
    const bezelGeo=new T.LatheGeometry([[.001,-.6],[.5,-.47],[.88,-.26],[.97,-.14],[.97,.04],[1.02,.085],[1.02,.17],[.94,.24],[.83,.24],[.81,.07]].map(([r,y])=>new T.Vector2(r,y)),24);
    // A turned stepped rim around a convex, translucent-looking cabochon.
    const enamelGeo=new T.SphereGeometry(.86,22,14).scale(1,.84,1).translate(0,.28,0);
    const bezels=new T.InstancedMesh(bezelGeo,new T.MeshStandardMaterial({metalness:.92,roughness:.3,
      bumpMap:knurlTex,bumpScale:.013,envMapIntensity:1.5}),people.length);
    const enamel=new T.InstancedMesh(enamelGeo,new T.MeshPhysicalMaterial({roughness:.2,metalness:.05,
      clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.1}),people.length);
    for(const m of [knots,bezels,enamel]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;graph.add(m);}
    // Root flare: the trunk is planted in the base.
    const flare=[[.001,-.095],[.46,-.095],[.36,-.07],[.25,-.03],[.18,.03],[.145,.09],[.13,.13]].map(([r,y])=>new T.Vector2(r,y));
    const root=mesh(graph,new T.LatheGeometry(flare,40),new T.MeshStandardMaterial({color:0xb08a5e,map:barkTex,
      bumpMap:barkTex,bumpScale:.095,roughnessMap:barkTex,roughness:.58,metalness:.72}));
    const pos=people.map(()=>new T.Vector3()),face=people.map(()=>new T.Vector3());
    const pen=new T.Object3D(),col=new T.Color();
    const bronze=new T.Color(0xb08a5e),gold=new T.Color(0xffcf73);
    const patina=regions.map(hex=>new T.Color(hex).lerp(bronze,.86));
    const hsl={};
    const deep=regions.map(hex=>{const c=new T.Color(hex);c.getHSL(hsl);return c.setHSL(hsl.h,Math.min(1,hsl.s*1.15+.1),hsl.l*.72);});
    const centralCol=new T.Color(0xc49a66);
    const ash=new T.Color(0x6b625a);
    // Engraved base: polar distance rings, 12 bearings, a graduated rim.
    disk(graph,2.12,.07,darkBronze,[0,-.128,0],160);
    // A brass bezel, stepped foot and a recessed enamel dial below the tree.
    const spun=metal(t.product(0xdba95f),.27);
    const profile=[[1.95,-.17],[2.12,-.17],[2.18,-.151],[2.18,-.132],
      [2.13,-.126],[2.13,-.101],[2.15,-.094],[2.15,-.072],[2.135,-.063],[2.08,-.063],[2.074,-.094]];
    mesh(graph,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),144),spun);
    ring(graph,[0,-.084,0],.47,.016,spun);
    disk(graph,.40,.036,spun,[0,-.079,0],96);
    const baseArt=makeTexture(1536,1536,(c,w)=>{
      const g=c.createRadialGradient(w/2,w/2,40,w/2,w/2,w/2);g.addColorStop(0,'#1a5955');g.addColorStop(1,'#061b22');
      c.fillStyle=g;c.fillRect(0,0,w,w);
      c.translate(w/2,w/2);c.strokeStyle='#d8bb80';
      const k=w/2/2.1;
      // Alternate facets follow the same twelve bearings as the branches.
      for(let i=0;i<12;i++) {
        c.save(); c.rotate(i*Math.PI/6);
        const tip=i%3===0 ? 1.88 : 1.49;
        c.fillStyle='#c9b277aa';c.beginPath();
        c.moveTo(0,-.45*k);c.lineTo(-.10*k,-.80*k);c.lineTo(0,-tip*k);c.fill();
        c.fillStyle='#73613daa';c.beginPath();
        c.moveTo(0,-.45*k);c.lineTo(.10*k,-.80*k);c.lineTo(0,-tip*k);c.fill();
        c.restore();
      }
      for(let r=1;r<=5;r++){c.lineWidth=r===5?6:3.5;c.beginPath();c.arc(0,0,r*.411*k,0,Math.PI*2);c.stroke();}
      c.lineWidth=2.5;
      for(let i=0;i<12;i++){const a=i*Math.PI/6;c.beginPath();c.moveTo(Math.sin(a)*.2*k,Math.cos(a)*.2*k);c.lineTo(Math.sin(a)*2.06*k,Math.cos(a)*2.06*k);c.stroke();}
      for(let i=0;i<144;i++){const a=i*Math.PI/72,l=i%12?.05:.11;c.lineWidth=i%12?2:4;
        c.beginPath();c.moveTo(Math.sin(a)*(2.07-l)*k,Math.cos(a)*(2.07-l)*k);c.lineTo(Math.sin(a)*2.07*k,Math.cos(a)*2.07*k);c.stroke();}
    });
    const baseTop=mesh(graph,new T.CircleGeometry(2.08,128),new T.MeshStandardMaterial({map:baseArt.texture,
      bumpMap:baseArt.texture,bumpScale:-.012,metalness:.25,roughness:.61}),0,-.092,0);
    baseTop.rotation.x=-Math.PI/2;
    // Date bands: graduated brass rings with engraved year plates on a
    // vertical year column, like the scale of an instrument.
    const tickArt=makeTexture(2048,48,(c,w,h)=>{
      c.fillStyle='#efe3c8';c.fillRect(0,0,w,h);c.fillStyle='#2b2117';
      for(let i=0;i<180;i++){const x=i/180*w;c.fillRect(x,0,i%15?4:8,i%15?h*.55:h);}
    });
    const bandGeo=new T.LatheGeometry([[2.1,-.012],[2.155,-.012],[2.155,.012],[2.1,.012],[2.1,-.012]].map(([r,y])=>new T.Vector2(r,y)),180);
    const bandMat=new T.MeshStandardMaterial({color:0xd0a361,metalness:.78,roughness:.38,map:tickArt.texture,bumpMap:tickArt.texture,bumpScale:-.012});
    const columnX=-2.32,columnZ=.33;
    const dateSections=[1640,1750,1850,1950,2023].map(year=>{
      const section=group(graph);
      const band=mesh(section,bandGeo,bandMat);
      const text=brassPlate(section,[columnX-.52,0,columnZ+.02],.66,.25,String(year));
      if(!bare){
        rod(section,[columnX-.16,0,columnZ],[-2.1,0,.30],.018,metal(brassHex,.3));
        box(section,[.12,.07,.07],darkBronze,[columnX-.13,0,columnZ]);
        disk(section,.071,.126,spun,[columnX,0,columnZ],32);
        disk(section,.075,.026,darkBronze,[columnX,0,columnZ],32);
      }
      return {section,year,line:band,text};
    });
    let column,front;
    if(!bare){
      rod(graph,[columnX,-.06,columnZ],[columnX,4.78,columnZ],.03,steel);
      disk(graph,.18,.078,spun,[columnX,-.14,columnZ],48);
      disk(graph,.13,.081,darkBronze,[columnX,-.06,columnZ],40);
      bead(graph,.06,metal(brassHex,.25),[columnX,4.82,columnZ]);
      column=railControl(graph,[columnX,.18,columnZ],[columnX,4.62,columnZ],{rail:false,screenAt:[.3,.0,.3],tilt:0,size:[.56,.2]});
      front=railControl(graph,[-3.1,.17,1.91],[3.07,.17,1.91],{screenAt:[0,.4,.05],size:[.78,.26]});
    }
    function cloud(amount,variant){
      const selected = mode==='ancestry'?variant:selectedPerson;
      const [direct, grandparents] = ancestry[selected];
      const highlighted = new Set([subjects[selected]]);
      for (const edge of [...direct,...grandparents]) edge.forEach(i=>highlighted.add(i));
      const flat=mode==='flat'?amount:mode==='tree'&&variant<2?(variant?amount:1-amount):0;
      const yearY=year=>.10+(year-1640)/383*4.54*(1-flat);
      const quiet=mode==='ancestry';
      dateSections.forEach(({section,year})=>{
        section.position.y=yearY(year);
        section.visible=flat<.62&&!quiet;
      });
      const tilt=mix(.32,1.45,smooth(flat));
      people.forEach(([year,bearing,radius,region],i)=>{
        const a=(bearing-Math.PI)*(mode==='tree'&&variant===2?mix(.18,1,amount):1);
        const r=mode==='tree'&&variant===3?mix(.54,radius,amount):radius;
        // A tiny separation keeps spouses with equal years legible on the spine.
        const distance=2.04*r+(r===0?.039:0);
        const spread=mode==='flat'?smooth(amount):0;
        const heading=a+spread*.035*Math.sin(i*2.399);
        const extension=spread*(highlighted.has(i)?.14+(i%4)*.045:.055*Math.sin(i*1.71));
        pos[i].set(Math.sin(heading)*(distance+extension),yearY(year),Math.cos(heading)*(distance+extension));
        face[i].set(Math.sin(heading)*Math.cos(tilt),Math.sin(tilt),Math.cos(heading)*Math.cos(tilt));
        const active=highlighted.has(i)&&(quiet||mode==='flat');
        const knot=Math.max(.026,girth(i)*1.12);
        pen.position.copy(pos[i]);pen.quaternion.identity();pen.scale.setScalar(knot);
        pen.updateMatrix();knots.setMatrixAt(i,pen.matrix);
        knots.setColorAt(i,col.copy(bronze).multiplyScalar(quiet&&!active?.3:1));
        const size=active?.116:.074;
        pen.position.addScaledVector(face[i],knot*.72);
        pen.quaternion.setFromUnitVectors(UP,face[i]);pen.scale.setScalar(size);
        pen.updateMatrix();bezels.setMatrixAt(i,pen.matrix);enamel.setMatrixAt(i,pen.matrix);
        bezels.setColorAt(i,col.set(active?0xffd48a:0xc79a62).multiplyScalar(quiet&&!active?.3:1));
        enamel.setColorAt(i,active?col.set(0xffdb8b):quiet?col.copy(deep[region]).lerp(ash,.7).multiplyScalar(.16):col.copy(deep[region]));
      });
      let lit=0;
      edges.forEach((edge,i)=>{
        const [a,b]=edge;
        const revealed=(quiet||mode==='flat')&&(direct.has(edge) && amount>.12 || grandparents.has(edge) && amount>.53);
        const central=people[a][2]===0&&people[b][2]===0;
        const child=people[a][0]<people[b][0]?b:a,parentNode=child===b?a:b;
        const g=girth(child)*(central?1.18:1);
        const c=revealed?gold:central?centralCol:patina[people[b][3]];
        const k=quiet&&!revealed?.3:1;
        branches.write(i,pos[parentNode],pos[child],g*1.04,g*.84,c.r*k,c.g*k,c.b*k);
        if(revealed&&lit<16)glowBuf.write(lit++,pos[parentNode],pos[child],g*1.04+.022,g*.84+.022,1,1,1);
      });
      branches.commit(edges.length);glowBuf.commit(lit);
      glow.visible=lit>0;
      root.visible=flat<.95;
      for(const m of [knots,bezels,enamel]){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}
    }
    const axis=[[-3.1,.17,1.91],[3.07,.17,1.91]];
    const focus = subjects.map(()=>group(graph));
    for (const node of focus) {
      const halo=mesh(node,new T.TorusGeometry(.13,.02,14,48),lightGuide(0xffda83));
      halo.castShadow=false;
    }
    const personLabels = focus.map((node,i)=>typePlate(node,[0,.24,0],.55,i?'Sam':'Ada',{
      height:.24,ground:'#332533',foreground:'#ffe5a1',upright:true
    }));
    const halos=focus.map(node=>node.children[0]);
    function view(activeMode) {
      return {
        ports: { person: () => focus[personIndex] },
        continueWith: id => id === 'ancestry' || id === 'flat' ? view(id) : null,
        part: () => focus[personIndex],
        shotStyle: activeMode==='ancestry' ? 'orbit' : activeMode==='flat' ? 'overhead' : 'eye',
        shot: { ...(activeMode==='ancestry' ? shot([0,2.6,.15],6.4,5.2,.69,.31)
          : activeMode==='flat' ? shot([0,.6,.03],6.6,5.6,.14,.86)
          : shot([-.19,2.19,.04],7.3,6.62,.3,.265)), swing:Math.PI,phoneWidth:6.92 },
        grasp:({amount,variant})=>activeMode==='tree'&&variant<2?
          grip([-2.32,.18,.33],[-2.32,4.62,.33],amount):grip(...axis,amount),
        update({amount,variant}){
          mode = activeMode;
          if(mode==='ancestry') selectedPerson = variant;
          personIndex = selectedPerson;
          cloud(amount,variant);
          focus.forEach((node,i)=>{
            const id=subjects[i];
            node.position.copy(pos[id]).addScaledVector(face[id],Math.max(.026,girth(id)*1.12)*.72);
            halos[i].quaternion.setFromUnitVectors(new T.Vector3(0,0,1),face[id]);
            node.visible = i===personIndex;
            personLabels[i].visible = mode==='ancestry'&&i===personIndex;
          });
          if(column){
            const vertical=mode==='tree'&&variant<2;
            column.carriage.visible=vertical;front.carriage.visible=!vertical;
            const modeName=['Birth year','Flattened','Branch angle','Lineage distance'];
            if(vertical) column.set(amount,modeName[variant]);
            else front.set(amount,mode==='tree'?modeName[variant]:mode==='ancestry'?names[variant]:'Flatten the branch');
          }
          if (mode==='tree') return [tag([0,4.77,-.65],'420 people · 1640–2023','light'),
            tag([0,.16,1.98],variant===2?'Branch by direction':variant===3?'Distance from the selected line':'Color shows birth region')];
          if (mode==='ancestry') return [tag([1.6,3.05,.35],amount>.53?'Grandparents in the recorded line':'Parents of '+(variant?'Sam':'Ada'),'light')];
          return [tag([0,.30,1.91],amount>.94?'Same connections':'Same highlighted lineage','light')];
        }
      };
    }
    let personIndex = 0;
    return view(mode);
  }

  // ---------------------------------------------------------------------
  // Relief map: the coastline raised from a blurred land mask, a glossy sea.
  // ---------------------------------------------------------------------
  let relief;
  function reliefParts(w,d){
    if(relief) return relief;
    const cw=620,ch=360;
    const mask=document.createElement('canvas');mask.width=cw;mask.height=ch;
    const m=mask.getContext('2d',{willReadFrequently:true});
    m.fillStyle='#000';m.fillRect(0,0,cw,ch);m.save();m.scale(.125,.125);
    m.fillStyle='#fff';m.fill(new Path2D(window.researchCoast),'evenodd');m.restore();
    const soft=document.createElement('canvas');soft.width=cw;soft.height=ch;
    const s=soft.getContext('2d',{willReadFrequently:true});
    s.fillStyle='#000';s.fillRect(0,0,cw,ch);s.filter='blur(9px)';s.drawImage(mask,0,0);
    const hard=m.getImageData(0,0,cw,ch).data,blur=s.getImageData(0,0,cw,ch).data;
    const W=w-.16,D=d-.16;
    function height(x,z){
      const px=Math.min(cw-1,Math.max(0,Math.round((x/W+.5)*(cw-1))));
      const py=Math.min(ch-1,Math.max(0,Math.round((z/D+.5)*(ch-1))));
      const k=(py*cw+px)*4,land=hard[k]>110,inner=blur[k]/255;
      const n=(Math.sin(x*7.1+z*3.3)+Math.sin(x*3.7-z*8.9)+.6*Math.sin(x*15.3+z*11.7))/2.6;
      return land?.045+.2*inner*inner*(.72+.28*n):-.035+.03*inner;
    }
    const geometry=new T.PlaneGeometry(W,D,230,134);
    const p=geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,height(p.getX(i),-p.getY(i)));
    geometry.computeVertexNormals();
    const contours=fluidTexture(1240,720,3);
    screen(contours,(c,w,h)=>{
      c.fillStyle='#22404d';c.fillRect(0,0,w,h);
      const coast=new Path2D(window.researchCoast);
      c.save();c.scale(.25,.25);
      for(const line of [78,48,18]){c.strokeStyle='#86a9aa30';c.lineWidth=line;c.stroke(coast);}
      c.fillStyle='#c9b07c';c.fill(coast,'evenodd');
      c.strokeStyle='#7d6a49';c.lineWidth=5;c.stroke(coast);
      c.restore();
      c.lineWidth=1.25;c.strokeStyle='#e8dcc244';
      for(let x=0;x<w;x+=84){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
      for(let y=0;y<h;y+=63){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
      label(c,65,635,'WEST',26,'#efe7d1');
      label(c,1020,620,'EAST',26,'#283347');
    });
    const land=new T.MeshStandardMaterial({map:contours.texture,roughness:.74,metalness:.06});
    const sea=new T.MeshPhysicalMaterial({color:0x2a6577,roughness:.1,metalness:.05,clearcoat:1,clearcoatRoughness:.05,
      transparent:true,opacity:.58,depthWrite:false});
    return relief={geometry,land,sea,height,W,D};
  }
  function mapFixture(parent,x=0,z=0,scale=1) {
    const map=group(parent,[x,-.07,z]);map.scale.setScalar(scale);
    const w=6.88,d=3.96;
    plate(map,w,d,.19,.13,metal(0x5f4f3f,.45),[0,-.38,0],.039);
    const r=reliefParts(w,d);
    const ground=mesh(map,r.geometry,r.land,0,-.16,0);ground.rotation.x=-Math.PI/2;
    const water=mesh(map,new T.PlaneGeometry(r.W,r.D),r.sea,0,-.13,0);water.rotation.x=-Math.PI/2;
    water.castShadow=false;
    mountingScrews(map,6.54,3.62,-.048);
    map.userData.ground=(x,z)=>-.16+r.height(x,z);
    return map;
  }
  function moves(parent){
    const map=mapFixture(parent);
    stand(parent,0,0,7.37,4.37,0x3d6157,-.63);
    const towns=[[-2.18,.01,.56],[2.16,.01,-.67]];
    const tops=[];
    const heads=towns.map((p,i)=>{
      const base=Math.max(map.userData.ground(p[0],p[2]),-.13);
      const top=base+.95;tops.push([p[0],top,p[2]]);
      disk(map,.09,.03,darkBronze,[p[0],base+.01,p[2]],32);
      rod(map,[p[0],base,p[2]],[p[0],top,p[2]],.022,steel);
      const head=bead(map,.12,new T.MeshPhysicalMaterial({color:i?Europe:0xd8ae65,roughness:.18,clearcoat:1,clearcoatRoughness:.05}),[p[0],top,p[2]]);
      ring(map,[p[0],base+.02,p[2]],.3,.012,metal(0xe2d59a,.3));
      return {head,base};
    });
    // The route: a cast bronze arc with a lit section that follows the record.
    const from=[tops[0][0],tops[0][1]+.1,tops[0][2]],to=[tops[1][0],tops[1][1]+.1,tops[1][2]];
    const curve=new T.CatmullRomCurve3(Array.from({length:33},(_,i)=>new T.Vector3(...archPath(from,to,i/32,1.1))));
    mesh(map,new T.TubeGeometry(curve,120,.03,16,false),metal(bronzeHex,.4));
    const litGeo=new T.TubeGeometry(curve,120,.042,16,false);
    const litTube=mesh(map,litGeo,lightGuide(0xffc078));litTube.castShadow=false;
    const pulse=bead(map,.085,lightGuide(0xffe2a8),from);pulse.castShadow=false;
    // Engraved event discs drop onto the pins; two share Town B.
    const stamps=['Birth','Marriage','Death'].map((name,i)=>{
      const town=i?1:0;
      const g=group(map,[towns[town][0],0,towns[town][2]]);
      const y=heads[town].base+.16+(i===2?.13:0);
      g.userData.rest=y;
      disk(g,.24,.06,metal(i?0xb9a27b:0xd2b47a,.32),[0,0,0],72);
      const top=mesh(g,new T.CircleGeometry(.205,48),engraved(name,.41,.41,{font:.2,mono:false}),0,.032,0);
      top.rotation.x=-Math.PI/2;
      return g;
    });
    const control=railControl(parent,[-2.18,.27,1.78],[2.16,.27,1.78],{screenAt:[0,.42,.05],size:[.78,.26]});
    return {
      part: () => stamps.findLast(stamp => stamp.visible) || heads[0].head,
      shotStyle:'overhead',
      shot:shot([0,.29,-.01],8.25,5.31,.15,.70),
      grasp:({amount})=>grip([-2.18,.27,1.78],[2.16,.27,1.78],amount),
      update({amount}){
        const u=clamp((amount-.16)/.56);
        litGeo.setDrawRange(0,Math.round(u*120)*16*6);
        litTube.visible=u>0;
        pulse.visible=u>0&&u<1;
        move(pulse,curve.getPointAt(u).toArray());
        stamps.forEach((stamp,i)=>{
          const thr=[.0,.48,.78][i];
          stamp.visible=amount>thr;
          const drop=1-smooth(clamp((amount-thr)/.12));
          stamp.position.y=stamp.userData.rest+drop*1.1;
          stamp.rotation.y=drop*1.6;
        });
        heads[1].head.scale.setScalar(amount>.48?1.25:1);
        const latest=amount>.78?'Death':amount>.48?'Marriage':'Birth';
        control.set(amount,latest);
        return [tag([towns[0][0],.45,.98],names[selectedPerson]+' · birth'),tag([towns[1][0],.65,-1.16],amount>.78?'Town B · two events':'Town B','light')];
      }
    };
  }

  function views(parent) {
    // One hinged triptych: tree, map and chart bays share one cast base and
    // one beam of light that follows the record through all three views.
    const stages=[-2.83,0,2.83];
    const baseMat=polymer(0x2e2620,.7);
    t.chassis(parent,8.7,3.4,.16,.12,baseMat,[0,-.28,0],.03);
    t.chassis(parent,8.5,.12,.08,.04,metal(brassHex,.35),[0,-.15,1.62],.02);
    for(const [i,x] of stages.entries()){
      const panel=group(parent,[x,-.18,-1.45]);
      panel.rotation.y=[.38,0,-.38][i];
      plate(panel,2.6,.09,1.25,.04,darkBronze,[0,.62,0],.02);
      brassPlate(panel,[0,1.0,.07],1.3,.3,['Tree','Map','Chart'][i],{mono:false});
      if(i!==1)plate(parent,2.55,2.9,.05,.08,polymer(0x3b3129,.78),[x,-.2,0],.02);
      if(i<2)for(const y of [.2,.65,1.1])disk(parent,.05,.32,metal(brassHex,.3),[x+1.415,-.18+y,-1.38+(i?-.2:.2)],24);
    }
    const treeGroup=group(parent,[-2.82,-.08,-.16]);
    const treenodes=[[-.72,.38,.39],[.54,.72,.12],[-.34,1.19,-.52],[.58,1.55,-.80]];
    const barkish=new T.MeshStandardMaterial({color:0xb08a5e,map:barkTex,bumpMap:barkTex,bumpScale:2,metalness:.78,roughness:.8});
    mesh(treeGroup,new T.LatheGeometry([[.001,-.06],[.34,-.06],[.2,0],[.12,.12],[.1,.3]].map(([r,y])=>new T.Vector2(r,y)),32),barkish,-.72,.06,.39);
    const moving=marker(treeGroup,treenodes[0],0xd8ae65,.92);
    treenodes.forEach((p,i)=>{if(i){
      marker(treeGroup,p,i<2?America:Europe,.78);
      const a=treenodes[0];
      t.tube(treeGroup,[a,[a[0],(a[1]+p[1])*.6,a[2]],[mix(a[0],p[0],.7),p[1]-.15,mix(a[2],p[2],.7)],p],.05-.008*i,barkish);
    }});
    const map=mapFixture(parent,0,-.02,.35);
    const recordStart=[2,0,.32];
    const record=group(map,recordStart);
    rod(record,[0,0,0],[0,2.2,0],.05,steel);
    const recordHead=bead(record,.26,new T.MeshPhysicalMaterial({color:Europe,roughness:.16,clearcoat:1}),[0,2.2,0]);
    // Chart: two stacks of enamelled counters, East and West.
    const coinMat=c=>new T.MeshPhysicalMaterial({color:c,roughness:.24,metalness:.55,clearcoat:.8});
    const posts=[];
    for(let i=0;i<2;i++){
      const x=2.83+(i-.5)*.84;
      disk(parent,.36,.05,darkBronze,[x,-.12,-.08],48);
      rod(parent,[x,-.1,-.08],[x,1.12,-.08],.016,steel);
      posts.push(Array.from({length:3},(_,n)=>{
        const coin=group(parent,[x,.0+n*.13,-.08]);
        disk(coin,.32,.11,coinMat(i?America:Europe),[0,0,0],64);
        ring(coin,[0,.056,0],.24,.012,metal(brassHex,.3));
        return coin;
      }));
    }
    // Light beam: tree node -> map pin -> moving counter.
    const beamMat=lightGuide(0xffd890);
    const beams=[0,1].map(()=>{const b=mesh(parent,new T.CylinderGeometry(.022,.022,1,12),beamMat);b.castShadow=false;return b;});
    const v1=new T.Vector3(),v2=new T.Vector3();
    function span(m,a,b){v1.copy(a);v2.copy(b).sub(a);const l=v2.length();m.position.copy(a).addScaledVector(v2,.5);
      m.quaternion.setFromUnitVectors(UP,v2.normalize());m.scale.set(1,l,1);}
    const axis=[[-2.7,.20,1.68],[2.70,.20,1.68]];
    const control=railControl(parent,...axis,{screenAt:[0,.42,.05],size:[.86,.26]});
    return {
      part: moving,
      shotStyle:'orbit',
      shot:shot([0,.5,0],10.2,5.6,-.5,.5),
      grasp:({amount})=>grip(...axis,amount),
      update({amount}){
        const changed=amount>=.5;
        const u=smooth((amount-.28)/.44);
        const change=new T.Color(0xd8ae65);
        posts[1][1].visible=posts[1][2].visible=false;
        const piece=posts[0][2];
        piece.position.set(mix(2.41,3.25,u),mix(.26,.13,u)+.9*Math.sin(u*Math.PI),-.08);
        piece.rotation.z=u*Math.PI*2;
        piece.children[0].material.color.copy(change);
        record.position.x=mix(2,-2,amount);
        recordHead.material.color.copy(change);
        for(const ix of [1,2])moving.children[ix].material.color.copy(change);
        const a=new T.Vector3(...treenodes[0]).add(treeGroup.position);a.y+=.12;
        const b=new T.Vector3(record.position.x,2.2,record.position.z).multiplyScalar(.35).add(map.position);
        const c=piece.position.clone();c.y+=.06;
        span(beams[0],a,b);span(beams[1],b,c);
        control.set(amount,changed?'East 2 · West 2':'East 3 · West 1');
        return [tag([-2.9,1.49,.49],names[selectedPerson]+' selected'),tag([.18,.84,-.25],names[selectedPerson]+' · birthplace'),
          tag([2.82,1.42,-.21],changed?'East 2 · West 2':'East 3 · West 1','light')];
      }
    };
  }
  function privacy(parent){
    stand(parent,0,0,6.89,3.78,0x3c6055);
    const card=t.paperPad(parent,[-.45,-.095,-.16],4.91,3.16,{title:'Fictional record',text:''});
    // A frosted glass veil in a brass frame slides down a guide rod and
    // settles over the name, date and place.
    const cover=group(parent,[0,.08,0]);
    const art=fluidTexture(830,525);
    screen(art,(c,w,h)=>{
      for(let i=0;i<5200;i++){c.fillStyle=`rgba(255,255,255,${.08+.12*rnd()})`;c.fillRect(rnd()*w,rnd()*h,2,2);}
      c.strokeStyle='#ffffff66';c.lineWidth=2;
      for(const margin of [23,29]) c.strokeRect(margin,margin,w-2*margin,h-2*margin);
      c.fillStyle='#ffffffcc';c.textAlign='center';c.font='62px Georgia';
      c.fillText('Living person',w/2,h*.54);
    },['#c9d3d6','#aab8bd']);
    const frost=new T.MeshPhysicalMaterial({color:0xe9eff0,map:art.texture,roughness:.45,metalness:0,
      transparent:true,opacity:.9,clearcoat:.6,clearcoatRoughness:.35,side:T.DoubleSide});
    const W=4.3,D=1.42;
    const sheet=mesh(cover,new T.BoxGeometry(W,.05,D),frost);sheet.castShadow=true;
    const frame=metal(brassHex,.3);
    for(const s of [-1,1]){box(cover,[W+.1,.08,.06],frame,[0,0,s*(D/2+.03)]);box(cover,[.06,.08,D+.06],frame,[s*(W/2+.03),0,0]);}
    for(const s of [-1,1])rod(parent,[-3.10,.086,s*.78],[3.11,.086,s*.78],.027,metal(0xaabcb3));
    const axis=[[1.55,1.27,-.77],[-.45,.052,0]];
    rod(parent,[2.05,1.57,-.96],[-.45,-.04,0],.02,steel);
    const handle=group(cover,[0,.12,0]);
    mesh(handle,new T.CylinderGeometry(.09,.09,.16,32),knurled);
    const lcd=readout(cover,[1.3,.32,.74],1.2,.34);
    rod(cover,[1.3,.02,.7],[1.3,.2,.74],.016,steel);
    let shownFields;
    const network=group(parent,[2.28,.12,.78]);
    const child=[0,.16,.28],parents=[[-.50,.76,-.28],[.50,.76,-.28]];
    marker(network,child,0xd8ae65,.57);
    for(const p of parents){
      marker(network,p,0x7c9db2,.55);
      rod(network,child,p,.018,metal(0xc5b196,.51));
    }
    const nameplate=typePlate(network,[0,.18,.57],1.04,'Private fields',{height:.26});
    return {
      part: cover,
      shotStyle:'macro',
      shot:shot([-.1,.48,0],8.0,5.12,.18,.65),
      grasp:({amount})=>grip(...axis,point(...axis,smooth(amount))),
      update({amount}){
        nameplate.visible=amount>.86;
        const [year]=window.familySample.people[subjects[selectedPerson]];
        const fields = amount>.86?'Living person':names[selectedPerson]+' · '+year+' · Town A';
        if(fields!==shownFields){
          shownFields=fields;
          card.write({line:fields,fontSize:61});
        }
        move(cover,point(...axis,smooth(amount)));
        cover.rotation.z=-(1-amount)*.52;
        cover.rotation.y=(1-amount)*.62;
        frost.opacity=mix(.55,.93,smooth(amount));
        lcd.set(amount>.85?'Public and saved view':'Privacy cover',amount);
        return [tag([1.17,.51,-1.26],amount>.85?'Public and saved view':'Privacy cover','light')];
      }
    };
  }
  function bundle(parent) {
    stand(parent,0,0,7.94,3.74,0x507066);
    // Five checked pages stand in a brass sorter; each carries a checksum
    // seal. Assembled, they drop into one file box with their tabs showing.
    const sorter=metal(brassHex,.32);
    rod(parent,[-3.3,.0,-.95],[3.3,.0,-.95],.03,sorter);
    const paper=polymer(0xf1ead8,.9);
    const chunks=[],seals=[];
    for(let i=0;i<5;i++){
      const x=(i-2)*1.24;
      box(parent,[.5,.1,.16],darkBronze,[x,-.03,-.61]);
      const page=group(parent,[x,.06,-.37]);
      box(page,[.98,1.22,.018],paper,[0,.61,0]);
      for(let l=0;l<6;l++)box(page,[.62-(l%3)*.12,.016,.003],polymer(0x8a7f70,.8),[-.06,.3+l*.12,.011]);
      const tab=group(page,[-.2+i*.1,1.3,0]);
      box(tab,[.5,.17,.024],polymer(quartz,.7),[0,0,0]);
      typePlate(tab,[0,0,.014],.46,['Tree','Places','Ancestry','Charts','Viewer'][i],{height:.15,ground:'#e8dfca',foreground:'#282630',mono:true,upright:true});
      const seal=disk(page,.12,.035,new T.MeshStandardMaterial({color:0xc29355,metalness:.85,roughness:.3}),[.3,.2,.02],40);
      seal.rotation.x=Math.PI/2;
      seals.push(seal);
      chunks.push(page);
    }
    const box2=group(parent,[0,-.14,.55]);
    const leather=polymer(0x3a2a22,.62);
    t.chassis(box2,3.63,1.47,.21,.092,metal(graphite),[0,0,0],.024);
    box(box2,[3.4,.9,.08],leather,[0,.55,.66]);
    box(box2,[3.4,.9,.08],leather,[0,.55,-.66]);
    for(const s of [-1,1])box(box2,[.08,.9,1.4],leather,[s*1.7,.55,0]);
    for(const s of [-1,1])for(const z of [-1,1])box(box2,[.12,.94,.12],metal(brassHex,.3),[s*1.7,.55,z*.66]);
    box(box2,[3.5,.05,.12],metal(brassHex,.3),[0,1.02,.66]);
    const lamp=lightGuide(0xe8b679);
    const light=disk(box2,.11,.04,lamp,[1.30,.55,.71]);light.rotation.x=Math.PI/2;
    const axis=[[-2.64,.24,1.66],[2.61,.24,1.66]];
    const control=railControl(parent,...axis,{screenAt:[0,.42,.05],size:[.82,.26]});

    const offline = group(parent,[0,.95,.55]);
    offline.scale.setScalar(.33);
    const restored = tree(offline,'tree',true);
    restored.update({amount:1,variant:0});
    offline.visible=false;
    return {
      shotStyle:'orbit',
      shot:shot([0,.91,-.1],8.2,5.48,.19,.62),
      grasp:({amount})=>grip(...axis,amount),
      update({amount,variant}){
        offline.visible=variant===0&&amount>.81;
        offline.scale.setScalar(mix(.12,.33,smooth((amount-.81)/.19)));
        chunks.forEach((chunk,i)=>{
          const stuck=variant&&i===3;
          const f=stuck?Math.min(.59,amount):amount;
          const a=[(i-2)*1.24,.06,-.37],b=[(i-2)*.62,-.05,.55];
          const p=archPath(a,b,f,1.5);
          move(chunk,p);
          chunk.rotation.y=(1-f)*(i-2)*.12;
          chunk.rotation.z=stuck&&amount>.59?.18:0;
          seals[i].material.color.set(stuck&&amount>.55?0xe0533f:f>.95?0x8fe29a:0xc29355);
          seals[i].material.emissive.set(stuck&&amount>.55?0x6a140c:f>.95?0x1f5a26:0x000000);
        });
        lamp.color.set(amount>.81?(variant?0xe77b62:0xbbf0b1):0xe8b679);
        const status=amount>.8?(variant?'Assembly refused':'One offline page'):'Verify each chunk';
        control.set(amount,status);
        return [tag([.07,1.3,.65],status,'light')];
      }
    };
  }

  return { tree:p=>tree(p,'tree'), ancestry:p=>tree(p,'ancestry'),flat:p=>tree(p,'flat'),moves,views,privacy,bundle };
};
