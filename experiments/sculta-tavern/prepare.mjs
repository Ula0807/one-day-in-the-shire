import fs from 'node:fs'
import * as T from 'three'
// Node 24 supports erasable TypeScript outside node_modules.
fs.mkdirSync('temp', {recursive:true})
for (const name of ['GrassLayer','coverage','surfaceSampler','shaders','utils','types','defaults','bladeWidth','density','seedStreams']) {
  const code=fs.readFileSync('node_modules/grass/src/grass/'+name+'.ts','utf8')
  fs.writeFileSync('temp/'+name+'.ts',code.replace(/from '(\.\/\w+)'/g,"from '$1.ts'"))
}
fs.copyFileSync('node_modules/flower/floraison-ui/src/lib/presets.ts','temp/presets.ts')
const {GrassLayer}=await import('./temp/GrassLayer.ts')
const {presets}=await import('./temp/presets.ts')
const save=(name,data)=>fs.writeFileSync(name+'.json',JSON.stringify(data))
save('blossoms',Object.fromEntries(Object.values(presets).map(({name,params})=>[name,params])))
console.log(Object.keys(presets))
// Texture images aren't needed for branch positions or leaf anchors.
T.TextureLoader.prototype.load=()=>new T.Texture()
const {Tree}=await import('./node_modules/ez/build/ez-tree.es.js')
for (const [i,preset] of ['Oak Medium','Ash Medium','Oak Large','Ash Large'].entries()){
  const tree=new Tree()
  tree.loadPreset(preset)
  tree.options.seed=[129,705,382,471][i]
  tree.options.bark.textured=false
  tree.options.leaves.billboard='single'
  tree.options.leaves.count=14
  tree.options.branch.start[1]=i===0 ? .50 : .39
  tree.options.branch.children[0]=9
  tree.generate()
  const wood=tree.branchesMesh.geometry,leaves=tree.leavesMesh.geometry
  wood.computeBoundingBox()
  console.log(preset,wood.boundingBox,leaves.attributes.position.count/4)
  save('tree'+i,{v:[...wood.attributes.position.array],f:[...wood.index.array],l:[...leaves.attributes.position.array]})
}
const plane=new T.PlaneGeometry(16,12).rotateX(-Math.PI/2)
const layer=new GrassLayer({surface:new T.Mesh(plane),density:510,seed:217,blade:{segments:3,minWidth:.005,maxWidth:.017,minHeight:.083,maxHeight:.29,lean:.06}})
const mesh=layer.children[0]
console.log(mesh.count,mesh.geometry.attributes.position.array)
fs.writeFileSync('grass.bin',Buffer.from(mesh.instanceMatrix.array.buffer))
save('blade',{v:[...mesh.geometry.attributes.position.array],f:[...mesh.geometry.index.array]})
