import * as T from 'three';
export function build(scene,c){
  let seed=c.seed??42;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const shapes={box:new T.BoxGeometry(),leaf:new T.DodecahedronGeometry(.5,0),pine:new T.ConeGeometry(.5,1,9),pole:new T.CylinderGeometry(.36,.5,1,9)};
  const batches={},obj=new T.Object3D();
  function put(x,y,z,w,h,d,color,shape='box',angle=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,angle,0);obj.updateMatrix();
    (batches[shape]??=[]).push([obj.matrix.clone(),color]);
  }
  const city=c.preset==='city', woods=c.preset==='forest',room=c.preset==='room';
  const road=c.road??{}, width=road.width??(city?10:7.6), half=width/2;
  const bend=city?0:road.bend??(woods?5:10);
  const axis=z=>bend*Math.sin(z/32);
  const height=(x,z)=>Math.max(0,Math.abs(x-axis(z))-half-1.5)*(city?0:.22+.12*Math.sin(z*.13)+.08*Math.cos(x*.14))-.04;
  function tree(x,y,z,h){
    put(x,y+h*.37,z,h*.048,h*.74,h*.048,0x594435,'pole');
    if(!city&&rand()<.68){
      const col=pick([0x234c3c,0x355f43,0x436745,0x295343]);
      for(let j=0;j<5;j++)put(x,y+h*(.38+j*.13),z,h*(.44-j*.064),h*.41,h*(.44-j*.064),col,'pine',rand()*3);
    }else{
      const col=pick([0x729543,0x557d39,0x8d9d42,0x658742]);
      for(let j=0;j<11;j++){
        const a=j*2.4,r=h*.19*rand(),s=h*(.26+rand()*.16);
        put(x+r*Math.cos(a),y+h*(.64+rand()*.23),z+r*Math.sin(a),s,s*1.13,s,col,'leaf',a);
      }
    }
  }
  if(room){
    put(0,2,-1,14,4,.1,0x738477);put(2.25,2,0,.1,4,10,0x738477);
    for(let i=-6;i<4;i++)for(const k of [-1,1]){
      put(i*.86+k*.36,1.22,-.937,.017,1.92,.025,0x81917d);
      put(i*.86,1.22+k*.96,-.937,.737,.017,.025,0x81917d);
    }
    put(0,.075,-.92,14,.15,.06,0x526453);
    for(let i=0;i<46;i++)put(0,-.013,i*.16-.9,12,.026,.159,pick([0xb78e68,0xc29b78,0xbb9670]));
  }else if(c.preset!=='studio'){
    const terrain=new T.PlaneGeometry(360,360,180,180);terrain.rotateX(-Math.PI/2);
    const p=terrain.attributes.position, colors=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      p.setY(i,height(x,z)-.12);
      colors.push(...new T.Color(woods?0x667839:0x98a24d).multiplyScalar(.82+.22*rand()+.11*Math.sin(z*.34+x*.25)).toArray());
    }
    terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
    const ground=new T.Mesh(terrain,new T.MeshStandardMaterial({vertexColors:true}));ground.receiveShadow=true;scene.add(ground);
    // Sample both edges on the same longitudinal grid to avoid cracks.
    function strip(offset,w,y,color,period=0,len=0,map=null){
      const v=[],uv=[],tri=[];
      for(let z=-170;z<=100;z+=.5){
        const n=v.length/3;
        for(let k of [-1,1]){v.push(axis(z)+offset+k*w/2,y,z);uv.push(k*w/8,z/4)}
        if(n&&(!period||((z-.25+170)%period)<len))tri.push(n-2,n,n-1,n-1,n,n+1);
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(tri);geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,map,roughness:.94}));mesh.receiveShadow=true;scene.add(mesh);
    }
    if(road.enabled!==false){
      const noise=new Uint8Array(256*256*4);
      for(let i=0;i<noise.length;i+=4){noise[i]=noise[i+1]=noise[i+2]=145+rand()*110;noise[i+3]=255}
      const tex=new T.DataTexture(noise,256,256);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.needsUpdate=true;
      strip(0,width+2.8,-.025,0x988d75);strip(0,width,0,0x464951,0,0,tex);
      if(road.markings!==false){
        for(const k of [-1,1])strip(k*(half-(road.margin??.35)),.13,.009,0xfffdf3);
        const lanes=road.lanes??2;
        for(let i=1;i<lanes;i++)strip(width*i/lanes-half,.12,.01,0xfffdf3,road.period??9,road.dash??3);
      }
    }
    for(const k of [-1,1]){
      if(city){
        put(k*(half+2),0,-35,4,.32,265,0xb9b5a9);
        for(let z=-144;z<80;z+=2)put(k*(half+.12),.11,z,.24,.18,1.98,0xe1dbca);
        for(let z=-132;z<70;z+=12){
          const floors=3+Math.floor(rand()*6),h=3*floors,front=half+4.2;
          const wall=pick([0xd8b598,0xcc8665,0xe9dfce,0xa9b7b7,0xcfbfa6]);
          put(k*(front+6),h/2,z,12,h,11.85,wall);
          put(k*(front+6),h,z,12.5,.38,12,0x655955);
          put(k*(front-.05),1.5,z,.16,2.65,11.3,0x304653);
          put(k*(front-.55),2.87,z,1.2,.24,10.6,pick([0xb24d34,0x32625b,0xe4bb76]));
          for(let i=1;i<floors;i++)for(let j=-2;j<=2;j++){
            const zz=z+j*2.26,y=i*3+1.5;
            put(k*(front-.06),y,zz,.18,1.95,1.62,0xf1e6d1);
            put(k*(front-.17),y,zz,.08,1.7,1.4,pick([0x496373,0x344a58,0x7393a0]));
            put(k*(front-.23),y,zz,.05,1.7,.055,0xdddcd3);
            if(j===1||j===-1){
              put(k*(front-.63),y-.97,zz,1.3,.15,2.12,0xeee6dc);
              put(k*(front-1.22),y-.49,zz,.08,.85,2,0x596e76);
            }
          }
          tree(k*(half+1.55),.16,z+3,4.6+rand()*2);
          put(k*(half+.6),3,z-3,.15,6,.15,0x384148,'pole');
          put(k*(half-.18),6,z-3,1.7,.14,.32,0x384148);
          put(k*(half-.7),5.9,z-3,.64,.08,.28,0xffedbc);
        }
      }else{
        for(let i=0;i<(c.trees??(woods?540:130));i++){
          const z=36-rand()*168,x=axis(z)+k*(half+2+rand()*52);
          tree(x,height(x,z)-.35,z,4+rand()*(woods?13:7));
        }
        for(let i=0;i<1300;i++){
          const z=31-rand()*100,x=axis(z)+k*(half+1.42+rand()*12),s=.2+rand()*.94;
          put(x,height(x,z)-.12,z,s,s*.89,s,pick([0x658038,0x92a448,0x506532,0xa59c5b]),'leaf',rand()*3);
        }
        for(let i=0;i<25;i++){
          const z=rand()*250-160,x=k*(65+rand()*75);
          put(x,-9,z,65,42+rand()*55,76,0x546b61,'leaf',rand()*3);
        }
      }
    }
  }else put(0,-.05,0,100,.1,100,0xa5a19a);
  for(const [key,entries] of Object.entries(batches)){
    const mesh=new T.InstancedMesh(shapes[key],new T.MeshStandardMaterial({roughness:.85}),entries.length);
    entries.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(col))});
    mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
  }
  return axis;
}
