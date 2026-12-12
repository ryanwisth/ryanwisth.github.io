window.researchScenes.phone = function phoneScenes(t) {
  'use strict';

  // Pass 2 (Dec 6): the Mac and iPhone sit on one plinth, joined by a light
  // trace inlaid in the stone. Every lesson is shown on the two real screens
  // (light Claude-style UI, lit OLED) and by physical parts that move: pulses
  // in the trace, a writer baton, a photo print, a glass check gate. Each
  // chapter has a rail-and-knob control with a lit readout on the plinth.
  const { T, group, stand, shot, grip, move, tag, point, archPath, plate, plane, box, bead, disk,
    rod, screen, metal, polymer, ink, makeTexture, display, glass, lightGuide, laptop, phone,
    product, clamp, smooth, mix } = t;
  const titles=['Build · Test fixture','Tests · Link timing','Notes · Results'];
  const sentences=['Reading the test log','Found the flaky case','Opening the fixture','Adjusted the timeout','Running the suite','All tests passed'];

  // ---------- screen art ----------
  const P={ bg:'#F4EFE6', side:'#EAE3D6', card:'#FFFDF9', text:'#2A2521', mute:'#8A8176', line:'#DCD3C4',
    accent:'#D9733A', soft:'#F8DCC6', green:'#2E9A5F', greenSoft:'#D5F0DF', red:'#D2473A', redSoft:'#F9D9D4',
    blue:'#3B78D6', blueSoft:'#DCE8FA' };
  const F='system-ui, -apple-system, sans-serif';
  function rr(c,x,y,w,h,r,fill,stroke,lw=2){
    c.beginPath();c.roundRect(x,y,w,h,r);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
  }
  function tx(c,s,x,y,size,color=P.text,weight=500,align='left',max){
    c.font=weight+' '+size+'px '+F;c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';
    if(max)c.fillText(s,x,y,max);else c.fillText(s,x,y);
    c.textAlign='left';
  }
  function spark(c,x,y,r,color=P.accent){
    c.save();c.translate(x,y);c.strokeStyle=color;c.lineCap='round';c.lineWidth=r*.26;
    for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,r*.18);c.lineTo(0,r*(i%2?.78:1));c.stroke();}
    c.restore();
  }
  function padlock(c,x,y,s,color,open=false){
    c.save();c.strokeStyle=color;c.fillStyle=color;c.lineWidth=s*.16;
    c.beginPath();
    if(open)c.arc(x+s*.32,y-s*.2,s*.32,Math.PI,Math.PI*1.95);else c.arc(x,y-s*.2,s*.32,Math.PI,0);
    c.stroke();rr(c,x-s*.5,y-s*.2,s,s*.78,s*.14,color);c.restore();
  }
  function grey(c,w,h,alpha){c.fillStyle='rgba(150,146,140,'+alpha+')';c.fillRect(0,0,w,h);}
  function bubble(c,x,y,w,s,size,fill,color=P.text,align='left'){
    c.font='560 '+size+'px '+F;
    const bw=Math.min(w,c.measureText(s).width+size*1.3),bh=size*1.9;
    const bx=align==='right'?x+w-bw:x;
    rr(c,bx,y,bw,bh,bh*.42,fill);
    tx(c,s,bx+size*.65,y+bh*.66,size,color,560,'left',bw-size*1.1);
    return bh;
  }

  // iPhone: 432 x 900 logical. Light UI, iOS status bar, optional nav title.
  function phoneUI(ph,{title='',draw,dim=0,lock=false}={}){
    screen(ph.display,(c,w,h)=>{
      const fg=lock?'#FFFFFF':P.text;
      tx(c,'9:41',40,44,21,fg,650);
      for(let i=0;i<4;i++)rr(c,w-112+i*9,38-6-i*3,6,8+i*3,1.5,fg);
      rr(c,w-70,26,34,17,5,null,fg,2);rr(c,w-67,29,24,11,3,fg);
      if(title){
        tx(c,'‹',26,122,46,P.accent,400);
        tx(c,title,w/2,114,27,P.text,720,'center',w-120);
        c.fillStyle=P.line;c.fillRect(0,140,w,2);
      }
      draw?.(c,w,h);
      rr(c,w/2-69,h-24,138,6,3,fg);
      if(dim)grey(c,w,h,dim);
    },lock?['#2B3550','#121626']:[P.bg,P.bg]);
  }
  // MacBook: 960 x 600 logical. A Claude-style desktop window with a
  // session sidebar; draw() paints the conversation pane.
  function macUI(m,{title='Claude',side=titles,sideTitle='Sessions on the Mac',selected=-1,lit=false,draw,dim=0,lockScreen=false}={}){
    screen(m.display,(c,w,h)=>{
      if(lockScreen){
        const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#33406A');g.addColorStop(1,'#1A1F38');
        c.fillStyle=g;c.fillRect(0,0,w,h);
        tx(c,'9:41',w/2,190,110,'#F4F1FF',300,'center');
        padlock(c,w/2,330,64,'#F4F1FF');
        tx(c,title,w/2,430,34,'#F4F1FF',650,'center');
        draw?.(c,{x:0,y:0,w,h});
        return;
      }
      c.fillStyle='#E6DFD2';c.fillRect(0,0,w,24);
      const X=12,Y=32,W=w-24,H=h-44,SW=280;
      rr(c,X,Y,W,H,14,P.card);
      c.save();c.beginPath();c.roundRect(X,Y,W,H,14);c.clip();
      c.fillStyle='#EFE8DC';c.fillRect(X,Y,W,40);
      ['#FF5F57','#FEBC2E','#28C840'].forEach((col,i)=>{c.beginPath();c.arc(X+24+i*24,Y+20,8,0,7);c.fillStyle=col;c.fill();});
      tx(c,title,X+W/2,Y+28,19,P.mute,650,'center',W-300);
      c.fillStyle=P.side;c.fillRect(X,Y+40,SW,H-40);
      spark(c,X+30,Y+78,14);
      tx(c,sideTitle,X+52,Y+86,20,P.mute,680,'left',SW-60);
      side.forEach((row,i)=>{
        const y=Y+108+i*66,on=i===selected;
        if(on)rr(c,X+12,y,SW-24,56,12,lit?P.accent:P.card,lit?null:P.line);
        c.beginPath();c.arc(X+34,y+28,7,0,7);c.fillStyle=on&&lit?'#FFFFFF':i===selected?P.accent:'#B9AE9F';c.fill();
        tx(c,row,X+50,y+37,23,on&&lit?'#FFFFFF':P.text,on?700:560,'left',SW-70);
      });
      c.restore();
      draw?.(c,{x:X+SW+28,y:Y+64,w:W-SW-56,h:H-90});
      if(dim)grey(c,w,h,dim);
    },['#C9B293','#9F8467']);
  }
  function composer(c,x,y,w,text,active=false){
    rr(c,x,y,w,56,28,P.card,active?P.accent:P.line,active?3:2);
    tx(c,text,x+24,y+37,22,active?P.text:P.mute,520,'left',w-90);
    c.beginPath();c.arc(x+w-30,y+28,19,0,7);c.fillStyle=active?P.accent:'#CFC6B8';c.fill();
    tx(c,'↑',x+w-30,y+37,24,'#FFFFFF',800,'center');
  }

  // ---------- physical parts ----------
  const alu=()=>metal(product(0xc2c3c7),.3);
  const anodized=()=>metal(product(0x3b3e46),.42);
  function rig(parent){
    stand(parent,-.05,.12,8.6,4.0,0x4b6560);
    const desk=laptop(parent,[-2.31,-.049,-.07],1.18);
    const pocket=phone(parent,[2.72,.51,.11],1.18,0x8cb1b0);
    pocket.device.rotation.x=.40;
    pocket.device.rotation.y=.06;
    dock(parent);
    glow(desk.surface,1.32);glow(pocket.surface,1.32);
    return {desk,pocket};
  }
  // Machined stand: back pad under the phone, a leg to a round foot, a front lip.
  function dock(parent){
    const a=alu();
    const g=group(parent,[2.72,.51,.11]);g.rotation.set(.40,.06,0);
    const grip=polymer(product(0x1d232c),.8);
    const brass=metal(product(0xd0a064),.28);
    plate(g,1.10,1.58,.052,.16,a,[0,-.214,-.13],.012);
    plate(g,1.05,1.53,.022,.14,grip,[0,-.15,-.13],.01);
    plate(parent,1.94,3.43,.018,.18,anodized(),[2.72,-.18,.12],.01);
    for(const s of [-1,1]) {
      const pivot=disk(g,.081,.061,brass,[s*.56,-.18,-.34],36);
      pivot.rotation.z=Math.PI/2;
      disk(pivot,.034,.065,grip,[0,0,0],32);
      plate(g,.24,.115,.18,.036,a,[s*.55,-.17,1.61],.012);
      plate(g,.208,.057,.15,.022,grip,[s*.55,-.14,1.545],.009);
    }
    rod(parent,[2.72,.38,-.12],[2.75,-.15,-.72],.055,a);
    disk(parent,.36,.035,a,[2.75,-.165,-.72],64);
    t.ring(parent,[2.75,-.144,-.72],.313,.009,brass);
  }

  // A light trace inlaid in the plinth: a dark groove, a dim fibre, a lit
  // section that can grow in either direction, and instanced pulses.
  const ROUTE=[[1.82,-.158,1.3],[1.45,-.178,1.25],[.7,-.178,.72],[.05,-.178,-.05],[-.3,-.178,-.45],[-.5,-.178,-.57]];
  function trace(parent,pts=ROUTE){
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    const S=220,R=12;
    t.mesh(parent,new T.TubeGeometry(curve,S,.042,R,false),polymer(product(0x18181c),.36));
    const fibre=new T.MeshStandardMaterial({color:0xd5a368,roughness:.22,metalness:.1});
    t.mesh(parent,new T.TubeGeometry(curve,S,.022,R,false),fibre).position.y=.012;
    const litMat=lightGuide(0xffa860);
    const lit=t.mesh(parent,new T.TubeGeometry(curve,S,.034,R,false),litMat);
    lit.position.y=.012;lit.geometry.setDrawRange(0,0);
    for(const end of [pts[0],pts.at(-1)]){
      disk(parent,.09,.03,anodized(),[end[0],end[1]+.005,end[2]],32);
      disk(parent,.05,.034,lightGuide(0xffd2a8),[end[0],end[1]+.01,end[2]],24);
    }
    // Copper couplers around the light path, following the tangent of the fibre.
    const collar = metal(product(0xc69655),.3);
    const axis = new T.Vector3(0,1,0);
    for(const u of [.06,.1,.90,.94]){
      const p=curve.getPointAt(u); p.y+=.012;
      const clip=disk(parent,.051,.027,collar,p.toArray(),24);
      clip.quaternion.setFromUnitVectors(axis,curve.getTangentAt(u));
    }
    // Soft light pools on the stone at each end: the arrival is lit.
    const poolArt=makeTexture(256,256,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
      g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
    const pools=[[2.4,1.25,2.6],[-.9,-.4,2.8]].map(([x,z,size])=>{
      const m=new T.MeshBasicMaterial({map:poolArt.texture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:0});
      return plane(parent,size,size,m,[x,-.172,z]);
    });
    const N=24,pulse=new T.InstancedMesh(new T.SphereGeometry(.05,20,12),lightGuide(0xffffff),N);
    pulse.frustumCulled=false;parent.add(pulse);
    const dummy=new T.Object3D(),c=new T.Color();
    for(let i=0;i<N;i++){dummy.scale.setScalar(0);dummy.updateMatrix();pulse.setMatrixAt(i,dummy.matrix);pulse.setColorAt(i,c.set(0xffffff));}
    const at=s=>{const p=curve.getPointAt(clamp(s));return [p.x,p.y+.012,p.z];};
    return {
      at,curve,
      set({from=0,to=0,color=0xffa860,heads=[],pulses=0,phase=0,pool=[0,0],poolColor=color}={}){
        litMat.color.setHex(color);
        pools.forEach((m,i)=>{m.material.opacity=.5*pool[i];m.material.color.setHex(poolColor);m.visible=pool[i]>0;});
        const a=Math.floor(clamp(Math.min(from,to))*S),b=Math.ceil(clamp(Math.max(from,to))*S);
        lit.geometry.setDrawRange(a*R*6,Math.max(0,b-a)*R*6);
        let k=0;
        for(const h of heads){
          if(k>=N)break;
          const p=curve.getPointAt(clamp(h.s));
          dummy.position.set(p.x,p.y+.03,p.z);dummy.scale.setScalar(h.size||2.4);dummy.updateMatrix();
          pulse.setMatrixAt(k,dummy.matrix);pulse.setColorAt(k,c.setHex(h.color||color));k++;
        }
        const span=Math.abs(to-from);
        for(let i=0;i<pulses&&k<N&&span>.02;i++){
          const f=((i/pulses+phase)%1+1)%1;
          const s=from+(to-from)*f;
          const p=curve.getPointAt(clamp(s)),q=curve.getTangentAt(clamp(s));
          dummy.position.set(p.x,p.y+.02,p.z);
          dummy.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),q);dummy.scale.set(.85,.85,2.0);dummy.updateMatrix();
          dummy.quaternion.identity();
          pulse.setMatrixAt(k,dummy.matrix);pulse.setColorAt(k,c.setHex(color));k++;
        }
        for(;k<N;k++){dummy.position.set(0,0,0);dummy.scale.setScalar(0);dummy.updateMatrix();pulse.setMatrixAt(k,dummy.matrix);}
        pulse.instanceMatrix.needsUpdate=true;if(pulse.instanceColor)pulse.instanceColor.needsUpdate=true;
      }
    };
  }

  // Knurled knob on a steel rail plus a lit LCD readout at the rail's end.
  let knurl;
  function knurlMap(){
    if(knurl)return knurl;
    knurl=makeTexture(256,64,(c,w,h)=>{c.fillStyle='#808080';c.fillRect(0,0,w,h);
      c.strokeStyle='#ffffff';c.lineWidth=3;
      for(let x=-h;x<w+h;x+=8){c.beginPath();c.moveTo(x,0);c.lineTo(x+h,h);c.stroke();c.beginPath();c.moveTo(x+h,0);c.lineTo(x,h);c.stroke();}
    }).texture;
    knurl.wrapS=knurl.wrapT=T.RepeatWrapping;knurl.repeat.set(3,1);
    return knurl;
  }
  function control(parent,a,b,{readout='left',accent=0xff9a52}={}){
    const steel=metal(product(0xcfd1d6),.2);
    const dark=anodized();
    rod(parent,a,b,.03,steel);
    for(const e of [a,b])box(parent,[.12,.13,.17],dark,[e[0],e[1]-.03,e[2]]);
    const ticks=new T.InstancedMesh(new T.BoxGeometry(.014,.008,.08),ink(0xbfb6a6),21);
    const d=new T.Object3D();
    for(let i=0;i<=20;i++){
      const p=point(a,b,i/20);d.position.set(p[0],-.178,p[2]-.15);d.scale.set(1,1,i%5?1:1.8);d.updateMatrix();ticks.setMatrixAt(i,d.matrix);
    }
    parent.add(ticks);
    const knob=group(parent,a);
    box(knob,[.2,.1,.17],dark,[0,0,0]);
    const knurled=new T.MeshStandardMaterial({color:0x2b2c31,metalness:.8,roughness:.38,bumpMap:knurlMap(),bumpScale:.03});
    t.mesh(knob,new T.CylinderGeometry(.095,.095,.14,48),knurled,0,.12,0);
    disk(knob,.098,.016,steel,[0,.197,0],48);
    disk(knob,.032,.02,ink(accent),[0,.206,0],24);
    // Readout: angled LCD in an anodized housing at one end of the rail.
    const end=readout==='left'?a:b,side=readout==='left'?-1:1;
    const unit=group(parent,[end[0]+side*.62,end[1]+.02,end[2]-.04]);
    unit.rotation.x=.75;
    plate(unit,.92,.36,.06,.05,dark,[0,-.06,0],.014);
    const lcd=makeTexture(768,288,null);
    const lm=display(lcd.texture,'lcd');lm.emissive=new T.Color(0xffffff);lm.emissiveMap=lcd.texture;lm.emissiveIntensity=.9;
    plane(unit,.82,.29,lm,[0,.025,0]);
    let sig;
    return {
      axis:[a,b],
      grasp:amount=>grip(a,b,amount),
      set(u,top,main,color='#FFB15E'){
        move(knob,point(a,b,u));
        knob.rotation.y=-u*Math.PI*2.4;
        const steps=Math.round(u*24);
        const s=[steps,top,main,color].join('|');
        if(s===sig)return;sig=s;
        const c=lcd.context,w=768,h=288;
        c.fillStyle='#0D1210';c.fillRect(0,0,w,h);
        c.font='600 40px '+F;c.fillStyle='#7F8F86';c.fillText(top,30,62,w-60);
        c.font='700 64px '+F;c.fillStyle=color;c.fillText(main,30,150,w-60);
        for(let i=0;i<24;i++){c.fillStyle=i<steps?color:'#26302B';c.fillRect(30+i*29.5,200,24,50);}
        lcd.texture.needsUpdate=true;
      }
    };
  }
  const LIT=.6; // pass 3: .72 washed the light UI out under AgX + bloom
  const glow=(m,v)=>{m.material.emissiveIntensity=v*LIT/1.32;};

  // ---------- 1-2. Live sessions / Live stream ----------
  function twinChat(parent, stream=false) {
    const {desk,pocket}=rig(parent);
    const net=trace(parent);
    const ctl=control(parent,[-.3,-.1,1.86],[1.75,-.1,1.86],{readout:'left'});
    let key;
    let selectedSession=0;
    const ROW=[.2,.335];
    function view(live) {
      return {
        switches: live ? [{mesh:pocket.surface,cycle:1}] :
          [0,1].map(mode=>({mesh:pocket.surface,mode,
            accepts:({uv})=>uv && Math.abs(1-uv.y-(ROW[mode]+.05)) < .06})),
        ports: { session: [-2.29,1.36,-.68] },
        part() {
          if (live) return desk.surface;
          return { object: desk.surface,
            anchor: [2.77*((12+140)/960-.5), 1.70*(.5-(32+108+selectedSession*66+28)/600), 0] };
        },
        continueWith: id => id === 'stream' ? view(true) : null,
        ...(live ? { shot:shot([-.1,.55,.05],8.6,4.6,.05,.22), shotStyle:'eye' }
          : { shot:{...shot([.05,.65,.05],9.54,5.08,-.16,.54),minPitch:.38,phoneWidth:9.35} }),
        grasp:({amount})=>ctl.grasp(amount),
        update({amount,variant}){
          if (!live) selectedSession = variant;
          const title=titles[selectedSession];
          if(live){
            const n=Math.min(6,Math.floor(amount*6)),frac=amount*6-Math.floor(amount*6);
            const typed=n<6?Math.floor(frac*10)/10:0;
            if(variant){
              net.set({from:1,to:.5,color:0x6b5a4c,heads:[{s:.5,color:0xff3b30,size:2}],pulses:0,pool:[.7,0],poolColor:0xff3b30});
            } else {
              net.set({from:1,to:0,color:0xffa860,pulses:Math.max(2,n*2),phase:amount*3,heads:n>0&&n<6?[{s:1-frac}]:[],pool:[n/6,.6]});
            }
            glow(pocket.surface,variant?.45:1.32);glow(desk.surface,1.32);
            ctl.set(amount,variant?'Disconnected':'Live text',variant?'Mac keeps working':n+' of 6',variant?'#FF8A7A':'#FFB15E');
            const sig=['L',variant,selectedSession,n,typed].join(':');
            if(key!==sig){
              key=sig;
              const lines=k=>{
                const out=sentences.slice(0,k);
                if(k<6&&typed>0)out.push(sentences[k].slice(0,Math.ceil(sentences[k].length*typed))+'▍');
                return out;
              };
              macUI(desk,{title,selected:selectedSession,draw(c,r){
                tx(c,title,r.x,r.y+6,30,P.text,720,'left',r.w);
                tx(c,'Working on this Mac',r.x,r.y+44,22,P.accent,620);
                lines(n).forEach((s,i)=>{
                  c.beginPath();c.arc(r.x+10,r.y+92+i*58,6,0,7);c.fillStyle=i<n?P.green:P.accent;c.fill();
                  tx(c,s,r.x+30,r.y+101+i*58,28,P.text,540,'left',r.w-30);
                });
              }});
              phoneUI(pocket,{title,draw(c,w){
                const shown=variant?[]:lines(n);
                rr(c,20,162,w-40,48,24,variant?P.redSoft:P.greenSoft);
                tx(c,variant?'Disconnected':'Live stream',w/2,194,22,variant?P.red:P.green,700,'center');
                for(let i=0;i<6;i++)rr(c,24+i*65,228,56,10,5,i<(variant?0:n)?P.accent:P.line);
                shown.forEach((s,i)=>bubble(c,24,268+i*84,w-48,s,24,P.card));
                if(variant){padlock(c,w/2,560,70,'#B3ABA0');}
              },dim:variant?.22:0});
            }
            return [tag(net.at(variant?.5:clamp(1-frac)),'Live text','light'),
              tag([-2.26,2.39,-1.35],'Mac'),tag([2.71,1.28,-1.38],'iPhone')];
          }
          const u=smooth(clamp((amount-.06)/.82)),done=amount>.88;
          net.set({from:0,to:u,color:0xffa860,heads:u>0&&u<1?[{s:u}]:[],pulses:Math.round(u*10),phase:-amount*2,pool:[0,smooth((amount-.8)/.1)]});
          glow(pocket.surface,1.32);
          // Pass 3: the Mac display idles dim until the reply lands, then
          // wakes on the delivered reply; the phone list lights the sent row.
          const wake=smooth((amount-.72)/.16);
          glow(desk.surface,mix(.81,1.32,wake));
          ctl.set(amount,'Send the reply',variant?'Tests session ID':'Build session ID');
          const sig=['S',variant,amount>.06,done,Math.round(wake*4)].join(':');
          if(key!==sig){
            key=sig;
            macUI(desk,{title:titles[variant],selected:variant,lit:done,dim:.22*(1-wake),draw(c,r){
              tx(c,titles[variant],r.x,r.y+6,30,P.text,720,'left',r.w);
              tx(c,done?'Reply appended to the selected ID':'Working on this Mac',r.x,r.y+44,22,done?P.accent:P.mute,620,'left',r.w);
              ['Reading the test log','Found the flaky case'].forEach((s,i)=>tx(c,s,r.x,r.y+110+i*52,26,P.mute,520));
              if(done){rr(c,r.x-6,r.y+200,r.w+12,r.h-196,22,P.accent);
                tx(c,'Reply delivered',r.x+24,r.y+262,40,'#FFFFFF',720,'left',r.w-48);
                tx(c,'Send the reply',r.x+24,r.y+312,26,'#FFE9DA',560,'left',r.w-48);}
            }});
            phoneUI(pocket,{title:'My sessions',draw(c,w,h){
              titles.slice(0,2).forEach((s,i)=>{
                const y=h*ROW[i],on=i===variant;
                rr(c,20,y,w-40,90,18,on?P.accent:P.card,on?null:P.line);
                tx(c,s.split(' · ')[0],44,y+40,28,on?'#FFFFFF':P.text,720);
                tx(c,s.split(' · ')[1],44,y+72,21,on?'#FFF1E6':P.mute,520);
              });
              tx(c,'Private desktop sessions',w/2,h*.5,20,P.mute,560,'center');
              if(amount>.06)bubble(c,24,h*.62,w-48,done?'Reply delivered':'Send the reply',24,done?P.green:P.accent,'#FFFFFF','right');
              composer(c,20,h-130,w-40,amount>.06?'':'Send the reply',amount<=.06);
            }});
          }
          return [tag(u>0&&u<1?net.at(u):[.4,.35,.6],variant?'Tests session ID':'Build session ID','light'),
            tag([-2.26,2.39,-1.35],'Mac'),tag([2.71,1.28,-1.38],'iPhone')];
        }
      };
    }
    return view(stream);
  }

  // ---------- 3. One writer ----------
  function handoff(parent) {
    const {desk,pocket}=rig(parent);
    const net=trace(parent);net.set({});
    const ctl=control(parent,[-2.9,-.1,1.86],[1.5,-.1,1.86],{readout:'left'});
    // Two cradles and the writer baton that travels between them.
    const A=[-.25,-.06,1.05],B=[1.75,-.06,.95];
    const lamps=[],lampOn=ink(0x5fe39a),lampOff=ink(0x5a5149),lampStop=ink(0xff4a3a);
    for(const p of [A,B]){
      plate(parent,.62,.3,.05,.06,anodized(),[p[0],-.19,p[2]],.012);
      for(const s of [-1,1])box(parent,[.06,.1,.22],alu(),[p[0]+s*.22,-.12,p[2]]);
      lamps.push(disk(parent,.035,.02,lampOff,[p[0],-.14,p[2]+.13],20));
    }
    const baton=group(parent,A);
    const body=t.mesh(baton,new T.CylinderGeometry(.07,.07,.62,40),alu());body.rotation.z=Math.PI/2;
    for(const s of [-1,1]){const cap=t.mesh(baton,new T.CylinderGeometry(.075,.075,.06,40),anodized());cap.rotation.z=Math.PI/2;cap.position.x=s*.31;}
    const bandMat=lightGuide(0xffa860);
    const band=t.mesh(baton,new T.CylinderGeometry(.074,.074,.12,40),bandMat);band.rotation.z=Math.PI/2;
    // A stop pin rises when the record has just changed.
    const pin=group(parent,[.75,-.2,1.0]);
    disk(pin,.08,.03,anodized(),[0,0,0],32);
    const pinRod=t.mesh(pin,new T.CylinderGeometry(.03,.03,.5,24),lightGuide(0xff4a3a));pinRod.position.y=.25;
    let state='';
    return {
      switches: [{mesh:pocket.surface,cycle:1}],
      part: baton,
      shotStyle:'overhead',
      shot:shot([.2,.3,.35],8.2,5.4,.12,.9),
      grasp:({amount})=>ctl.grasp(amount),
      update({amount,variant}){
        const threshold=variant===1?.43:1;
        const temp=Math.min(threshold,amount);
        const at=archPath(A,B,smooth(temp),.55);
        move(baton,at);baton.rotation.y=-.1;
        const blocked=variant===1&&amount>=.43;
        bandMat.color.setHex(blocked?0xff4a3a:temp>=1?0x5fe39a:0xffa860);
        pin.visible=variant===1;pinRod.scale.y=variant===1?smooth((amount-.2)/.23)+.02:1;pinRod.position.y=.25*pinRod.scale.y;
        const phoneWrites=amount>.75&&variant!==1;
        lamps[0].material=!phoneWrites&&temp<.05?lampOn:lampOff;
        lamps[1].material=phoneWrites?lampOn:blocked?lampStop:lampOff;
        glow(desk.surface,variant===2?1.1:phoneWrites?.7:1.32);
        glow(pocket.surface,phoneWrites?1.32:.75);
        ctl.set(amount,['Released','Just changed','Mac locked'][variant],variant===1?'Record changed':'One writer',blocked?'#FF8A7A':'#FFB15E');
        const key=[variant,phoneWrites,amount>.75].join(':');
        if(key!==state){
          state=key;
          const deskRows=phoneWrites?['Read-only · Release complete']:['Edit request ▏'];
          const draw=(c,r)=>{
            const writer=!phoneWrites;
            rr(c,r.x,r.y-10,r.w,70,16,writer?P.soft:'#ECE7DF');
            padlock(c,r.x+40,r.y+40,34,writer?P.accent:'#A39A8E',writer);
            tx(c,'Session 54B',r.x+80,r.y+36,30,P.text,720);
            deskRows.forEach((s,i)=>tx(c,s,r.x,r.y+130+i*50,30,writer?P.text:P.mute,writer?620:520,'left',r.w));
            if(writer)composer(c,r.x,r.y+r.h-70,r.w,'Edit request ▏',true);
          };
          if(variant===2)macUI(desk,{title:'Mac locked',lockScreen:true,draw(c,r){tx(c,'Session 54B',r.w/2,490,26,'#C8C6E6',560,'center');}});
          else macUI(desk,{title:'Desktop writer',selected:0,lit:!phoneWrites,draw,dim:phoneWrites?.3:0});
          phoneUI(pocket,{title:'Session 54B',draw(c,w,h){
            rr(c,20,170,w-40,150,22,phoneWrites?P.soft:'#ECE7DF');
            padlock(c,w/2,240,52,phoneWrites?P.accent:'#A39A8E',phoneWrites);
            tx(c,phoneWrites?'Can write':variant===1?'Waiting for stable record':'Requesting control',w/2,302,22,phoneWrites?P.accent:P.mute,680,'center',w-60);
            tx(c,phoneWrites?'Edit request ▏':'Read-only',w/2,420,28,phoneWrites?P.text:P.mute,640,'center');
            composer(c,20,h-130,w-40,phoneWrites?'Edit request ▏':'Read-only',phoneWrites);
          },dim:phoneWrites?0:.18});
        }
        return [tag([at[0],at[1]+.45,at[2]],variant===1?'Record changed':'One writer','light')];
      }
    };
  }

  // ---------- 4. New work ----------
  function start(parent) {
    const {desk,pocket}=rig(parent);
    const net=trace(parent);
    const ctl=control(parent,[-.3,-.1,1.86],[1.75,-.1,1.86],{readout:'left'});
    const colors=[0xffa860,0x6fb0ff,0xf0d070],css=['#D9733A','#3B78D6','#C8A13A'];
    const settings=[['Folder','test fixture'],['Model','selected'],['Effort','standard']];
    let drawn;
    return {
      part: desk.surface,
      shotStyle:'orbit',
      shot:shot([.1,.45,.1],8.4,5.0,-.55,.5),
      grasp:({amount})=>ctl.grasp(amount),
      update({amount}){
        const us=[0,1,2].map(j=>clamp(amount*1.38-.19*j));
        const heads=us.filter(u=>u>0&&u<1).map(u=>({s:u,color:colors[us.indexOf(u)]}));
        const reach=Math.max(...us);
        net.set({from:0,to:reach,color:0xffc08a,heads,pulses:0,pool:[.5,us.filter(u=>u>=1).length/3]});
        glow(desk.surface,mix(.4,1.32,us.filter(u=>u>=1).length/3));
        const arrived=us.filter(u=>u>=1).length,done=amount>.9;
        ctl.set(amount,'Send the settings',done?'Folder, model and effort applied':'Transfer the settings',done?'#7FE3A8':'#FFB15E');
        const sig=[arrived,done,us.map(u=>u>0)].join(':');
        if(sig!==drawn){
          drawn=sig;
          phoneUI(pocket,{title:'Start new work',draw(c,w,h){
            settings.forEach(([k,v],i)=>{
              const y=172+i*112,sent=us[i]>0;
              rr(c,20,y,w-40,96,18,P.card,sent?css[i]:P.line,sent?4:2);
              rr(c,38,y+24,48,48,12,css[i]);
              tx(c,k,104,y+44,22,P.mute,620);tx(c,v,104,y+76,27,P.text,700);
              if(us[i]>=1)tx(c,'✓',w-56,y+60,32,P.green,800,'center');
            });
            rr(c,20,h-150,w-40,70,35,amount>.02?P.accent:'#CFC6B8');
            tx(c,'Send the settings',w/2,h-105,25,'#FFFFFF',720,'center');
          }});
          macUI(desk,{title:'Desktop sessions',side:done?['Test fixture',...titles]:titles,selected:done?0:-1,lit:done,draw(c,r){
            tx(c,done?'Test fixture':'New session',r.x,r.y+6,30,P.text,720);
            tx(c,'Runs on the Mac',r.x,r.y+44,22,P.mute,600);
            const rows=['Test fixture','Selected model','Standard effort'];
            rows.forEach((s,i)=>{
              const y=r.y+82+i*80,ok=us[i]>=1;
              rr(c,r.x,y,r.w,64,14,ok?'#FFFFFF':'#F1ECE3',ok?css[i]:P.line,ok?4:2);
              rr(c,r.x+16,y+16,32,32,8,ok?css[i]:'#D6CDBF');
              tx(c,ok?s:'…',r.x+66,y+42,27,ok?P.text:P.mute,ok?680:500);
            });
          }});
        }
        return [tag(heads.length?net.at(heads[0].s):[-.8,.95,.5],done?'Folder, model and effort applied':'Transfer the settings','light')];
      }
    };
  }

  // ---------- 5. Steer the task ----------
  function steer(parent) {
    const {desk,pocket}=rig(parent);
    const net=trace(parent);
    const ctl=control(parent,[-3.5,-.1,1.62],[-.9,-.1,1.62],{readout:'right'});
    let previous;
    return {
      part: desk.surface,
      shot:{...shot([-1.95,.85,-.25],6.2,4.0,.3,.46),minPitch:.3,phoneWidth:4.4},
      grasp:({amount})=>ctl.grasp(amount),
      update({amount,variant}){
        const split=variant===1?.25:.65;
        const applied=amount>=split;
        const message=['Use the smaller fixture','Stop the run','Use the existing file'][variant];
        // The steer leaves the phone at once and waits at the Mac end.
        const u=clamp(amount/Math.min(split,.3));
        net.set({from:0,to:u,color:variant===1?0xff5a48:0xffa860,heads:applied?[]:[{s:u,color:variant===1?0xff5a48:0xffa860}],pulses:applied?0:Math.round(u*6),phase:amount,pool:[0,applied?1:.3*u]});
        glow(desk.surface,variant===1&&applied?.55:1.32);
        const label=variant===1?'Stop now':variant===2?'Answer the question':'Next pause';
        ctl.set(amount,'Advance the task',label,variant===1&&applied?'#FF8A7A':'#FFB15E');
        const sig=[applied,variant,Math.round(amount*40)].join(':');
        if(sig!==previous){
          previous=sig;
          phoneUI(pocket,{title:'Session 54B',draw(c,w,h){
            if(variant===2){
              bubble(c,24,180,w-48,'Which fixture should I use?',23,P.card);
              ['Use the existing file','Use the smaller fixture'].forEach((s,i)=>rr(c,24,260+i*80,w-48,64,16,i===0?(applied?P.green:P.accent):P.card,i?P.line:null));
              tx(c,'Use the existing file',w/2,300,23,'#FFFFFF',680,'center');
              tx(c,'Use the smaller fixture',w/2,380,23,P.text,560,'center');
            } else bubble(c,24,190,w-48,message,26,variant===1?P.red:P.accent,'#FFFFFF','right');
            tx(c,applied?'Mac acknowledged':variant===0?'Queued until pause':'Sending',w-30,variant===2?470:270,21,applied?P.green:P.mute,640,'right');
          }});
          macUI(desk,{title:'Test fixture',selected:0,draw(c,r){
            const stopped=variant===1&&applied;
            tx(c,'Test fixture',r.x,r.y+6,30,P.text,720);
            const rows=stopped?['Run interrupted','No further output']:variant===2&&!applied?['Which fixture should I use?']:
              ['Read fixture',amount>.37?'Check fixture':'Working…',applied?message:'Await next pause'];
            rows.forEach((s,i)=>tx(c,s,r.x,r.y+52+i*36,24,stopped?P.red:i===2&&applied?P.accent:P.mute,600,'left',r.w));
            // Pass 3: a tall run track with pause markers and a playhead; the
            // done part of the run fills solid, so the task's progress reads from the room.
            const TH=210,y=r.y+176,x0=r.x+10,x1=r.x+r.w-10,X=f=>mix(x0,x1,f);
            rr(c,x0,y,x1-x0,TH,18,'#E9E2D6');
            rr(c,x0,y,Math.max(36,X(stopped?.25:amount)-x0),TH,18,stopped?P.red:P.green);
            for(const f of [.25,.65]){c.fillStyle='rgba(42,37,33,.55)';c.fillRect(X(f)-2,y+8,4,TH-16);
              c.save();c.translate(X(f),y+TH/2);c.rotate(Math.PI/4);c.fillStyle='#FFFFFF';c.fillRect(-14,-14,28,28);
              c.strokeStyle=P.text;c.lineWidth=3;c.strokeRect(-14,-14,28,28);c.restore();}
            if(stopped){c.fillStyle=P.red;c.fillRect(X(.25)-5,y-34,10,TH+68);tx(c,'Stop now',X(.25)+14,y-14,22,P.red,760);
              c.fillStyle='rgba(240,236,230,.75)';c.fillRect(X(.25)+6,y,x1-X(.25),TH);}
            const chipY=applied&&variant!==1?y+TH+18:y-70;
            if(!(variant===1&&applied)){
              const cx=applied?X(split):X(Math.min(split,Math.max(.1,amount)));
              c.font='650 22px '+F;const cw=c.measureText(message).width+36;
              rr(c,Math.min(cx-cw/2,x1-cw),chipY,cw,40,20,variant===1?P.red:P.accent);
              tx(c,message,Math.min(cx,x1-cw/2),chipY+27,22,'#FFFFFF',650,'center');
              if(applied){c.strokeStyle=P.accent;c.lineWidth=6;c.beginPath();c.moveTo(X(split),y+TH/2);
                c.lineTo(X(split),y+TH+18);c.stroke();}
            }
            c.fillStyle=P.text;c.fillRect(X(amount)-3,y-18,6,TH+36);
          }});
        }
        return [tag([-1.3,1.8,-.6],label,'light')];
      }
    };
  }

  // ---------- 6. Details and files ----------
  function attachments(parent) {
    const {desk,pocket}=rig(parent);
    const net=trace(parent);
    const ctl=control(parent,[-.3,-.1,1.86],[1.75,-.1,1.86],{readout:'left'});
    const photoArt=makeTexture(512,384,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8EC5F0');g.addColorStop(.6,'#F6D7B0');c.fillStyle=g;c.fillRect(0,0,w,h);
      c.fillStyle='#FFE7A0';c.beginPath();c.arc(w*.72,h*.32,38,0,7);c.fill();
      c.fillStyle='#5D7F6A';c.beginPath();c.moveTo(0,h);c.lineTo(w*.28,h*.45);c.lineTo(w*.5,h*.75);c.lineTo(w*.68,h*.5);c.lineTo(w,h);c.fill();
      c.fillStyle='#3E5E4C';c.fillRect(0,h*.86,w,h*.14);
    });
    const clipArt=makeTexture(512,384,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#3B2F55');g.addColorStop(1,'#14121E');c.fillStyle=g;c.fillRect(0,0,w,h);
      c.fillStyle='#F2A65E';c.beginPath();c.arc(w*.3,h*.42,70,0,7);c.fill();
      c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.moveTo(w*.44,h*.3);c.lineTo(w*.66,h*.5);c.lineTo(w*.44,h*.7);c.fill();
      c.fillStyle='#FFFFFF';c.fillRect(20,h-30,w-40,6);c.fillStyle='#F2A65E';c.fillRect(20,h-30,w*.35,6);
    });
    // A photo print with real thickness: paper slab, white border, image face.
    const print=group(parent);
    plate(print,.9,.7,.022,.02,polymer(product(0xf4f1ea),.8),[0,0,0],.004);
    const face=plane(print,.8,.6,new T.MeshStandardMaterial({map:photoArt.texture,roughness:.35,emissive:0xffffff,emissiveMap:photoArt.texture,emissiveIntensity:.35}),[0,.05,0]);
    const P0=[2.72,.75,.05],P1=[-2.31,1.0,-.9];
    let turn=-1;
    return {
      switches: [{mesh:pocket.surface,cycle:1}],
      part: () => print.visible ? print : desk.surface,
      shotStyle:'eye',
      shot:shot([.1,.65,0],8.7,4.8,.18,.25),
      grasp:({amount})=>ctl.grasp(amount),
      update({amount,variant}){
        print.visible=variant>0&&amount>.04&&amount<.9;
        face.material.map=face.material.emissiveMap=variant===2?clipArt.texture:photoArt.texture;
        if(variant){
          const f=smooth(clamp((amount-.04)/.84)),dir=variant===1?f:1-f;
          const p=archPath(variant===1?P0:P1,variant===1?P1:P0,f,1.1);
          move(print,p);
          print.rotation.set(mix(-.9,.6,dir)*(variant===1?1:-1)*.5+.3,.4*Math.sin(f*Math.PI),.25*Math.sin(f*2*Math.PI));
          print.scale.setScalar(mix(1,.8,Math.sin(f*Math.PI)*.3+f*.3));
          const u=variant===1?f:1-f;
          net.set({from:variant===1?0:1,to:u,color:variant===1?0xffa860:0x8fb8ff,heads:f>0&&f<1?[{s:u,color:variant===1?0xffa860:0x8fb8ff}]:[],pulses:Math.round(f*8),phase:amount,pool:variant===1?[0,smooth((amount-.8)/.1)]:[smooth((amount-.8)/.1),0]});
        } else net.set({});
        const open=smooth(clamp(amount/.85));
        ctl.set(amount,'Open or transfer',['Exact change','Photo to the Mac','Clip to the phone'][variant]);
        const sig=[variant,variant?amount>.86:Math.round(open*24)].join(':');
        if(turn!==sig){
          turn=sig;
          const landed=amount>.86;
          if(!variant){
            const diff=(c,x,y,w,size,gap)=>{
              rr(c,x,y,w,size*2.2,12,P.card,P.line);
              tx(c,'Edit · test fixture',x+18,y+size*1.45,size,P.text,700,'left',w-30);
              const yy=y+size*2.2+8;
              rr(c,x,yy,w,size*1.9,10,P.redSoft);tx(c,'− limit 8',x+18,yy+size*1.3,size,P.red,700);
              rr(c,x,yy+size*1.9*(.35+open*.85)+gap*open,w,size*1.9,10,P.greenSoft);
              tx(c,'+ limit 16',x+18,yy+size*1.9*(.35+open*.85)+gap*open+size*1.3,size,P.green,700);
            };
            macUI(desk,{title:'Activity',selected:0,draw(c,r){
              tx(c,'Activity',r.x,r.y+6,30,P.text,720);
              tx(c,'Before: limit 8',r.x,r.y+48,22,P.mute,600);tx(c,'After: limit 16',r.x+220,r.y+48,22,P.mute,600);
              diff(c,r.x,r.y+80,r.w,30,40);
            }});
            phoneUI(pocket,{title:'Same conversation',draw(c,w){
              tx(c,'Open step',24,190,22,P.mute,620);tx(c,'See what changed',w-24,190,22,P.accent,700,'right');
              diff(c,20,220,w-40,28,60);
            }});
          } else {
            const thumb=variant===1?photoArt:clipArt;
            macUI(desk,{title:'Activity',selected:0,draw(c,r){
              tx(c,variant===1&&landed?'Attachment received':'Activity',r.x,r.y+6,30,P.text,720);
              tx(c,'Keep in same chat',r.x,r.y+44,22,P.mute,600);
              if(variant===1&&landed){rr(c,r.x+r.w-330,r.y+80,320,250,18,P.accent);c.drawImage(thumb.image,r.x+r.w-320,r.y+90,300,225);}
              if(variant===2&&!landed){c.drawImage(thumb.image,r.x,r.y+80,300,225);tx(c,'Video clip',r.x,r.y+340,24,P.text,650);}
            }});
            phoneUI(pocket,{title:'Same conversation',draw(c,w){
              tx(c,variant===1?'Photo':'Video clip',24,190,24,P.text,700);
              if(variant===1&&!landed){c.drawImage(thumb.image,24,220,w-48,(w-48)*.75);}
              if(variant===2&&landed){rr(c,20,220,w-40,(w-48)*.75+16,20,P.blue);c.drawImage(thumb.image,28,228,w-56,(w-56)*.75);}
              if(variant===1&&landed)tx(c,'Attachment received',w/2,320,24,P.green,700,'center');
            }});
          }
        }
        return [tag(print.visible?[print.position.x,print.position.y+.5,print.position.z]:[.4,.6,.6],['Exact change','Photo to the Mac','Clip to the phone'][variant],'light')];
      }
    };
  }

  // ---------- 7. Private access ----------
  function access(parent) {
    const {desk,pocket}=rig(parent);
    const net=trace(parent);
    const ctl=control(parent,[-.3,-.1,1.86],[1.75,-.1,1.86],{readout:'left'});
    const G=.72,g0=net.at(G),tan=net.curve.getTangentAt(G);
    // A glass check gate standing across the trace, just before the Mac.
    const gate=group(parent,[g0[0],-.18,g0[2]]);
    gate.rotation.y=Math.atan2(tan.x,tan.z);
    const frame=alu();
    for(const s of [-1,1])box(gate,[.1,1.5,.1],frame,[s*.75,.75,0]);
    box(gate,[1.6,.1,.12],frame,[0,1.52,0]);
    box(gate,[1.75,.07,.3],anodized(),[0,.035,0]);
    const pane=t.mesh(gate,new T.PlaneGeometry(1.4,1.4),glass(0xcfe8ff,.38),0,.78,0);
    const flashMat=new T.MeshBasicMaterial({color:0xff3b30,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:T.AdditiveBlending});
    const flash=t.mesh(gate,new T.PlaneGeometry(1.4,1.4),flashMat,0,.78,.005);
    const strip=t.mesh(gate,new T.BoxGeometry(1.4,.04,.04),lightGuide(0xffffff),0,1.58,0);
    pane.castShadow=false;
    const beads=Array.from({length:5},()=>bead(parent,.085,lightGuide(0xff6a4a),[0,0,0]));
    let k=-1;
    return {
      switches: [{mesh:pocket.surface,cycle:1}],
      part: beads[0],
      shot:{...shot([.2,.7,.3],8.4,4.8,-.5,.4),minPitch:.25,phoneWidth:9.3},
      grasp:({amount})=>ctl.grasp(amount),
      update({amount,variant}){
        const hit=.6;
        let hitFlash=0;
        if(!variant){
          const u=clamp(amount/.8);
          beads.forEach((b,i)=>b.visible=false);
          net.set({from:0,to:u,color:0x6be39a,heads:u<1?[{s:u,color:0x6be39a}]:[],pulses:Math.round(u*8),phase:amount,pool:[0,smooth((amount-.7)/.1)]});
          flashMat.color.setHex(0x34d17a);
          hitFlash=amount>.45&&amount<.75?1-Math.abs(amount-.6)/.15:amount>=.75?.5:0;
          strip.material.color.setHex(amount>.5?0x6be39a:0xffffff);
          // Pass 3: an allowed request opens the gate: the glass retracts into the left post.
          const open=smooth((amount-.6)/.22);
          for(const m of [pane,flash]){m.scale.x=1-.93*open;m.position.x=-.7*.93*open;}
        } else {
          net.set({from:0,to:clamp(amount/hit)*G,color:0xff8a60,pulses:Math.round(clamp(amount/hit)*6),phase:amount,pool:[amount>=hit?.8:0,0],poolColor:0xff3b30});
          beads.forEach((b,i)=>{
            b.visible=true;
            const lag=i*.05,a=clamp((amount-lag)/hit);
            if(amount-lag<hit){
              const p=net.at(a*G-.02);move(b,[p[0],p[1]+.05+.04*i,p[2]+(i-2)*.05]);
            } else {
              const back=clamp((amount-lag-hit)/(1-hit));
              const p=net.at(G-.04-back*.25);
              move(b,[p[0]+(i-2)*.25*back,p[1]+.05+.55*Math.sin(back*Math.PI)*(.6+.1*i),p[2]+(i-2)*.22*back+.3*back]);
            }
          });
          flashMat.color.setHex(0xff3b30);
          hitFlash=amount>=hit-.03?Math.max(.85,1-(amount-hit)*1.4):0;
          for(const m of [pane,flash]){m.scale.x=1;m.position.x=0;}
          strip.material.color.setHex(amount>hit-.03?0xff4a3a:0xffffff);
        }
        flashMat.opacity=.8*hitFlash;
        const reached=amount>.59;
        ctl.set(amount,variant?'Refused requests':'Own phone',reached?(variant?'Request refused':'Request allowed'):'Private network route',variant&&reached?'#FF8A7A':reached?'#7FE3A8':'#FFB15E');
        const sig=[variant,reached,!variant&&amount>=.8].join(':');
        if(k!==sig){
          k=sig;
          const open=!variant&&amount>=.8;
          macUI(desk,{title:'Private Mac',selected:open?0:-1,lit:open,draw(c,r){
            tx(c,'Private Mac',r.x,r.y+6,30,P.text,720);
            tx(c,'Existing sessions',r.x,r.y+44,22,P.mute,600);
            if(variant&&reached){rr(c,r.x-6,r.y+90,r.w+12,r.h-86,22,P.red);
              tx(c,'Request checks',r.x+24,r.y+160,40,'#FFFFFF',720,'left',r.w-48);tx(c,'Mac reached · request refused',r.x+24,r.y+214,26,'#FFE3DF',560,'left',r.w-48);
              padlock(c,r.x+r.w-90,r.y+r.h-120,90,'#FFFFFF');}
            if(open){rr(c,r.x-6,r.y+90,r.w+12,r.h-86,22,P.green);
              tx(c,'Own device',r.x+24,r.y+160,40,'#FFFFFF',720,'left',r.w-48);tx(c,'Mac reached · request allowed',r.x+24,r.y+214,26,'#E2F7EA',560,'left',r.w-48);
              padlock(c,r.x+r.w-90,r.y+r.h-120,90,'#FFFFFF',true);}
          }});
          phoneUI(pocket,{title:'Network access',draw(c,w){
            rr(c,20,170,w-40,90,18,variant?P.redSoft:P.greenSoft);
            tx(c,variant?'Request checks':'Own device',w/2,226,26,variant?P.red:P.green,720,'center');
            tx(c,'Private network route',w/2,320,22,P.mute,600,'center');
          }});
        }
        return [tag([g0[0],1.35,g0[2]],reached?(variant?'Mac reached · request refused':'Mac reached · request allowed'):'Private network route',variant&&reached?'alert':'light')];
      }
    };
  }

  // ---------- 8. Notifications ----------
  function alerts(parent) {
    const {desk,pocket}=rig(parent);
    const net=trace(parent);
    const ctl=control(parent,[-.3,-.1,1.86],[1.75,-.1,1.86],{readout:'left'});
    let prior='';
    return {
      switches: [{mesh:pocket.surface,cycle:1}],
      part: pocket.surface,
      shotStyle:'macro',
      shot:{...shot([1.9,.4,.55],6.2,4.0,-.2,.5),phoneWidth:4.2},
      grasp:({amount})=>ctl.grasp(amount),
      update({amount,variant}){
        const u=smooth(clamp((amount-.05)/.8));
        net.set({from:1,to:1-u,color:0x8fb8ff,heads:u>0&&u<1?[{s:1-u,color:0x8fb8ff}]:[],pulses:Math.round(u*8),phase:amount,pool:[smooth((amount-.8)/.1),0]});
        const arrived=amount>.86;
        glow(pocket.surface,mix(.16,1.32,smooth((amount-.7)/.18)));
        ctl.set(amount,'Deliver the alert',variant?'Completion notice':'Question alert');
        const key=[variant,arrived].join(':');
        if(prior!==key){
          prior=key;
          macUI(desk,{title:variant?'Task finished':'Waiting for an answer',selected:0,draw(c,r){
            tx(c,variant?'Task finished':'Waiting for an answer',r.x,r.y+6,30,P.text,720,'left',r.w);
            tx(c,'Session 54B',r.x,r.y+44,22,P.mute,600);
            rr(c,r.x,r.y+90,r.w,110,18,variant?P.greenSoft:P.soft);
            tx(c,variant?'✓ Build complete':'? Choose an option',r.x+24,r.y+158,30,variant?P.green:P.accent,720);
          }});
          phoneUI(pocket,{lock:true,draw(c,w,h){
            tx(c,'9:41',w/2,250,104,'#FFFFFF',250,'center');
            tx(c,arrived?'Notification':'App closed',w/2,300,22,'#D8DCF0',560,'center');
            if(arrived){
              rr(c,16,350,w-32,150,28,'rgba(250,247,242,.94)');
              rr(c,34,370,50,50,12,P.accent);spark(c,59,395,16,'#FFFFFF');
              tx(c,'Notification',98,392,20,P.mute,650);
              tx(c,variant?'Finished':'Question',98,420,25,P.text,760);
              tx(c,variant?'✓ Build complete':'? Choose an option',34,474,25,P.text,560,'left',w-70);
            }
            rr(c,w/2-70,h-30,140,6,3,'#FFFFFF');
          }});
        }
        return [tag(arrived?[2.72,1.55,-.2]:net.at(clamp(1-u)),variant?'Completion notice':'Question alert','light')];
      }
    };
  }

  // ---------- 9. Build choices ----------
  function choices(parent) {
    stand(parent,0,.12,8.9,4.0,0x436057);
    const captions=['Cloud copy','Remote Control','Private phone client'];
    const setups=[0,1,2].map(i=>{
      const x=(i-1)*2.9;
      const computer=laptop(parent,[x,-.098,-.45],.74);
      return {computer,x};
    });
    const drawSetup=(i,on)=>{
      const {computer}=setups[i];
      if(i===0)macUI(computer,{title:'Cloud workspace',side:['GitHub copy'],sideTitle:'Cloud copy',selected:0,lit:on,draw(c,r){
        tx(c,'Cloud copy',r.x,r.y+10,40,P.text,760);
        rr(c,r.x,r.y+50,r.w,200,18,P.blueSoft);
        c.fillStyle=P.blue;c.beginPath();c.arc(r.x+90,r.y+150,40,0,7);c.arc(r.x+140,r.y+130,52,0,7);c.arc(r.x+190,r.y+155,36,0,7);c.fill();
        tx(c,'GitHub copy',r.x+250,r.y+165,34,P.blue,720);
      },dim:on?0:.25});
      if(i===1)macUI(computer,{title:'Local Mac',side:['Enabled session','Build · Test fixture','Tests · Link timing'],sideTitle:'Remote Control',selected:0,lit:on,draw(c,r){
        tx(c,'Remote Control',r.x,r.y+10,40,P.text,760);
        rr(c,r.x,r.y+60,r.w,110,18,P.card,P.line);
        tx(c,'Enabled session',r.x+24,r.y+128,30,P.text,680);
        rr(c,r.x+r.w-110,r.y+95,84,44,22,P.green);c.beginPath();c.arc(r.x+r.w-48,r.y+117,18,0,7);c.fillStyle='#FFFFFF';c.fill();
        [1,2].forEach(j=>{rr(c,r.x,r.y+170+j*64-40,r.w,52,14,'#F0EBE3');tx(c,['','Build · Test fixture','Tests · Link timing'][j],r.x+24,r.y+170+j*64-6,24,P.mute,520);});
      },dim:on?0:.25});
      if(i===2)macUI(computer,{title:'Local Mac',side:titles,sideTitle:'Private phone client',selected:0,lit:on,draw(c,r){
        tx(c,'Private phone client',r.x,r.y+10,38,P.text,760,'left',r.w);
        titles.forEach((s,j)=>{rr(c,r.x,r.y+60+j*72,r.w,58,14,P.soft);tx(c,s,r.x+22,r.y+98+j*72,26,P.text,640,'left',r.w-40);});
      },dim:on?0:.25});
      glow(computer.surface,on?1.32:.6);
    };
    const a=[-2.9,-.1,1.62],b=[2.9,-.1,1.62];
    const ctl=control(parent,a,b,{readout:'left'});
    const cart=group(parent,[0,0,0]);
    plate(cart,.62,.34,.05,.05,alu(),[0,-.19,1.22],.012);
    box(cart,[.5,.05,.04],alu(),[0,-.12,1.36]);
    rod(cart,[0,-.15,1.08],[0,.12,.98],.03,alu());
    const pick=phone(cart,[0,.17,1.2],.44);
    pick.device.rotation.x=.5;
    let activeRack;
    return {
      shotStyle:'eye',
      shot:shot([0,.4,.2],9.6,4.6,.08,.24),
      grasp:({amount})=>ctl.grasp(amount),
      update({amount}){
        const n=Math.round(amount*2);
        ctl.set(amount,'Move between the three options',captions[n]);
        cart.position.x=mix(a[0],b[0],amount);
        if (activeRack !== n) {
          activeRack = n;
          setups.forEach((s,i)=>drawSetup(i,i===n));
          phoneUI(pick,{title:captions[n],draw(c,w){
            [['GitHub copy'],['Build session'],titles][n].forEach((s,j)=>{rr(c,20,170+j*96,w-40,80,16,j===0?P.accent:P.card,j?P.line:null);
              tx(c,s,40,218+j*96,24,j===0?'#FFFFFF':P.text,660,'left',w-80);});
          }});
        }
        setups.forEach(({computer},i)=>{computer.device.position.y=-.098+(n===i?.18:0);});
        return [tag([(n-1)*2.9,1.6,-.9],['Project copy','One enabled chat','Existing Mac chats'][n],'light')];
      }
    };
  }
  return { sessions:p=>twinChat(p),stream:p=>twinChat(p,true),handoff,start,steer,attachments,access,alerts,choices };
};
