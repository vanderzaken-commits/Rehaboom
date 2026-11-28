/* Rehaboom 4.21: region-constrained weights and dual-quaternion surface skinning.
 * This is a rendering correction, not measured tissue mechanics or attachment data. */
(() => {
  function allowedBones(mesh, bones) {
    const key=mesh.key||'', side='.'+mesh.side;
    const axial=/^(root|spine\d+|neck\d+|head)$/;
    let pattern;
    if (/Deltoideus/.test(key)) pattern=/^(clavicle|shoulder01|upperarm01)\./;
    else if (/Pectoralis Major|Latissimus Dorsi/.test(key)) pattern=/^(root|spine\d+|clavicle\.|shoulder01\.|upperarm01\.)/;
    else if (/Pectoralis Minor|Serratus Anterior/.test(key)) pattern=/^(spine\d+|shoulder01\.|clavicle\.)/;
    else if (/Teres Major|Teres Minor|Subscapularis|Supraspinatus|Infraspinatus|Coracobrachialis/.test(key)) pattern=/^(shoulder01|upperarm01)\./;
    else if (/Trapezius|Levator Scapulae|Rhomboideus/.test(key)) pattern=/^(spine\d+|neck\d+|head|shoulder01\.|clavicle\.)/;
    else if (/Biceps Brachii|Triceps Brachii/.test(key)) pattern=/^(shoulder01|upperarm01|lowerarm01|radius)\./;
    else if (/Brachialis|Brachioradialis|Anconeus|Supinator|Pronator|Carpi|Palmaris|Extensor Digitorum$|Pollicis|Digitorum Superficialis|Digitorum Profundus/.test(key)) pattern=/^(upperarm01|lowerarm01|radius|wrist)\./;
    else if (/Sternocleidomastoideus|Longus Colli|Longus Capitis|Splenius|Semispinalis|Scaleni/.test(key)) pattern=/^(spine01|spine02|neck\d+|head|clavicle\.|rib-first\.|rib-second\.)/;
    else if (/Abdominis|Quadratus Lumborum|Iliocostalis|Longissimus|Spinalis|Multifidus|Rotatores/.test(key)) pattern=axial;
    else if (/Intercostales/.test(key)) pattern=/^(spine\d+|rib-)/;
    else if (/Psoas Major/.test(key)) pattern=/^(root|spine\d+|upperleg01\.)/;
    else if (/Iliacus|Gluteus|Adductor|Pectineus|Piriformis|Quadratus Femoris|pelvitrochantaire/.test(key)) pattern=/^(root|pelvis\.|upperleg01\.)/;
    else if (/Femoris|Vastus|Semitendinosus|Semimembranosus|Gracilis|Sartorius|Tensor Fasciae/.test(key)) pattern=/^(root|upperleg01\.|lowerleg01\.)/;
    else if (/Popliteus|Gastrocnemius/.test(key)) pattern=/^(upperleg01|lowerleg01|foot)\./;
    else if (/Soleus|Tibialis|Peroneus|Digitorum Longus|Hallucis Longus/.test(key)) pattern=/^(lowerleg01|foot)\./;
    else throw Error('No anatomical rendering region for '+key);
    return bones.map((b,i)=>({name:b[0],i})).filter(b=>pattern.test(b.name)&&(!/\.[RL]$/.test(b.name)||b.name.endsWith(side))).map(b=>b.i);
  }

  function constrain(data) {
    const joints=Uint8Array.from(atob(data.joints),c=>c.charCodeAt(0));
    const weights=Uint8Array.from(atob(data.weights),c=>c.charCodeAt(0));
    const positions=new Int16Array(Uint8Array.from(atob(data.positions),c=>c.charCodeAt(0)).buffer);
    const triangles=new Uint32Array(Uint8Array.from(atob(data.triangles),c=>c.charCodeAt(0)).buffer);
    let correctedVertices=0, correctedInfluences=0;
    for (const mesh of data.meshes||[]) {
      if(mesh.kind!=='muscle') continue;
      const allowed=allowedBones(mesh,data.bones),valid=new Set(allowed);
      for(let i=mesh.first;i<mesh.first+mesh.count;i++) {
        let changed=false;
        for(let k=0;k<4;k++) {
          const slot=i*4+k;
          if(!weights[slot]||valid.has(joints[slot])) continue;
          // Keep the original weight; redirect only anatomically unrelated influences.
          // Nearest allowed rig segment is a rendering approximation, not a new insertion.
          const p=[positions[i*3]/1000,positions[i*3+1]/1000,positions[i*3+2]/1000];
          let nearest=allowed[0],distance=Infinity;
          for(const bone of allowed) {
            const a=data.bones[bone][2];
            const child=data.bones.find(b=>b[1]===bone);
            const b=child?.[2]||a, d=b.map((v,n)=>v-a[n]);
            const den=d.reduce((s,v)=>s+v*v,0);
            const t=den?Math.max(0,Math.min(1,p.reduce((s,v,n)=>s+(v-a[n])*d[n],0)/den)):0;
            const dist=p.reduce((s,v,n)=>s+(v-a[n]-t*d[n])**2,0);
            if(dist<distance){distance=dist;nearest=bone;}
          }
          joints[slot]=nearest;changed=true;correctedInfluences++;
        }
        if(changed)correctedVertices++;
      }
      // The old nearest-two assignment can switch abruptly across neighbouring
      // surface vertices. Diffuse the valid weights over the actual mesh graph,
      // independently per source muscle, so no triangle bridges two rig poses.
      const support=[...new Set(Array.from({length:mesh.count*4},(_,k)=>joints[mesh.first*4+k]).filter((_,k)=>weights[mesh.first*4+k]>0))];
      const slots=new Map(support.map((bone,k)=>[bone,k])),stride=support.length;
      const neighbours=Array.from({length:mesh.count},()=>new Set());
      for(let t=mesh.triangleFirst;t<mesh.triangleFirst+mesh.triangleCount;t+=3){
        const a=triangles[t]-mesh.first,b=triangles[t+1]-mesh.first,c=triangles[t+2]-mesh.first;
        for(const [u,v] of [[a,b],[b,c],[c,a]]){neighbours[u].add(v);neighbours[v].add(u);}
      }
      let field=new Float32Array(mesh.count*stride),next=new Float32Array(field.length);
      for(let i=0;i<mesh.count;i++)for(let k=0;k<4;k++)if(weights[(mesh.first+i)*4+k])field[i*stride+slots.get(joints[(mesh.first+i)*4+k])]+=weights[(mesh.first+i)*4+k]/255;
      for(let pass=0;pass<40;pass++){
        for(let i=0;i<mesh.count;i++)for(let k=0;k<stride;k++){
          let sum=0;for(const j of neighbours[i])sum+=field[j*stride+k];
          next[i*stride+k]=neighbours[i].size?.4*field[i*stride+k]+.6*sum/neighbours[i].size:field[i*stride+k];
        }
        [field,next]=[next,field];
      }
      for(let i=0;i<mesh.count;i++){
        const order=support.map((bone,k)=>({bone,value:field[i*stride+k]})).sort((a,b)=>b.value-a.value).slice(0,4);
        const total=order.reduce((s,b)=>s+b.value,0)||1;let used=0;
        for(let k=0;k<4;k++){const slot=(mesh.first+i)*4+k;joints[slot]=order[k]?.bone||0;weights[slot]=order[k]?Math.floor(order[k].value/total*255):0;used+=weights[slot];}
        weights[(mesh.first+i)*4]+=255-used;
      }
    }
    return {joints,weights,correctedVertices,correctedInfluences};
  }

  function create(T,body,geometry,meshes=[]) {
    const rest=geometry.attributes.position.array.slice();
    const restNormals=geometry.attributes.normal.array.slice();
    const joints=geometry.attributes.skinIndex.array,weights=geometry.attributes.skinWeight.array;
    const transforms=new Float64Array(body.skeleton.bones.length*8);
    const sheet=new Uint8Array(rest.length/3);
    // Broad thoracoscapular/shoulder sheets need near-linear translation to
    // avoid the spherical bulge introduced by pure dual-quaternion blending.
    for(const mesh of meshes)if(mesh.kind==='muscle'&&/Pectoralis|Latissimus|Trapezius|Serratus|Rhomboideus|Deltoideus|Teres|Subscapularis|Supraspinatus|Infraspinatus/.test(mesh.key))sheet.fill(1,mesh.first,mesh.first+mesh.count);
    const matrix=new T.Matrix4(),rotation=new T.Quaternion();
    function update() {
      body.skeleton.update();
      const matrices=body.skeleton.boneMatrices;
      for(let b=0;b<body.skeleton.bones.length;b++) {
        matrix.fromArray(matrices,b*16);rotation.setFromRotationMatrix(matrix).normalize();
        const {x,y,z,w}=rotation,tx=matrix.elements[12],ty=matrix.elements[13],tz=matrix.elements[14],n=b*8;
        transforms.set([x,y,z,w,.5*(tx*w+ty*z-tz*y),.5*(-tx*z+ty*w+tz*x),.5*(tx*y-ty*x+tz*w),-.5*(tx*x+ty*y+tz*z)],n);
      }
      const posed=geometry.attributes.position.array,normals=geometry.attributes.normal.array;
      for(let i=0;i<rest.length/3;i++) {
        const j=i*4,first=joints[j]*8;
        let x=0,y=0,z=0,w=0,dx=0,dy=0,dz=0,dw=0;
        for(let k=0;k<4;k++) {
          if(!weights[j+k])continue;
          const n=joints[j+k]*8;
          const sign=transforms[first]*transforms[n]+transforms[first+1]*transforms[n+1]+transforms[first+2]*transforms[n+2]+transforms[first+3]*transforms[n+3]<0?-1:1;
          const a=weights[j+k]/255*sign;
          x+=a*transforms[n];y+=a*transforms[n+1];z+=a*transforms[n+2];w+=a*transforms[n+3];
          dx+=a*transforms[n+4];dy+=a*transforms[n+5];dz+=a*transforms[n+6];dw+=a*transforms[n+7];
        }
        const length=Math.hypot(x,y,z,w)||1;
        x/=length;y/=length;z/=length;w/=length;dx/=length;dy/=length;dz/=length;dw/=length;
        const tx=2*(-dw*x+dx*w-dy*z+dz*y),ty=2*(-dw*y+dx*z+dy*w-dz*x),tz=2*(-dw*z-dx*y+dy*x+dz*w);
        const offset=i*3;
        const rotate=(input,out,translate)=>{
          const px=input[offset],py=input[offset+1],pz=input[offset+2];
          const ax=2*(y*pz-z*py),ay=2*(z*px-x*pz),az=2*(x*py-y*px);
          out[offset]=px+w*ax+y*az-z*ay+(translate?tx:0);
          out[offset+1]=py+w*ay+z*ax-x*az+(translate?ty:0);
          out[offset+2]=pz+w*az+x*ay-y*ax+(translate?tz:0);
        };
        rotate(rest,posed,true);rotate(restNormals,normals,false);
        if(sheet[i]){
          let lx=0,ly=0,lz=0;const px=rest[offset],py=rest[offset+1],pz=rest[offset+2];
          for(let k=0;k<4;k++)if(weights[j+k]){const n=joints[j+k]*16,a=weights[j+k]/255;lx+=a*(matrices[n]*px+matrices[n+4]*py+matrices[n+8]*pz+matrices[n+12]);ly+=a*(matrices[n+1]*px+matrices[n+5]*py+matrices[n+9]*pz+matrices[n+13]);lz+=a*(matrices[n+2]*px+matrices[n+6]*py+matrices[n+10]*pz+matrices[n+14]);}
          posed[offset]=.15*posed[offset]+.85*lx;posed[offset+1]=.15*posed[offset+1]+.85*ly;posed[offset+2]=.15*posed[offset+2]+.85*lz;
        }
      }
      geometry.attributes.position.needsUpdate=true;geometry.attributes.normal.needsUpdate=true;
      geometry.computeBoundingSphere();geometry.computeBoundingBox();
    }
    return {update};
  }
  window.rbMotionSkinning={allowedBones,constrain,create};
})();
