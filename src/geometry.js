import * as T from 'three'
const shapes = {
  ball: new T.SphereGeometry(1, 12, 9),
  leaf: new T.IcosahedronGeometry(1, 1),
  bud: new T.IcosahedronGeometry(1, 0),
  box: new T.BoxGeometry(),
  log: new T.CylinderGeometry(0.85, 1, 1, 9),
  post: new T.CylinderGeometry(1, 1, 1, 16),
  ring: new T.TorusGeometry(1, 0.095, 6, 36),
  turf: new T.SphereGeometry(1, 32, 12, Math.PI, Math.PI, 0, Math.PI / 2),
  arch: new T.TorusGeometry(1, 0.09, 7, 32, Math.PI),
  disc: new T.CircleGeometry(1, 40),
}
const blade = new T.BufferGeometry()
blade.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [-1, 0, 0, 1, 0, 0, 0.4, 1, 0.25, 0, 0, 1, 0, 0, -1, -0.4, 0.85, -0.35],
    3,
  ),
)
blade.computeVertexNormals()
shapes.grass = blade
export const V = T.Vector3
export function builder(scene) {
  let seed = 718
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const batches = new Map(),
    dummy = new T.Object3D()
  let basis = new T.Matrix4()
  function frame(x = 0, y = 0, z = 0, a = 0) {
    basis.makeRotationY(a).setPosition(x, y, z)
  }
  function put(shape, col, x, y, z, w, h = w, d = w, ax = 0, ay = 0, az = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    if (ax.isQuaternion) dummy.quaternion.copy(ax)
    else dummy.rotation.set(ax, ay, az, 'YXZ')
    dummy.updateMatrix()
    // Group foliage spatially so offscreen trees can be culled together.
    if (shape === 'leaf') shape += ':' + Math.floor(x/12) + ':' + Math.floor(z/12)
    if (!batches.has(shape)) batches.set(shape, [])
    batches
      .get(shape)
      .push([dummy.matrix.clone().premultiply(basis), new T.Color(col)])
  }
  function stick(col, start, end, r, type = 'log') {
    const a = new V(...start),
      b = new V(...end),
      mid = a.clone().lerp(b, 0.5)
    put(
      type,
      col,
      ...mid,
      r,
      a.distanceTo(b),
      r,
      new T.Quaternion().setFromUnitVectors(
        new V(0, 1, 0),
        b.sub(a).normalize(),
      ),
    )
  }
  function finish() {
    const mat = new T.MeshLambertMaterial()
    for (const [key, items] of batches) {
      const [shape, cx, cz] = key.split(':')
      const geo = shapes[shape],
        detail = ['grass', 'bud'].includes(key)
      const mesh = new T.InstancedMesh(
        geo,
        detail ? new T.MeshLambertMaterial({ side: T.DoubleSide }) : mat,
        items.length,
      )
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, c)
      })
      mesh.castShadow = !detail
      mesh.receiveShadow = true
      mesh.name = key
      if (shape === 'leaf') {
        const lod = new T.LOD()
        lod.position.set((Number(cx)+.5)*12,2,(Number(cz)+.5)*12)
        mesh.position.copy(lod.position).negate()
        const distant = new T.InstancedMesh(shapes.bud, mat, items.length)
        distant.instanceMatrix = mesh.instanceMatrix
        distant.instanceColor = mesh.instanceColor
        distant.position.copy(mesh.position)
        distant.castShadow = distant.receiveShadow = true
        lod.addLevel(mesh,0)
        lod.addLevel(distant,18,.1)
        scene.add(lod)
      } else scene.add(mesh)
    }
    batches.clear()
  }
  return { rand, pick, put, frame, stick, finish }
}
