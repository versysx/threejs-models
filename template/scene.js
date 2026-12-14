import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {build} from './world.js';

async function json(url){
  const r=await fetch(url);
  if(!r.ok)throw Error('Dosya bulunamadı: '+url);
  return r.json();
}
try{
  const c=await json('scene.json'),items=c.items??[],light=c.light??{},cam=c.camera??{};
  c.preset??='studio';
  const outside=!['studio','room'].includes(c.preset);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(cam.fov??(outside?54:34),innerWidth/innerHeight,.035,480);
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=light.exposure??1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  document.body.append(renderer.domElement);
  const axis=build(scene,c);
  const sky=new T.Color(light.sky??'#b9d9ef');
  scene.background=sky;
  if(outside){
    scene.fog=new T.FogExp2(sky,light.fog??.011);
    const dome=new T.SphereGeometry(330,40,24),colors=[];
    for(let i=0;i<dome.attributes.position.count;i++){
      const h=dome.attributes.position.getY(i)/330;
      colors.push(...sky.clone().lerp(new T.Color(light.zenith??'#397ebb'),Math.min(1,Math.max(0,h*1.8))).toArray());
    }
    dome.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    scene.add(new T.Mesh(dome,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,fog:false,toneMapped:false})));
  }
  if(light.hdr){
    const hdr=await new HDRLoader().loadAsync(light.hdr);hdr.mapping=T.EquirectangularReflectionMapping;
    scene.environment=hdr;
  }else if(!outside)scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;
  scene.environmentIntensity=light.environment??.45;
  scene.add(new T.HemisphereLight(0xd6ecff,0xe6be96,light.fill??(outside?1.35:.18)));
  const sun=new T.DirectionalLight(light.color??'#ffe3bd',light.power??3);
  const radius=light.radius??(outside?45:3);
  sun.target.position.set(0,0,outside?-12:0);
  sun.position.fromArray(light.direction??[-.7,1,.55]).normalize().multiplyScalar(radius*2).add(sun.target.position);
  Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.1,far:radius*5});
  sun.castShadow=true;sun.shadow.mapSize.setScalar(light.shadowSize??2048);
  sun.shadow.normalBias=radius*.001;sun.shadow.bias=-.00015;sun.shadow.radius=3;
  scene.add(sun,sun.target);
  const loader=new GLTFLoader(),cache=new Map(),placed=[],bounds=new T.Box3();
  const credits=items.some(i=>!i.file)?await json('models/credits.json'):{};
  for(const [i,it] of items.entries()){
    const file=it.file??credits[it.slug]?.file;
    if(!file)throw Error('Eksik model: '+it.slug);
    if(!cache.has(file))cache.set(file,(await loader.loadAsync(file)).scene);
    const g=new T.Group();g.add(cache.get(file).clone(true));
    g.scale.setScalar(it.scale??1);g.rotation.y=T.MathUtils.degToRad(it.rotation??0);
    g.position.set(it.x??0,0,it.z??0);
    g.position.y=(it.y??0)-new T.Box3().setFromObject(g,true).min.y;
    g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
    scene.add(g);
    const box=new T.Box3().setFromObject(g,true),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
    bounds.union(box);placed.push({id:it.id??(it.slug??file)+'#'+i,g,box,size});
    if(it.contact!==false){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
      const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
      gradient.addColorStop(0,'#180e07ad');gradient.addColorStop(1,'#180e0700');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
      const shadow=new T.Mesh(new T.PlaneGeometry(size.x*1.6,size.z*1.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}));
      shadow.position.set(center.x,box.min.y+.003,center.z);shadow.rotation.x=-Math.PI/2;scene.add(shadow);
    }
  }
  const center=bounds.getCenter(new T.Vector3()),r=Math.max(.5,bounds.getSize(new T.Vector3()).length()/2);
  let composer;
  if(c.ao||c.dof){
    const pass=async name=>(await import('three/addons/postprocessing/'+name+'.js'))[name];
    composer=new (await pass('EffectComposer'))(renderer);
    composer.addPass(new (await pass('RenderPass'))(scene,camera));
    if(c.ao){
      const ao=new (await pass('SSAOPass'))(scene,camera,innerWidth,innerHeight,12);
      ao.kernelRadius=c.ao.radius??.4;ao.minDistance=.0001;ao.maxDistance=.04;composer.addPass(ao);
    }
    if(c.dof)composer.addPass(new (await pass('BokehPass'))(scene,camera,c.dof));
    composer.addPass(new (await pass('OutputPass'))());
  }
  function pose(t){
    const u=cam.ease===false?t:t*t*(3-2*t),mode=cam.mode??(outside?'drive':'orbit');
    const target=cam.target?new T.Vector3(...cam.target):center.clone();
    if(mode==='drive'){
      const z=T.MathUtils.lerp(cam.start??18,cam.end??-6,u),x=cam.offset??0;
      camera.position.set(axis(z)+x,cam.height??1.8,z);
      const ahead=z-(cam.ahead??16);target.set(axis(ahead)+x,cam.lookHeight??1.2,ahead);
    }else if(mode==='orbit'){
      const a=T.MathUtils.degToRad(T.MathUtils.lerp(cam.start??-25,cam.end??25,u));
      const d=cam.distance??r*1.05/Math.sin(Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect)));
      camera.position.set(target.x+Math.sin(a)*d,target.y+(cam.rise??d*.3),target.z+Math.cos(a)*d);
    }else{
      camera.position.fromArray(cam.from).lerp(new T.Vector3(...(cam.to??cam.from)),u);
      if(cam.targetEnd)target.lerp(new T.Vector3(...cam.targetEnd),u);
    }
    camera.lookAt(target);camera.updateMatrixWorld();scene.updateMatrixWorld();
  }
  window.frame=t=>{
    pose(t);if(composer)composer.render(0);else renderer.render(scene,camera);
  };
  // Compare each model's projected silhouette with depth-tested pixels.
  window.check=t=>{
    pose(t);
    const w=240,h=Math.round(w/camera.aspect),rt=new T.WebGLRenderTarget(w,h);
    const old=scene.background,fog=scene.fog,sh=renderer.shadowMap.enabled;
    scene.background=new T.Color(0);scene.fog=null;renderer.shadowMap.enabled=false;
    const mat=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false});
    const black=mat.clone();black.color.set(0);
    const buf=new Uint8Array(w*h*4),saved=[];
    scene.traverse(o=>{if(o.isMesh){saved.push([o,o.material,o.visible]);o.visible=!o.material.transparent;o.material=black}});
    renderer.setRenderTarget(rt);
    const count=()=>{
      renderer.render(scene,camera);renderer.readRenderTargetPixels(rt,0,0,w,h,buf);
      let n=0;for(let i=0;i<buf.length;i+=4)if(buf[i]>128)n++;return n;
    };
    const result=placed.map(({id,g,box})=>{
      const own=new Set();g.traverse(o=>{if(o.isMesh){own.add(o);o.material=mat;o.visible=true}});
      const visible=count();
      for(const [o] of saved)o.visible=own.has(o);
      const total=count();
      for(const [o,m] of saved){o.visible=!m.transparent;o.material=black}
      const clipped=Array.from({length:8},(_,i)=>new T.Vector3(...['x','y','z'].map((k,j)=>box[i&(1<<j)?'max':'min'][k])).project(camera)).some(p=>Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1);
      return {id,visibleFraction:total?+(visible/total).toFixed(2):0,clipped,pixels:visible};
    });
    for(const [o,m,v] of saved){o.material=m;o.visible=v}
    scene.background=old;scene.fog=fog;renderer.shadowMap.enabled=sh;renderer.setRenderTarget(null);rt.dispose();mat.dispose();black.dispose();
    return result;
  };
  const overlaps=[];
  placed.forEach((a,i)=>placed.slice(i+1).forEach(b=>{
    if(Math.min(...a.box.clone().intersect(b.box).getSize(new T.Vector3()).toArray())>.01)overlaps.push([a.id,b.id]);
  }));
  window.frame(.5);
  window.report={models:placed.map(p=>({id:p.id,metres:p.size.toArray().map(v=>+v.toFixed(3))})),overlaps,drawCalls:renderer.info.render.calls};
}catch(e){window.failed=e.stack||String(e)}
