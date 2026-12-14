import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {height} from './terrain.js'
import {harvest} from './play.js'

// Bake little sculpted parts into one coloured mesh per moving joint.
const ball=new T.SphereGeometry(1,9,7)
const tiny=new T.SphereGeometry(1,6,4)
const box=new T.BoxGeometry(2,2,2)
const pipe=new T.CylinderGeometry(.8,1,2,10)
const cloth=new T.MeshLambertMaterial({vertexColors:true})
export function sculpt(root,x=0,y=0,z=0,base=ball){
 const joint=new T.Group()
 root.add(joint)
 joint.position.set(x,y,z)
 const parts=[]
 function add(c,x,y,z,w,h=w,d=w,rx=0,rz=0,shape=base){
   const geo=shape.clone().scale(w,h,d).rotateX(rx).rotateZ(rz).translate(x,y,z)
   const colors=new Float32Array(geo.attributes.position.count*3)
   const color=new T.Color(c)
   for(let i=0;i<colors.length;i+=3)color.toArray(colors,i)
   geo.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(geo)
 }
 add.cylinder=(...args)=>add(...args,pipe)
 add.block=(...args)=>add(...args,box)
 add.done=()=>{
   joint.add(new T.Mesh(mergeGeometries(parts),cloth))
   return joint
 }
 return add
}
function collectible(kind){
 const root=new T.Group(),m=sculpt(root,0,0,0,kind==='apple'||kind==='mushroom'?ball:tiny)
 if(kind==='apple'){
  m(0xd13316,0,.135,0,.153,.143,.148)
  m(0x773915,0,.277,0,.014,.074,.013,0,.24)
  m(0x73962d,.065,.313,0,.097,.022,.048,0,.31)
 }else if(kind==='mushroom'){
  m(0xffe6be,0,.131,0,.083,.162,.083)
  m(0xb24b21,0,.26,0,.193,.111,.193)
  m(0xffdaa4,0,.208,0,.166,.064,.166)
 }else{
   const count=kind==='lavender'?5:3
   for(let i=0;i<count;i++){
    const a=2.4*i,x=.105*Math.cos(a),z=.105*Math.sin(a),h=.41+.092*Math.cos(a)
    m(0x598339,x,h/2,z,.012,h*.54,.013)
    m(0x6a9c35,x+.03,.17,z,.036,.13,.019,0,-.8)
    if(kind==='lavender'){
      for(let j=0;j<5;j++)m(j%2?0x8760cf:0xb38af5,x+.016*Math.cos(j*3),h+.04*j,z,.037,.048,.042)
    }else{
      const poppy=kind==='poppy',n=poppy?5:10
      for(let j=0;j<n;j++){
        const t=j*2*Math.PI/n
        m(poppy?0xf24124:0xfffcee,x+.064*Math.sin(t),h+.028*Math.cos(t),z+.056*Math.cos(t),poppy?.062:.033,poppy?.046:.022,poppy?.058:.036)
      }
      m(poppy?0x502618:0xffbb1d,x,h+.013,z,.047,.034,.048)
    }
   }
 }
 return m.done().children[0].geometry
}
export function gatherings(scene){
 const groups=[]
 for(const kind of new Set(harvest.map(o=>o.kind))){
  const entries=harvest.filter(o=>o.kind===kind)
  const mesh=new T.InstancedMesh(collectible(kind),cloth,entries.length)
  mesh.name='harvest-'+kind
  scene.add(mesh)
  groups.push({mesh,entries})
 }
 const starGeometry=new T.OctahedronGeometry(1)
 const stars=new T.InstancedMesh(starGeometry,new T.MeshBasicMaterial({color:0xffeb9c}),harvest.length)
 stars.frustumCulled=false;scene.add(stars)
 const matrix=new T.Matrix4()
 return function update(save,p,time){
  let j=0
  for(const {mesh,entries} of groups){
   let i=0
   for(const obj of entries){
    const {x,z,kind}=obj
    if(save.until[obj.id]>time||(p.x-x)**2+(p.z-z)**2>13**2)continue
    const y=height(x,z)
    mesh.setMatrixAt(i++,matrix.makeTranslation(x,y,z))
    const s=.032+.013*Math.sin(time*.003+x)
    stars.setMatrixAt(j++,matrix.makeScale(s,s*2,s).setPosition(x,y+(kind==='apple'||kind==='mushroom'?.56:.85),z))
   }
   mesh.count=i;mesh.instanceMatrix.needsUpdate=true
   mesh.frustumCulled=false
  }
  stars.count=j;stars.instanceMatrix.needsUpdate=true
 }
}
