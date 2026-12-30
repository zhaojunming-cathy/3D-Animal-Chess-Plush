import * as T from 'three'
import {
  pi,
  TAU,
  sin,
  cos,
  vec,
  mesh,
  add,
  group,
  mat,
  oval,
  flat,
  clamp,
  lerp,
  phase,
  step,
  bell,
  gate,
  arc,
  wobble,
  turn,
  tube,
  gold,
  rand,
  grid,
} from './math.js'
import {collect} from './table.js'
function batch(a){ const o=[];collect(a,(g,m)=>o.push([g,m]));a.clear();for(const [g,m] of o)mesh(a,g,m,0,0,0,false,false) }
// A small swallowtail made of bevelled enamel plates. Two separate wings hinge along its thorax.
export function butterfly(scene) {
  const root = group(scene),
    wings = []
  const body = mat(0x513023),
    aqua = mat(0x5de5cc, { roughness: 0.24, emissive: 0x138b90, emissiveIntensity: 0.27 }),
    blue = mat(0x127875, { roughness: 0.35, metalness: 0.31 }),
    pearl = mat(0xffec9b, { emissive: 0xffde63, emissiveIntensity: 0.45 })
  oval(root, body, [0, 0, 0], [0.035, 0.154, 0.034], false)
  oval(root, gold, [0, 0.129, 0.01], [0.05, 0.054, 0.047], false)
  for (const s of [-1, 1]) {
    const wing = group(root)
    const front = new T.Shape()
    front.moveTo(0.011, 0.049)
    front.bezierCurveTo(0.136, 0.32, 0.457, 0.399, 0.439, 0.267)
    front.bezierCurveTo(0.419, 0.089, 0.345, -0.048, 0.064, -0.071)
    front.quadraticCurveTo(0.012, -0.051, 0.011, 0.049)
    const rear = new T.Shape()
    rear.moveTo(0.031, -0.019)
    rear.bezierCurveTo(0.174, 0.022, 0.401, -0.061, 0.276, -0.209)
    rear.quadraticCurveTo(0.227, -0.246, 0.159, -0.316)
    rear.quadraticCurveTo(0.161, -0.238, 0.097, -0.218)
    rear.quadraticCurveTo(0.029, -0.147, 0.031, -0.019)
    for (const [i, shape] of [rear, front].entries()) {
      const geo = new T.ExtrudeGeometry(shape, {
        depth: 0.016,
        bevelSize: 0.007,
        bevelThickness: 0.006,
        bevelSegments: 2,
        curveSegments: 13,
      })
      const edge = mesh(wing, geo, blue, 0, 0, -0.01 + i * 0.018, false)
      const inset = mesh(wing, geo, aqua, 0, 0, 0.005 + i * 0.018, false)
      inset.scale.set(0.843, 0.835, 0.936)
      if (i) {
        for (const [x, y, rx, ry, rot] of [
          [0.226, 0.18, 0.031, 0.134, -0.97],
          [0.219, 0.067, 0.026, 0.096, -1.22],
        ]) {
          const p = oval(wing, pearl, [x, y, 0.048], [rx, ry, 0.008], false)
          p.rotation.z = rot
        }
        tube(
          wing,
          gold,
          [
            [0.013, 0.013, 0.049],
            [0.147, 0.108, 0.049],
            [0.263, 0.153, 0.049],
            [0.382, 0.182, 0.042],
          ],
          0.008,
          15,
          false,
          6,
          false
        )
        for (const [x, y] of [
          [0.398, 0.259],
          [0.369, 0.107],
          [0.324, 0.042],
        ])
          oval(wing, pearl, [x, y, 0.044], [0.016, 0.016, 0.012], false)
      } else {
        oval(wing, blue, [0.166, -0.12, 0.027], [0.058, 0.062, 0.009], false)
        oval(wing, pearl, [0.166, -0.12, 0.037], [0.034, 0.033, 0.009], false)
      }
    }
    batch(wing)
    wing.scale.x = s
    wings.push({ wing, s })
    tube(
      root,
      body,
      [
        [0, 0.13, 0],
        [s * 0.035, 0.2, 0.025],
        [s * 0.104, 0.247, 0.045],
      ],
      0.006,
      12,
      false,
      5,
      false
    )
    oval(root, gold, [s * 0.104, 0.247, 0.045], [0.014, 0.014, 0.015], false)
  }
  root.visible = false
  return {
    root,
    draw(t, p, s, bank, land) {
      root.visible = s > 0.001
      root.position.copy(p)
      root.scale.setScalar(s)
      root.rotation.set(-0.24 + 0.12 * cos(9 * t) - land * 0.18, 0.18 * cos(10 * t), bank, 'ZXY')
      for (let v of wings)
        v.wing.rotation.y =
          -v.s * ((0.552 + 0.57 * cos(t * 34.4)) * (1 - land) + land * (0.66 + 0.3 * cos(17 * t)))
    },
  }
}
export function flight(t,nose) {
    const c = nose(),
      stop = gate(t, 1.23, 1.63, 2.214, 2.491)
    if (t < 1.697) {
      const f = phase(t, 0.036, 1.644)
      return vec(
        -5.35 + (c.x + 5.35) * (1 - (1 - f) ** 1.42),
        lerp(3.79, c.y, f) + (0.76 + 0.31 * cos(10.6 * f)) * sin(pi * f) + 0.23 * sin(11 * f) * (1 - f),
        lerp(1.63, c.z, f) + 0.48 * sin(pi * f)
      ).lerp(c, stop)
    }
    if (t < 2.239) return c
    if (t < 3.39) {
      let f = phase(t, 2.251, 3.39)
      return vec(
        lerp(c.x, -0.671, step(f, 0, 1)) + 0.466 * sin(f * pi * 2),
        lerp(c.y, 4.265, step(f, 0, 0.897)) + 0.49 * sin(pi * f) + 0.22 * sin(f * 7),
        lerp(c.z, 1.03, f) + 0.38 * sin(f * TAU)
      )
    }
    const f = phase(t, 3.39, 5.03)
    return vec(
      -0.671 - 4.92 * f + 0.314 * sin(f * TAU),
      4.265 + 0.52 * sin(f * 2 * pi) - 0.591 * f + 0.218 * sin(11.5 * f),
      1.03 - 0.91 * f
    )
  }
