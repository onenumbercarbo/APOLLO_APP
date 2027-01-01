import * as T from 'three';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const sst=(x,a,b)=>{const t=Math.min(Math.max((x-a)/(b-a),0),1);return t*t*(3-2*t)};
const basisQ=(d,p)=>{const x=d.clone().normalize(),y=p.clone().addScaledVector(x,-p.dot(x)).normalize(),z=x.clone().cross(y);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
export class Man{
 constructor(d,group){
  this.b={};this.h={};this.t={};const list=[];
  for(const x of d.bones){const b=new T.Bone();b.name=x.n;this.b[x.n]=b;list.push(b);this.h[x.n]=V(...x.h);this.t[x.n]=V(...x.t);b.userData.p=x.p}
  for(const b of list){const p=b.userData.p;if(p){this.b[p].add(b);b.position.copy(this.h[b.name]).sub(this.h[p])}else b.position.copy(this.h[b.name]);b.userData.r=b.position.clone()}
  this.root=this.b.root;group.add(this.root);this.root.updateMatrixWorld(true);
  const sk=new T.Skeleton(list);
  const mk=(o,mat)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setIndex(o.i);g.setAttribute('skinIndex',new T.Uint16BufferAttribute(o.si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(o.sw,4));g.computeVertexNormals();const m=new T.SkinnedMesh(g,mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;group.add(m);m.bind(sk,new T.Matrix4());return m};
  this.body=mk(d.body,this.cloth(1));
  this.shorts=mk(d.shorts,this.cloth());
  const sp=this.shorts.geometry.attributes.position,sn=this.shorts.geometry.attributes.normal;{const ry=new Float32Array(sp.count);for(let i=0;i<sp.count;i++)ry[i]=sp.getY(i)-Math.abs(sp.getX(i))*.28+.3;this.shorts.geometry.setAttribute('ry',new T.BufferAttribute(ry,1))}for(let i=0;i<sp.count;i++)sp.setXYZ(i,sp.getX(i)+sn.getX(i)*.07,sp.getY(i)+sn.getY(i)*.07,sp.getZ(i)+sn.getZ(i)*.07);
  this.shorts.visible=false;
  this.eyes=mk(d.eyes,new T.MeshStandardMaterial({color:0xb9bdc0,roughness:.5}));
  this.d=d;{const g=this.body.geometry,p=g.attributes.position,ry=new Float32Array(p.count);for(let i=0;i<p.count;i++)ry[i]=Math.abs(p.getX(i))<2.5&&this.armless(i,g)?p.getY(i)-Math.abs(p.getX(i))*.28+.3:9;g.setAttribute('ry',new T.BufferAttribute(ry,1))}this.cavity();
  this.rest={};for(const s of 'LR'){const S=this.h['upperarm01.'+s],E=this.h['lowerarm01.'+s],W=this.h['wrist.'+s];const ax=W.clone().sub(S).normalize();const pole=E.clone().sub(S);pole.addScaledVector(ax,-pole.dot(ax)).normalize();
   const k=this.h['finger3-1.'+s],i1=this.h['finger2-1.'+s],i4=this.h['finger5-1.'+s];const fd=k.clone().sub(W).normalize(),th=i1.clone().sub(i4).normalize();
   const H=this.h['upperleg01.'+s],K=this.h['lowerleg01.'+s],A=this.h['foot.'+s];
   this.rest[s]={S,E,W,pole,fd,th,H,K,A,l1:E.distanceTo(S),l2:W.distanceTo(E),g1:K.distanceTo(H),g2:A.distanceTo(K)}}
 }
 cloth(skin){const m=new T.MeshStandardMaterial(skin?{vertexColors:true,roughness:.62,metalness:.05}:{vertexColors:true,roughness:.95,side:T.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ry;varying float vR;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=ry;');if(skin)s.vertexShader=s.vertexShader.replace('vR=ry;','vR=ry;transformed+=normal*.06*smoothstep(-.62,-.5,ry)*(1.-smoothstep(1.95,2.07,ry));');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vR;').replace('#include <color_fragment>',`#include <color_fragment>
float aa=fwidth(vR);float sh=smoothstep(-.55-aa,-.55+aa,vR)*(1.-smoothstep(2.-aa,2.+aa,vR));float rw=clamp((vColor.r-vColor.b)/max(vColor.r,.001),0.,1.)*clamp(vColor.r*1.6,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.008,.009,.011),vec3(.55,.045,.014),rw),sh);`)};m.customProgramCacheKey=()=>skin?'skin':'cloth';return m}
 cavity(){const g=this.body.geometry,p=g.attributes.position,n=g.attributes.normal,ix=g.index.array,N=p.count,s=new Float32Array(N*3),c=new Float32Array(N),L=new Float32Array(N);
  const key=new Map();
  for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){const a=ix[i+k],b=ix[i+(k+1)%3];for(const[u,v]of[[a,b],[b,a]]){s[u*3]+=p.getX(v);s[u*3+1]+=p.getY(v);s[u*3+2]+=p.getZ(v);c[u]++;L[u]+=Math.hypot(p.getX(u)-p.getX(v),p.getY(u)-p.getY(v),p.getZ(u)-p.getZ(v))}}
  let q=new Float32Array(N);for(let i=0;i<N;i++){const l=L[i]/c[i]||1;q[i]=((s[i*3]/c[i]-p.getX(i))*n.getX(i)+(s[i*3+1]/c[i]-p.getY(i))*n.getY(i)+(s[i*3+2]/c[i]-p.getZ(i))*n.getZ(i))/l}
  for(let r=0;r<2;r++){const a=new Float32Array(N),w=new Float32Array(N);for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){const u=ix[i+k],v=ix[i+(k+1)%3];a[u]+=q[v];a[v]+=q[u];w[u]++;w[v]++}for(let i=0;i<N;i++)q[i]=.4*q[i]+.6*a[i]/w[i]}
  this.cav=q}
 paint(names){this.msk=this.mask(this.body.geometry,this.d.body.m,names);this.smk=this.mask(this.shorts.geometry,this.d.shorts.m,names);for(const o of[this.body,this.shorts])o.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(o.geometry.attributes.position.count*3),3));this.glow(1)}
 mask(g,m,names){const p=g.attributes.position,n=g.attributes.normal,N=p.count,msk=new Float32Array(N);
  for(let i=0;i<N;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);const s=x>0?'L':'R',po=this.rest[s].pole,ax=Math.abs(x);let w=0;const fr=-(nx*po.x+ny*po.y+nz*po.z);
   for(const k0 of names){const[k1,f='1']=k0.split('*');const[k,sd]=k1.split('@');let v=0;if(sd&&sd!==s)continue;
    if(k==='chest')v=m.chest[i]*sst(nz,-.1,.35)*sst(y,3.5,4.1);
    else if(k==='upchest')v=m.chest[i]*sst(nz,-.1,.35)*sst(y,4.1,5);
    else if(k==='lochest')v=m.chest[i]*sst(nz,-.1,.35)*(1-sst(y,4.9,5.6));
    else if(k==='lats')v=Math.max(m.lats[i],0)*sst(-nz,-.5,0);
    else if(k==='midback')v=sst(-nz,.1,.5)*sst(y,3.2,3.9)*(1-sst(y,6,6.5))*(1-sst(ax,1.5,2));
    else if(k==='traps')v=sst(y,5.3,6)*(1-sst(y,7,7.3))*(1-sst(ax,1.5,2.1))*sst(Math.max(-nz,ny*.9),.15,.5);
    else if(k==='delts')v=m.delts[i]*sst(ax,1.6,2);
    else if(k==='fdelts')v=m.delts[i]*sst(ax,1.6,2)*sst(nz,0,.4);
    else if(k==='rdelts')v=m.delts[i]*sst(ax,1.5,1.9)*sst(-nz,0,.4);
    else if(k==='biceps')v=m.uarm[i]*sst(fr,.05,.45);
    else if(k==='triceps')v=m.uarm[i]*sst(-fr,.0,.4);
    else if(k==='forearm')v=m.farm[i];
    else if(k==='abs')v=sst(nz,.35,.7)*sst(y,1.3,1.8)*(1-sst(y,3.9,4.4))*(1-sst(ax,.75,1.1));
    else if(k==='quads')v=m.uleg[i]*sst(nz,-.15,.3);
    else if(k==='hams')v=m.uleg[i]*sst(-nz,.0,.4);
    else if(k==='calves')v=m.lleg[i]*sst(-nz,-.2,.25);
    else if(k==='core')v=sst(nz,-.45,.1)*sst(y,1.3,1.8)*(1-sst(y,3.9,4.6))*(1-sst(ax,1.9,2.1))*(this.armless(i,g)?1:0);
    else if(k==='abd')v=sst(nx*(x>0?1:-1),.3,.7)*sst(y,-3.0,-1.8)*(1-sst(y,2,2.7))*(ax<2.6?1:0);
    else if(k==='glutes')v=m.glutes[i];
    w=Math.max(w,v*+f)}
   msk[i]=Math.min(w,1)}
  return msk}
 armless(i,g){if(!this.isArm)this.isArm=this.body.skeleton.bones.map(b=>/arm|wrist|finger|metacarpal|shoulder|clav/.test(b.name));const a=g.attributes.skinIndex,w=g.attributes.skinWeight;return!(this.isArm[a.getX(i)]&&w.getX(i)>.4)}
 glow(e){const c=this.body.geometry.attributes.color,q=this.cav,N=q.length,a=c.array;for(let i=0;i<N;i++){const d=Math.min(Math.max(1-Math.max(q[i],0)*16+Math.max(-q[i],0)*1.5,.22),1.2);const w=this.msk[i]*e,b=.34*d;a[i*3]=b+(.95*d-b)*w;a[i*3+1]=b+(.1*d-b)*w;a[i*3+2]=b*1.02+(.025*d-b)*w}c.needsUpdate=true;const c2=this.shorts.geometry.attributes.color;for(let i=0;i<this.smk.length;i++){const w=this.smk[i]*e*.9;c2.setXYZ(i,.008+.6*w,.009+.06*w,.011+.015*w)}c2.needsUpdate=true}
 reset(){for(const k in this.b){this.b[k].quaternion.identity();this.b[k].position.copy(this.b[k].userData.r)}}
 setRoot(pos,q){this.root.position.copy(pos);this.root.quaternion.copy(q||new T.Quaternion());this.up()}
 up(){this.root.updateMatrixWorld(true)}
 rot(n,x=0,y=0,z=0){this.b[n].quaternion.setFromEuler(new T.Euler(x,y,z))}
 spine(x,y=0,z=0){for(const k of['spine04','spine03','spine02','spine01'])this.rot(k,x/4,y/4,z/4)}
 neck(x){for(const k of['neck01','neck02','head'])this.rot(k,x/3)}
 wp(n){this.up();return this.b[n].getWorldPosition(V())}
 setW(n,q){const b=this.b[n];b.parent.updateWorldMatrix(true,false);b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));b.updateMatrixWorld(true)}
 ik(S,W,l1,l2,pole){const d=W.clone().sub(S);let L=Math.min(d.length(),(l1+l2)*.9995);const u=d.normalize();const a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(l1*l1-a*a,0));const p=pole.clone().addScaledVector(u,-pole.dot(u)).normalize();return{E:S.clone().addScaledVector(u,a).addScaledVector(p,h),W:S.clone().addScaledVector(u,L),p}}
 /** grip: ponto da barra; th: direcao mindinho->polegar; fd: direcao dos dedos (padrao: antebraco) */
 arm(s,grip,pole,th,{fd=null,curl=1,off=[.78,.30]}={}){const r=this.rest[s];this.up();const S=this.wp('upperarm01.'+s);let W=grip.clone(),F,pn,res;
  const palmRest=r.fd.clone().cross(r.th).multiplyScalar(s==='L'?1:-1).normalize();this.palmRest=palmRest;
  for(let k=0;k<6;k++){res=this.ik(S,W,r.l1,r.l2,pole);F=(fd||res.W.clone().sub(res.E)).clone().normalize();const t=th.clone().addScaledVector(F,-th.dot(F)).normalize();pn=F.clone().cross(t).multiplyScalar(s==='L'?1:-1).normalize();W=grip.clone().addScaledVector(F,-off[0]).addScaledVector(pn,-off[1])}
  const q=(a,ap,b,bp)=>basisQ(b,bp).multiply(basisQ(a,ap).invert());
  const full=q(r.E.clone().sub(r.S),r.pole,res.E.clone().sub(S),res.p);const tq=this.b['shoulder01.'+s].getWorldQuaternion(new T.Quaternion());
  const d0=r.E.clone().sub(r.S).normalize(),d1=res.E.clone().sub(S).normalize().applyQuaternion(tq.clone().invert());const sw=tq.clone().multiply(new T.Quaternion().setFromUnitVectors(d0,d1));
  this.setW('upperarm01.'+s,sw.slerp(full,.45));this.setW('upperarm02.'+s,full);
  const q2=q(r.W.clone().sub(r.E),r.pole,res.W.clone().sub(res.E),res.p);this.setW('lowerarm01.'+s,q2);
  const qh=q(r.fd,r.th,F,th);this.setW('lowerarm02.'+s,q2);
  // metade da torcao no antebraco
  const axis=res.W.clone().sub(res.E).normalize();const rel=qh.clone().multiply(q2.clone().invert());const pr=V(rel.x,rel.y,rel.z).dot(axis);const tw=new T.Quaternion(axis.x*pr,axis.y*pr,axis.z*pr,rel.w).normalize();if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w);
  const half=new T.Quaternion().slerp(tw,.6);this.setW('lowerarm02.'+s,half.multiply(q2));this.setW('wrist.'+s,qh);this.curl(s,curl);this.err=Math.max(this.err||0,res.W.distanceTo(W))}
 /** braco com cotovelo conhecido */
 armE(s,el,g,th,o={}){const S=this.wp('upperarm01.'+s);const m=S.clone().lerp(g,.5);const p=el.clone().sub(m).addScaledVector(o.def||V(0,-.3,-1),.06);this.arm(s,g,p,th,o)}
 legK(s,K,A,fq){const H=this.wp('upperleg01.'+s);this.leg(s,A,K.clone().sub(H.lerp(A,.5)).addScaledVector(V(0,.3,1),.03),fq)}
 curl(s,c){const r=this.rest[s],sg=s==='L'?1:-1;const ax=r.th.clone().multiplyScalar(sg*-1);
  for(let f=2;f<=5;f++)for(let j=1;j<=3;j++){const b=this.b[`finger${f}-${j}.${s}`];if(b)b.quaternion.setFromAxisAngle(ax,c*[1.05,1.45,.9][j-1])}
  const t=this.b['finger1-2.'+s];if(t)t.quaternion.setFromAxisAngle(r.fd,c*.5*sg);const t3=this.b['finger1-3.'+s];if(t3)t3.quaternion.setFromAxisAngle(r.fd,c*.5*sg)}
 /** tornozelo em A, joelho para pole, pe com orientacao fq */
 leg(s,A,pole,fq=new T.Quaternion()){const r=this.rest[s];this.up();const H=this.wp('upperleg01.'+s);const res=this.ik(H,A,r.g1,r.g2,pole);const z=V(0,0,1);const q=(a,ap,b,bp)=>basisQ(b,bp).multiply(basisQ(a,ap).invert());
  const rp=r.K.clone().sub(r.H);this.setW('upperleg01.'+s,q(rp,z,res.E.clone().sub(H),res.p));this.setW('lowerleg01.'+s,q(r.A.clone().sub(r.K),z,res.W.clone().sub(res.E),res.p));this.setW('foot.'+s,fq);this.errL=Math.max(this.errL||0,res.W.distanceTo(A))}
}
