/* A page, record or signal remains in view while the camera follows its route. */
window.createResearchTransfer = function createResearchTransfer(tools, parent) {
  'use strict';

  const { T, group, plate, box, disk, bead, plane, ink, metal, polymer, makeTexture, decal, smooth } = tools;
  const scene = group(parent);
  const object = group(scene);
  const copper = metal(0xbe8251, .33);
  const ivory = polymer(0xf0dfbd, .74);
  const slate = polymer(0x211d30, .52);
  const teal = polymer(0x28596f, .43);
  const points = new T.BufferGeometry().setFromPoints(Array.from({length:18},()=>new T.Vector3()));
  const trail = new T.Line(points, new T.LineBasicMaterial({ color:0x957266,transparent:true,opacity:.56 }));
  scene.add(trail);
  const dock = new T.Mesh(new T.TorusGeometry(.19,.016,10,40),ink(0xffcd92));
  dock.rotation.x=-Math.PI/2;
  const receiving = dock.clone();
  scene.add(dock, receiving);
  const artifacts = new Map();
  scene.visible = false;

  function lettering(item, title, dark = false, detail = '') {
    const map = makeTexture(448,300,(c,w,h)=>{
      c.fillStyle = dark ? '#fff2d8' : '#342c39';
      c.font = '700 93px ui-monospace, monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(title,w*.5,h*.42,w*.88);
      if (detail) {
        c.font='650 36px ui-monospace, monospace';
        c.fillText(detail,w*.5,h*.78,w*.88);
      }
    }).texture;
    plane(item,.55,.34,decal(map,{transparent:true,depthWrite:false}),[0,.088,0]);
  }
  function specimen(kind, identity) {
    const key=kind+identity;
    if (artifacts.has(key)) return artifacts.get(key);
    const item = group(object);
    item.visible = false;
    if (kind === 'person') {
      disk(item,.19,.096,copper,[0,-.027,0],36);
      bead(item,.146,polymer(0xc87c6d,.28),[0,.089,0]);
      const name = plate(item,.38,.18,.045, .028,ivory,[0,-.015,.21],.012);
      name.receiveShadow=false;
    } else if (kind === 'page' || kind === 'claim') {
      plate(item,.66,.52,.049,.039,ivory,[0,.008,0],.013);
      if (kind === 'claim') {
        plate(item,.12,.43,.015,.022,teal,[-.261,.062,0],.004);
        for (let i=0;i<5;i++) box(item,[.074,.003,.009],copper,[-.261,.081,(i-2)*.059]);
      }
      lettering(item, identity, false, identity==='01' ? '3x + 2 = 14' : '');
    } else if (kind === 'colour') {
      plate(item,.6,.48,.053,.036,slate,[0,.006,0],.012);
      const colors=[0x509eac,0xb877a0,0xd5ad70,0xebe0cf];
      for (let i=0;i<4;i++) {
        box(item,[.122,.018,.29],polymer(colors[i],.54),[(i-1.5)*.132,.07,0]);
      }
    } else {
      const radio = kind === 'serial';
      plate(item,.63,.42,.083,.043,radio?slate:teal,[0,-.024,0],.014);
      for (let n=0;n<(radio?8:6);n++) {
        box(item,[.03,.015,.086],copper,[(n-(radio?3.5:2.5))*.055,.019,.192]);
      }
      lettering(item,identity,true,radio && identity==='LINK' ? 'SERIAL' : '');
    }
    artifacts.set(key,item);
    return item;
  }

  let shown;
  let copy;
  function clear() {
    scene.visible = false;
    if (shown) shown.visible = false;
    if (copy) copy.removeFromParent();
    shown = undefined;
    copy = undefined;
  }
  return {
    clear,
    move(kind, identity, start, finish, fraction, heading, height, artifact) {
      const progress = smooth(fraction);
      const lift = Math.min(1.36,.49 + start.distanceTo(finish)*.072);
      const center = start.clone().lerp(finish,progress);
      center.y += Math.sin(Math.PI*progress)*(kind === 'same' ? .13 : lift);
      if (kind==='same' || kind==='nest') return center;
      if (!shown) {
        if (artifact) {
          copy = artifact.node.clone(true);
          copy.position.set(0,0,0);
          copy.scale.setScalar(.72 / artifact.width);
          object.add(copy);
          shown = copy;
        } else shown=specimen(kind,identity);
        shown.visible=true;
      }
      scene.visible=true;
      const unit = Math.min(1.28, height / 2.15);
      dock.scale.setScalar(unit);
      receiving.scale.setScalar(unit);
      dock.position.copy(start);
      receiving.position.copy(finish);
      dock.position.y+=.019*unit;
      receiving.position.y+=.019*unit;
      object.position.copy(center);
      object.position.y+=.14*unit;
      const rise = Math.sin(Math.PI*progress);
      object.scale.setScalar(unit*(.33 + .69*Math.min(1,rise*2.8)));
      object.rotation.y = heading + .11;
      object.rotation.z = -.11 + rise*.12;
      const vertices=trail.geometry.attributes.position;
      for (let index=0;index<vertices.count;index++) {
        const t = progress*index/(vertices.count-1);
        vertices.setXYZ(index,
          start.x+(finish.x-start.x)*t,
          start.y+(finish.y-start.y)*t+.031+Math.sin(Math.PI*t)*lift,
          start.z+(finish.z-start.z)*t);
      }
      vertices.needsUpdate=true;
      trail.frustumCulled=false;
      return center;
    }
  };
};
