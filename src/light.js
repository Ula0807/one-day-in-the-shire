import * as T from 'three'
export function light(scene) {
  scene.background = new T.Color(0x82c9ef)
  scene.fog = new T.FogExp2(0xc8e3e6, 0.028)
  scene.add(new T.HemisphereLight(0xfff9ea, 0xffdcb9, 1.44))
  const sun = new T.DirectionalLight(0xffefd0, 2.04)
  sun.position.set(-20, 32, 14)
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
  return sun
}
