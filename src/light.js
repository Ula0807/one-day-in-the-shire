import { sky } from './atmosphere.js'
import * as T from 'three'
export function light(scene) {
  const skyColors = sky(scene)
  scene.fog = new T.FogExp2(0xd4e6ec, 0.023)
  const fill = new T.HemisphereLight(0xf3f8ff, 0xf3d1a0, 1.23)
  scene.add(fill)
  const sun = new T.DirectionalLight(0xffedcc, 2.53)
  sun.position.set(-13, 26, 28)
  Object.assign(sun.shadow.camera, {
    left: -29,
    right: 29,
    bottom: -29,
    top: 29,
    near: 1,
    far: 90,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.034
  sun.shadow.bias = -0.00036
  scene.add(sun)
  return { sun, fill, skyColors }
}
