/* Short-range ambient occlusion. Reconstruct view positions from depth so a
   contact at microscopic scale has the same falloff as one in the gallery. */
window.createContactPass = function(T, renderer) {
  const buffer = new T.WebGLRenderTarget(1,1);
  buffer.depthTexture = new T.DepthTexture(1,1);
  const shade = new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const depth = new T.MeshBasicMaterial({colorWrite:false});
  const pass = new T.Scene();
  const eye = new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms = {
    depths:{value:buffer.depthTexture}, projectionInv:{value:null},
    texel:{value:new T.Vector2()}, radius:{value:1}, focus:{value:0},
    micro:{value:0},aspect:{value:1},frame:{value:new T.Vector3()}, axisX:{value:new T.Vector3()},axisZ:{value:new T.Vector3()}
  };
  const vertexShader = 'varying vec2 point; void main(){point=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const ao = new T.ShaderMaterial({ uniforms,vertexShader,
    fragmentShader:`
      uniform sampler2D depths;
      uniform mat4 projectionInv;
      uniform vec2 texel;
      uniform float radius, focus, micro;
      uniform vec3 frame, axisX, axisZ;
      varying vec2 point;
      vec3 readAt(vec2 at) {
        at=(floor(at/texel)+.5)*texel;
        float d=texture2D(depths,at).x;
        vec4 pos=projectionInv*vec4(at*2.-1.,d*2.-1.,1.);
        return pos.xyz/pos.w;
      }
      vec3 axis(vec3 p, vec2 delta) {
        vec3 a=readAt(point+delta)-p, b=p-readAt(point-delta);
        return abs(a.z)<abs(b.z)?a:b;
      }
      void main(){
        vec3 p=readAt(point);
        vec3 n=normalize(cross(normalize(axis(p,vec2(texel.x,0.))),
                               normalize(axis(p,vec2(0.,texel.y)))));
        float rotation=fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)))*6.283;
        float spread=min(138.,radius/(-p.z*texel.y*projectionInv[1][1]*2.));
        float sum=0.;
        for (int i=0;i<24;i++){
          float a=float(i)*2.39996+rotation;
          float f=(float(i)+.5)/24.;
          vec2 stepUV=vec2(cos(a),sin(a))*texel*(1.1+spread*f*f);
          vec3 d=(readAt(point+stepUV)-p)/radius;
          float r=length(d);
          sum+=max(0.,dot(n,d)/max(r,.001)-.075)*(1.-smoothstep(.2,1.,r));
        }
        vec3 delta=p-frame;
        float outside=max(abs(dot(delta,axisX)) - 4.4,abs(dot(delta,axisZ)) - 2.90);
        // A shaped depth-of-field mask keeps the live instrument and all
        // active mechanisms sharp, even when the apparatus turns obliquely.
        float farPart=focus>0. ? smoothstep(.22,2.45,outside)*smoothstep(.75,.83,-p.z/focus) : 0.;
        vec3 up=normalize(cross(axisZ,axisX));
        float height=dot(up,delta)*length(axisX);
        float base=focus>0. && height<.04 && height>-.9 && dot(up,n)>.998 ? 1. : 0.;
        float z=(-p.z-focus)*length(axisX);
        float specimen=micro*smoothstep(.74,.80,-p.z/max(focus,.00001));
        float lens=specimen*.68*smoothstep(.36,1.15,abs(z+.29));
        gl_FragColor=vec4(min(.62,sum*.14),max(farPart,lens),base,specimen);
      }`
  });
  let frameCopy;
  const origin=new T.Vector2(), size=new T.Vector2();
  const blurA=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const blurB=blurA.clone();
  const blur=new T.ShaderMaterial({
    vertexShader,depthTest:false,depthWrite:false,
    uniforms:{source:{value:null},mask:{value:shade.texture},stepUV:{value:new T.Vector2()}},
    fragmentShader:`
      varying vec2 point; uniform sampler2D source,mask; uniform vec2 stepUV;
      void main(){
        vec3 c=vec3(0.);float n=0.;
        for(int i=-9;i<=9;i++){
          vec2 p=point+float(i)*stepUV;
          float w=exp(-float(i*i)*.021)*(.0001+texture2D(mask,p).g);
          // Keep a subpixel metal highlight from streaking across the
          // defocused background in the separable blur.
          vec3 light=min(texture2D(source,p).rgb,vec3(1.35));
          c+=w*light*light;n+=w;
        }
        gl_FragColor=vec4(sqrt(c/n),1.);
      }`
  });
  // Short, soft local reflections on the horizontal anodized decks.
  // Restrict the ray length to nearby hardware; fade missing samples at
  // disocclusions and screen edges. No second copy of the scene is needed.
  const glint=blurA.clone();
  const bounce=new T.ShaderMaterial({
    vertexShader,depthTest:false,depthWrite:false,
    uniforms:{...uniforms,projection:{value:null},source:{value:null},mask:{value:shade.texture}},
    fragmentShader:`
      varying vec2 point; uniform sampler2D source,mask,depths;
      uniform mat4 projection,projectionInv;
      uniform vec3 axisX,axisZ; uniform vec2 texel;
      vec3 pos(vec2 uv){
        uv=(floor(uv/texel)+.5)*texel;
        vec4 q=projectionInv*vec4(uv*2.-1.,texture2D(depths,uv).x*2.-1.,1.);
        return q.xyz/q.w;
      }
      void main(){
        gl_FragColor=vec4(0.);
        if(texture2D(mask,point).b<.55)return;
        vec3 up=normalize(cross(axisZ,axisX)), start=pos(point);
        vec3 ray=reflect(normalize(start),up);
        float seed=fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)));
        float unit=1./length(axisX);
        for(int i=1;i<=28;i++){
          float t=(float(i)+seed)/28.;
          vec3 cur=start+unit*(.012*up+ray*(.012+t*t*1.8));
          vec4 q=projection*vec4(cur,1.);
          vec2 uv=.5*q.xy/q.w+.5;
          if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
          float diff=(pos(uv).z-cur.z)/unit;
          if(diff>.001 && diff<.25){
            float a=(1.-t*t)*smoothstep(.0,.025,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
            gl_FragColor=vec4(texture2D(source,uv).rgb*a,a);
            break;
          }
        }
      }`
  });
  const blend=new T.ShaderMaterial({
    vertexShader,depthTest:false,depthWrite:false,
    uniforms:{aspect:uniforms.aspect,reflection:{value:glint.texture},soft:{value:blurB.texture},shade:{value:shade.texture},texel:uniforms.texel,
      base:{value:null},pull:{value:1}},
    fragmentShader:`
      uniform float aspect, pull; uniform sampler2D shade, soft, reflection, base;
      uniform vec2 texel;
      varying vec2 point;
      void main(){
        vec2 k=texel*.66;
        float a=texture2D(shade,point+k).r+texture2D(shade,point-k).r
          +texture2D(shade,point+vec2(k.x,-k.y)).r+texture2D(shade,point+vec2(-k.x,k.y)).r;
        float b=texture2D(shade,point).g*pull;
        float v=smoothstep(.34,.76,length(point-vec2(.5,.53)));
        float darkness=mix(1.-(1.-a*.25)*(1.-.19*v),1.,b);
        vec3 outOfFocus=texture2D(soft,point).rgb*(.69-.19*v);
        vec4 shine=vec4(0.);
        if(texture2D(shade,point).b>.5){
          vec2 r=texel*2.65;
          shine=(texture2D(reflection,point+r)+texture2D(reflection,point-r)
           +texture2D(reflection,point+vec2(-r.x,r.y))+texture2D(reflection,point+vec2(r.x,-r.y))
           +texture2D(reflection,point)*2.)*(.095/6.)*(1.-darkness);
        }
        float lens=texture2D(shade,point).a*pull;
        float radius=length((point-vec2(.5,.61))*vec2(aspect,1.))/max(.56,.48*aspect);
        float stop=smoothstep(.72,1.2,radius)*lens*.79;
        vec3 tint=mix(outOfFocus,texture2D(soft,point).rgb*.96,lens);
        vec3 rim=vec3(.007,.013,.025)+vec3(.025,.062,.07)*exp(-110.*abs(radius-.995));
        float weight=mix(darkness+shine.a,1.,stop);
        // Composite over the scene frame (formerly done by alpha blending).
        vec4 frame=texture2D(base,point);
        gl_FragColor=vec4(mix(tint*b+shine.rgb,rim,stop)+frame.rgb*(1.-weight),frame.a);
      }`
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),ao);
  quad.frustumCulled=false;
  pass.add(quad);
  return {
    draw(world,camera,width,height,scale,stop,distance,pull,read,write) {
      blend.uniforms.pull.value=stop?pull:0;
      blend.uniforms.base.value=read.texture;
      uniforms.focus.value=stop?distance:0;
      const optical=stop?.diagram?.microscope ? Math.min(1,Math.max(0,(camera.zoom-1)*.9)) : 0;
      uniforms.micro.value=optical;
      uniforms.aspect.value=width/height;
      if(stop){
        const view=p=>stop.point(p).applyMatrix4(camera.matrixWorldInverse);
        const zero=view([0,0,0]);
        uniforms.frame.value.copy(zero);
        for(const [name,p] of [['axisX',[1,0,0]],['axisZ',[0,0,1]]]){
          const axis=view(p).sub(zero);
          uniforms[name].value.copy(axis).divideScalar(axis.lengthSq());
        }
        frameCopy=read.texture;
      }
      const ratio=Math.min(2,Math.sqrt(3000000/(width*height)));
      const w=Math.round(width*ratio), h=Math.round(height*ratio);
      buffer.setSize(w,h);
      shade.setSize(w,h);
      uniforms.texel.value.set(1/w,1/h);
      uniforms.projectionInv.value=camera.projectionMatrixInverse;
      uniforms.radius.value=(stop?.diagram?.microscope ? .127 : stop ? .44 : 1.6)*scale;
      const hidden=[];
      world.traverseVisible(node=>{
        if (!node.isMesh) return;
        const material=Array.isArray(node.material)?node.material[0]:node.material;
        if ((material.transparent && !(material.userData.focusGuide && material.opacity>.005)) || !material.visible) hidden.push(node);
      });
      for (const node of hidden) node.visible=false;
      world.overrideMaterial=depth;
      renderer.setRenderTarget(buffer);
      renderer.render(world,camera);
      world.overrideMaterial=null;
      for(const node of hidden)node.visible=true;
      renderer.setRenderTarget(shade);
      quad.material=ao;
      renderer.render(pass,eye);
      if(stop){
        glint.setSize(Math.ceil(w/2),Math.ceil(h/2));
        quad.material=bounce;
        bounce.uniforms.projection.value=camera.projectionMatrix;
        bounce.uniforms.source.value=frameCopy;
        renderer.setRenderTarget(glint);renderer.render(pass,eye);
        quad.material=blur;
        for(const target of [blurA,blurB]){
          target.setSize(Math.ceil(w/3),Math.ceil(h/3));
          const first=target===blurA;
          blur.uniforms.source.value=first ? frameCopy : blurA.texture;
          const aperture=.0024-.00106*optical;
          blur.uniforms.stepUV.value.set(first ? aperture : 0,first ? 0 : aperture*w/h);
          renderer.setRenderTarget(target);renderer.render(pass,eye);
        }
      }
      renderer.setRenderTarget(write);
      quad.material=blend;
      renderer.render(pass,eye);
    },
    // Perf pass (Dec 7): build every pass program up front, against a render
    // target like draw() uses, so the first focused frame does not compile.
    depth,
    warm(){
      const previous=renderer.getRenderTarget();
      renderer.setRenderTarget(shade);
      for(const material of [ao,bounce,blur,blend]){quad.material=material;renderer.compile(pass,eye);}
      quad.material=ao;
      renderer.setRenderTarget(previous);
    },
    dispose(){
      for (const resource of [glint,bounce,blurA,blurB,blur,buffer,shade,depth,ao,blend,quad.geometry])resource.dispose();
    }
  };
};
