/* Shared studio lighting and indexed, tangent-continuous machined parts. */
window.createStudioFinish = function(T,renderer) {
  // Real radiance above display white preserves light strips after the
  // microfacet reflection is filtered by material roughness.
  const room = new T.Scene();
  // Perf pass (Dec 7): byte loop instead of Uint8Array.from with a callback
  // per character (same bytes, ~10x faster).
  const text=atob(window.photoStudioHDR), bytes=new Uint8Array(text.length);
  for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i);
  const source=new T.RGBELoader().parse(bytes.buffer);
  const softboxes=new T.DataTexture(source.data,source.width,source.height);
  softboxes.type=T.HalfFloatType;
  softboxes.magFilter=softboxes.minFilter=T.LinearFilter;
  softboxes.needsUpdate=true;
  const shell = new T.Mesh(new T.SphereGeometry(32,48,24), new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{studio:{value:softboxes}},
    vertexShader:`varying vec3 p;
      void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p; uniform sampler2D studio;
      void main(){
        vec3 ray=normalize(p);
        vec2 uv=vec2(fract(atan(ray.z,ray.x)*.159155+.73),acos(ray.y)*.31831);
        vec3 light=min(vec3(46.),texture2D(studio,uv).rgb);
        gl_FragColor=vec4(vec3(.065,.071,.082)+light*mix(.13,.42,smoothstep(-.53,.20,ray.y)),1.);
      }`
  }));
  room.add(shell);
  function flag(x,y,z,w,h,power,tint) {
    const surface=new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(power),toneMapped:false});
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),surface);
    panel.position.set(x,y,z);
    panel.lookAt(0,0,0);
    room.add(panel);
  }
  flag(-6,7,3,2.8,10,4.1,0xfff4e9);
  flag(3,5,-7,8,1.45,5.2,0xdce9ff);
  flag(6,1,4,.55,8,4.1,0xffebdd);
  flag(-1,10,2,4,6,.85,0xfffaf4);
  const filter = new T.PMREMGenerator(renderer);
  const environment = filter.fromScene(room,0,.1,65);
  filter.dispose(); softboxes.dispose();
  room.children.forEach(({geometry,material})=>{geometry.dispose();material.dispose();});

  // Exact circular fillets. Analytic normals meet the planar faces without
  // the visible highlight steps of flat-shaded extruded polygons.
  const cache = new Map();
  function plate(w,d,h,r,b) {
    const id=[w,d,h,r,b].join('/');
    if (cache.has(id)) return cache.get(id);
    const corners=(Array.isArray(r)?r:[r,r,r,r]).map(n=>Math.min(Math.max(.00001,n),w*.4999,d*.4999));
    r=Math.max(...corners);
    const units = Math.max(w,d)>50 ? .01 : 1;
    const steps=Math.min(32,Math.max(8,Math.ceil(Math.sqrt((r+b)*units)*50)));
    const relief=Math.min(11,Math.max(4,Math.ceil(Math.sqrt(b*units)*42)));
    const positions=[],normals=[],uv=[],indices=[],outline=[];
    const X=w*.5-r, Z=d*.5-r;
    for (const [q,cx,cz] of [[0,X,Z],[1,-X,Z],[2,-X,-Z],[3,X,-Z]]) {
      for(let i=0;i<=steps;i++){
        const a=(q+i/steps)*Math.PI*.5;
        const delta=r-corners[q];
        outline.push([cx+Math.sign(cx)*delta,cz+Math.sign(cz)*delta,Math.cos(a),Math.sin(a),delta]);
      }
    }
    outline.push(outline[0]);
    const n=outline.length;
    function vertex(x,y,z,nx,ny,nz,u,v) {
      positions.push(x,y,z); normals.push(nx,ny,nz); uv.push(u*units,v*units);
    }
    for(const s of [-1,1]) {
      const y=s===1?h+b:-b;
      const center=positions.length/3;
      vertex(0,y,0,0,s,0,0,0);
      outline.forEach(([cx,cz,nx,nz,offset],i)=>{
        const x=cx+nx*(r-offset),z=cz+nz*(r-offset);
        vertex(x,y,z,0,s,0,x,-z);
        if(i) indices.push(center,center+i+(s===1?1:0),center+i+(s===1?0:1));
      });
    }
    const caps=indices.length;
    const first=positions.length/3;
    for(const s of [-1,1]){
      for(let k=0;k<=(b?relief:0);k++){
        const angle=b ? (k/relief-(s<0?1:0))*Math.PI*.5 : 0;
        const up=Math.sin(angle),radial=Math.cos(angle);
        const radius=r+b*radial,y=(s===1?h:0)+b*up;
        const row=positions.length/3;
        let u=0,px,pz;
        outline.forEach(([cx,cz,nx,nz,offset],i)=>{
          const x=cx+nx*(radius-offset),z=cz+nz*(radius-offset);
          if(i) u+=Math.hypot(x-px,z-pz);
          vertex(x,y,z,nx*radial,up,nz*radial,u,(s===1?h:0)+b*angle);
          if(i && row>first){
            const j=row+i;
            indices.push(j-n-1,j-1,j-n, j-n,j-1,j);
          }
          px=x; pz=z;
        });
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    geometry.addGroup(0,caps,0);
    geometry.addGroup(caps,indices.length-caps,1);
    if(cache.size>=256) cache.delete(cache.keys().next().value);
    cache.set(id,geometry);
    return geometry;
  }
  // A finite key light. The penumbra follows blocker-to-receiver distance.
  // Correct each comparison for the slope of the receiver in light space.
  const keyShadow=T.ShaderChunk.shadowmap_pars_fragment.replace(
    '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',`
    #elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec3 a=dFdx(shadowCoord.xyz), b=dFdy(shadowCoord.xyz);
      float det=a.x*b.y-a.y*b.x;
      vec2 gradient=abs(det)>1.e-14
        ? clamp(vec2(a.z*b.y-b.z*a.y,b.z*a.x-a.z*b.x)/det,vec2(-2.),vec2(2.))
        : vec2(0.);
      float angle=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
      vec2 axis=vec2(cos(angle),sin(angle));
      mat2 turn=mat2(-.737369,.67549,-.67549,-.737369);
      float gap=0.,blocks=0.;
      for(int i=0;i<10;i++){
        vec2 off=axis*(float(i)*.00108);
        float d=shadowCoord.z+dot(off,gradient)-unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+off));
        if(d>.00015){gap+=min(d,.17);blocks+=1.;}
        axis=turn*axis;
      }
      if(blocks==0.) return 1.;
      float blur=clamp(.18*gap/blocks,1.18/shadowMapSize.x,.013);
      float result=0.;
      for(int i=0;i<24;i++){
        vec2 off=axis*blur*sqrt((float(i)+.5)/24.);
        result+=texture2DCompare(shadowMap,shadowCoord.xy+off,shadowCoord.z+dot(gradient,off));
        axis=turn*axis;
      }
      return result/24.;
    #elif 0`);
  function soften(shader) {
    shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',keyShadow);
  }
  return {environment,plate,soften};
};
