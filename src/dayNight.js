import * as T from 'three'
import { dayStage } from './story.js'
import { light } from './light.js'
import { nightLights, warmGlow } from './nightLights.js'

// All colours are authored in sRGB and blended in linear light.
const profiles = [
  // Morning
  {
    horizon: 0xfff2d8,
    zenith: 0x79b9f1,
    cloudBase: 0xd9e4ed,
    cloudTop: 0xfff9e3,
    sun: 0xffdfa1,
    direct: 3.05,
    fill: 0xfffaff,
    ground: 0xf9d1a2,
    ambient: 1.08,
    fog: 0xc4d8e2,
    density: 0.025,
    water: 0xfff6e8,
    glass: 0xffffff,
    lamps: 0,
    birds: 1,
    sunset: 0,
    night: 0,
  },
  // Late morning
  {
    horizon: 0xeff4ee,
    zenith: 0x64b2f3,
    cloudBase: 0xdbe5ed,
    cloudTop: 0xfffbea,
    sun: 0xffeac4,
    direct: 2.55,
    fill: 0xf5f9ff,
    ground: 0xf3d1a0,
    ambient: 1.08,
    fog: 0xd4e6ec,
    density: 0.022,
    water: 0xffffff,
    glass: 0xffffff,
    lamps: 0,
    birds: 1,
    sunset: 0,
    night: 0,
  },
  // Noon
  {
    horizon: 0xd5ecfc,
    zenith: 0x439bed,
    cloudBase: 0xd0deed,
    cloudTop: 0xfffefa,
    sun: 0xfff3dc,
    direct: 2.57,
    fill: 0xeaf5ff,
    ground: 0xf3d3a9,
    ambient: 1.23,
    fog: 0xc2def4,
    density: 0.019,
    water: 0xf4faff,
    glass: 0xffffff,
    lamps: 0,
    birds: 1,
    sunset: 0,
    night: 0,
  },
  // Afternoon
  {
    horizon: 0xffead1,
    zenith: 0x619cdb,
    cloudBase: 0xd4cfde,
    cloudTop: 0xfff0d7,
    sun: 0xffd69a,
    direct: 2.46,
    fill: 0xf6f2ff,
    ground: 0xf6bd8b,
    ambient: 1.18,
    fog: 0xebdfd2,
    density: 0.021,
    water: 0xffeed9,
    glass: 0xfff6e8,
    lamps: 0,
    birds: 0.94,
    sunset: 0,
    night: 0,
  },
  // Preparing the feast
  {
    horizon: 0xffb66b,
    zenith: 0x986eb4,
    cloudBase: 0xe88185,
    cloudTop: 0xffc7a2,
    sun: 0xffa451,
    direct: 2.32,
    fill: 0xffd3cf,
    ground: 0xf19c70,
    ambient: 1.01,
    fog: 0xffb68d,
    density: 0.026,
    water: 0xffb796,
    glass: 0xffad83,
    lamps: 0.63,
    birds: 0.48,
    sunset: 1,
    night: 0,
  },
  // The lanterns are lit and guests are arriving
  {
    horizon: 0xfa917c,
    zenith: 0x303269,
    cloudBase: 0x75538b,
    cloudTop: 0xd88195,
    sun: 0xff9666,
    direct: 0.95,
    fill: 0xabb4fa,
    ground: 0xcd8eaa,
    ambient: 1.03,
    fog: 0xaa839e,
    density: 0.027,
    water: 0xc595c7,
    glass: 0xdb8296,
    lamps: 0.94,
    birds: 0.13,
    sunset: 0.08,
    night: 0.12,
  },
  // Permanent starry night
  {
    horizon: 0x435f99,
    zenith: 0x071334,
    cloudBase: 0x283464,
    cloudTop: 0x435483,
    sun: 0x98baff,
    direct: 1.05,
    fill: 0xa8c1ff,
    ground: 0xb69bc9,
    ambient: 1.08,
    fog: 0x304673,
    density: 0.029,
    water: 0x587abe,
    glass: 0x6481ca,
    lamps: 1,
    birds: 0,
    sunset: 0,
    night: 1,
  },
]
const colors = [
  'horizon',
  'zenith',
  'cloudBase',
  'cloudTop',
  'sun',
  'fill',
  'ground',
  'fog',
  'water',
  'glass',
]
for (const profile of profiles)
  for (const key of colors) profile[key] = new T.Color(profile[key])

// Only a new story milestone moves the target. An interrupted fade continues
// from the current appearance, including when several goals are met quickly.
export function progression(story) {
  let target = dayStage(story),
    start = target,
    level = target,
    elapsed = 20
  return (dt, outside) => {
    const next = dayStage(story)
    if (next !== target) {
      start = level
      target = next
      elapsed = 0
    }
    // The final speech happens indoors. Even an immediate exit reveals night.
    if (outside && target === 6) elapsed = 20
    elapsed = Math.min(20, elapsed + dt)
    level = T.MathUtils.lerp(
      start,
      target,
      T.MathUtils.smoothstep(elapsed, 0, 20),
    )
    return level
  }
}

export function dayNight(scene, story) {
  const { sun, fill, skyColors: sky } = light(scene)
  const windows = scene.getObjectByName('pane')
  const lanterns = scene.getObjectByName('lantern')
  const water = scene.getObjectByName('pond').material.uniforms.reflection.value
  const glow = warmGlow(scene, windows, lanterns)
  const sparks = nightLights(scene)
  const advance = progression(story)
  let previous, activeRoom, birds
  function update(dt, room) {
    const value = advance(dt, !room)
    if (value === previous && activeRoom === room) return
    previous = value
    activeRoom = room
    const index = Math.min(Math.floor(value), profiles.length - 2)
    const a = profiles[index],
      b = profiles[index + 1],
      t = value - index
    const mix = (key) => T.MathUtils.lerp(a[key], b[key], t)
    const color = (out, key) => out.lerpColors(a[key], b[key], t)
    for (const key of ['horizon', 'zenith', 'cloudBase', 'cloudTop'])
      color(sky[key].value, key)
    sky.sunset.value = mix('sunset')
    sky.night.value = mix('night')
    color(scene.fog.color, 'fog')
    scene.fog.density = mix('density')
    // Keep the baked shadow direction stable on low-power devices.
    color(sun.color, 'sun')
    sun.intensity = mix('direct')
    color(fill.color, 'fill')
    color(fill.groundColor, 'ground')
    fill.intensity = mix('ambient')
    color(water, 'water')
    if (room) color(room.scene.getObjectByName('glass').material.color, 'glass')
    const power = mix('lamps')
    lanterns.material.emissiveIntensity = power * 1.6
    windows.material.emissive.setRGB(power * 0.99, power * 0.39, power * 0.063)
    glow(power)
    sparks(sky.night.value)
    birds = mix('birds')
  }
  update(0)
  return {
    sun,
    update,
    get birds() {
      // Door audio runs before the first outdoor frame after the feast.
      return dayStage(story) === 6 ? 0 : birds
    },
  }
}
