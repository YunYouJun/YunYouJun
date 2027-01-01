import type { Models } from './models'
import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, MeshPhongMaterial, Path, Shape } from 'three'

type Point = [number, number]
const gold = '#f6c371'
const edge = '#26416b'
const blue = '#259bff'

// Work in a 100-unit square, with +Z facing away from the hair.
export function makePinwork(m: Models) {
  const glaze = new MeshPhongMaterial({ vertexColors: true, specular: '#ffffff', shininess: 84 })
  // Cloisonne enamel lighting: keeps white/sky-blue facets luminous and glossy
  // even when Xiaoyun's temple socket turns away from the directional sun.
  glaze.customProgramCacheKey = () => 'pinwork-enamel-glaze-v1'
  glaze.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      vec3 vPinN = normalize( normal );
      vec3 vPinV = normalize( vViewPosition );
      vec3 enamelKey = normalize( vec3( 0.32, 0.72, 0.62 ) );
      float enamelWrap = dot( vPinN, enamelKey ) * 0.42 + 0.58;
      reflectedLight.directDiffuse += diffuseColor.rgb * ( 0.44 * enamelWrap ) * vec3( 0.96, 0.99, 1.04 );
      vec3 enamelH = normalize( enamelKey + vPinV );
      float glazeSpec = pow( max( dot( vPinN, enamelH ), 0.0 ), 42.0 ) * 0.44;
      float enamelRim = pow( 1.0 - max( dot( vPinN, vPinV ), 0.0 ), 2.8 ) * 0.20;
      reflectedLight.directSpecular += vec3( 0.95, 0.98, 1.0 ) * ( glazeSpec + enamelRim );`,
    )
  }

  function finish(pin: Group) {
    const mesh = m.batch(pin)!
    mesh.material = glaze
    mesh.receiveShadow = false
    return mesh
  }

  function jewel(pin: Group, draw: (frame: Group) => void) {
    const frame = new Group()
    // A double spring arm and a round hinge peek out from under the enamel.
    m.beam(frame, edge, [-51, -24, 1], [45, -14, 1], 3.6)
    m.beam(frame, gold, [-51, -24, 3], [45, -14, 3], 2.5)
    m.beam(frame, gold, [-51, -24, 1], [43, -22, 0], 1.8)
    m.ball(frame, gold, [-51, -24, 2], [5, 5, 4])
    m.ball(frame, '#fff4ca', [-52, -23, 5], [2, 2, 1.5])
    m.ball(frame, gold, [45, -14, 2], [3.5, 3.5, 3.5])
    m.ball(frame, gold, [43, -22, 0], [1.9, 1.9, 1.9])
    draw(frame)
    const mesh = finish(frame)
    mesh.geometry.scale(0.0013, 0.0013, 0.0013)
    pin.add(mesh)
    return pin
  }

  // Rounded joins keep the metal setting continuous around each bend.
  function wire(frame: Group, points: Point[], color: string, radius = 4) {
    for (const [paint, z, r] of [[edge, 8, radius + 1.7], [color, 11, radius]] as const) {
      points.forEach(([x, y], i) => {
        if (!i || x !== points[0][0] || y !== points[0][1])
          m.ball(frame, paint, [x, y, z], [r, r, r])
        if (i)
          m.beam(frame, paint, [...points[i - 1], z], [x, y, z], r)
      })
    }
  }

  return {
    finish,
    cloud: (pin: Group) => jewel(pin, (frame) => {
      // Fluffy white-and-sky-blue enamel cloud matching yun/set.md base motif.
      const puffs: [number, number, number, number][] = [
        [-22, -6, 17, 15],
        [2, 8, 22, 19],
        [24, -5, 16, 14],
        [0, -9, 25, 12],
      ]
      for (const [x, y, rx, ry] of puffs)
        m.ball(frame, '#1f7ed8', [x, y, 7.5], [rx + 5, ry + 5, 6.5])
      for (const [x, y, rx, ry] of puffs)
        m.ball(frame, '#bfe8ff', [x, y, 10], [rx + 1.5, ry + 1.5, 6.2])
      for (const [x, y, rx, ry] of puffs)
        m.ball(frame, '#ffffff', [x, y + 1.5, 12.2], [rx - 1.2, ry - 1.2, 5.8])
      m.ball(frame, '#ffe478', [27, 16, 14.5], [5.5, 5.5, 3.2])
      m.ball(frame, '#fffbe0', [27, 16, 16.5], [3, 3, 2])
    }),
    element: (pin: Group) => jewel(pin, (frame) => {
      wire(frame, [[31, 19], [-2, 38], [-35, 19], [-35, -19], [-2, -38], [31, -19], [31, 19], [-2, 0]], blue)
      wire(frame, [[31, 2], [-2, -17]], blue)
      wire(frame, [[28, 36], [44, 36]], gold, 3)
      wire(frame, [[36, 28], [36, 44]], gold, 3)
    }),
    adv: (pin: Group) => jewel(pin, (frame) => {
      wire(frame, [[-39, -39], [-39, 33], [39, 33], [39, -24], [-21, -24], [-39, -39]], '#21d8ed')
      m.box(frame, edge, [-5, 4, 8], [31, 26, 10], 4)
      m.box(frame, blue, [-5, 4, 12], [28, 23, 9], 4)
      wire(frame, [[10, 4], [19, 10], [19, -2], [10, 4]], '#21d8ed', 3)
    }),
    valaxy: (pin: Group) => jewel(pin, (frame) => {
      for (const k of [-1, 1]) {
        wire(frame, [[k * 36, 31], [k * 9, -12]], '#7641ff', 8)
        m.ball(frame, '#5222c4', [k * 16, -24, 9], [9, 5, 4])
      }
      m.ball(frame, gold, [0, -24, 9], [15, 15, 7])
      m.ball(frame, '#923cff', [0, -24, 12], [12, 12, 9])
    }),
    cook: (pin: Group) => jewel(pin, (frame) => {
      const ivory = '#F8F3E7'
      function enamel(shape: Shape, color: string, z: number, depth: number, bevel = 0.6) {
        const geometry = new ExtrudeGeometry(shape, {
          depth,
          curveSegments: 16,
          bevelSegments: 2,
          bevelSize: bevel,
          bevelThickness: bevel,
        })
        return m.mesh(frame, geometry, color, [0, 0, z])
      }

      // Trace the rim and both ears together so the lip has no seams.
      const pot = new Shape()
      const angle = Math.asin(12 / 38)
      pot.absarc(0, 0, 38, angle, Math.PI - angle)
      pot.absarc(-37, 4, 8, Math.PI / 2, Math.PI)
      pot.absarc(-37, -4, 8, Math.PI, Math.PI * 1.5)
      pot.absarc(0, 0, 38, Math.PI + angle, Math.PI * 2 - angle)
      pot.absarc(37, -4, 8, -Math.PI / 2, 0)
      pot.absarc(37, 4, 8, 0, Math.PI / 2)
      pot.closePath()
      enamel(pot, '#066C51', 5, 2, 1).scale.set(1.1, 1.1, 1)
      enamel(pot, '#0C916B', 7, 2).scale.set(1.08, 1.08, 1)
      pot.holes.push(new Path().absarc(0, 0, 33.3, 0, Math.PI * 2, true))
      for (const x of [-39, 39]) {
        const ear = new Path()
        ear.absarc(x, 5.5, 2.8, Math.PI, 0, true)
        ear.absarc(x, -5.5, 2.8, 0, -Math.PI, true)
        pot.holes.push(ear)
      }
      enamel(pot, ivory, 9.5, 3)
      enamel(new Shape().absarc(0, 0, 29.5, 0, Math.PI * 2), ivory, 9.5, 1.5)

      const leaf = new Shape()
      leaf.moveTo(-12, -21)
      leaf.bezierCurveTo(-12, -13, -3, -13, -7.5, -6)
      leaf.bezierCurveTo(1, -5, 2, 4, -4, 7.5)
      leaf.bezierCurveTo(5, 18, -10, 29, -17, 15)
      leaf.bezierCurveTo(-24, 18, -27, 9, -23, 3.5)
      leaf.bezierCurveTo(-32, 0, -24, -8, -20, -14)
      leaf.quadraticCurveTo(-14, -23, -12, -21)
      enamel(leaf, '#458D4B', 11.5, 3)
      const vein = new Shape()
      vein.moveTo(-20.1, -15.3)
      vein.quadraticCurveTo(-19.7, -4, -13, 4)
      vein.quadraticCurveTo(-18.8, -8, -15.5, -20.5)
      vein.closePath()
      enamel(vein, ivory, 15, 0.5, 0.2)

      enamel(new Shape().absarc(13, 9, 11.2, 0, Math.PI * 2), '#E74532', 11.5, 4)
      const calyx = new Shape()
      calyx.moveTo(0, 5.2)
      calyx.bezierCurveTo(1.5, 5.2, 0.5, 1, 5.2, 0.5)
      calyx.quadraticCurveTo(6, 0, 5.2, -0.5)
      calyx.bezierCurveTo(0.5, -1, 1.5, -5.2, 0, -5.2)
      calyx.bezierCurveTo(-1.5, -5.2, -0.5, -1, -5.2, -0.5)
      calyx.quadraticCurveTo(-6, 0, -5.2, 0.5)
      calyx.bezierCurveTo(-0.5, 1, -1.5, 5.2, 0, 5.2)
      enamel(calyx, ivory, 16, 0.7, 0.2).geometry.translate(14, 11, 0)

      const egg = new Shape().absellipse(5.3, -16.2, 13.7, 9.6, 0, Math.PI * 2, false, 0.53)
      enamel(egg, '#FAA91D', 11.5, 3.5)
    }),
    plane: (pin: Group) => jewel(pin, (frame) => {
      type Fold = [number, number, number]
      const tip: Fold = [42, 33, 13.5]
      const left: Fold = [-43, 9, 12]
      const upper: Fold = [-21, -4, 19.5]
      const valley: Fold = [-20, -15, 11]
      const tail: Fold = [-19, -26, 13]
      const lower: Fold = [-8, -15, 18.5]
      const lip: Fold = [7, -30, 15.5]
      const right: Fold = [11, -34, 12]
      const outline = [tip, left, upper, valley, tail, lower, lip, right]

      const seat = new Shape()
      seat.moveTo(tip[0], tip[1])
      for (const [x, y] of outline.slice(1))
        seat.lineTo(x, y)
      seat.closePath()
      const rim = new ExtrudeGeometry(seat, {
        depth: 3,
        bevelSize: 3,
        bevelThickness: 1.5,
        bevelSegments: 3,
      })
      m.mesh(frame, rim, '#1d60ad', [0, 0, 4]).userData.ownedGeo = true

      // Gently domed enamel crowns let specular highlights glide across each wing
      // while separate facet normals keep the central origami ridges razor sharp.
      const upperCrown: Fold = [
        (tip[0] + left[0] + upper[0]) / 3,
        (tip[1] + left[1] + upper[1]) / 3,
        (tip[2] + left[2] + upper[2]) / 3 + 2.4,
      ]
      const lowerCrown: Fold = [
        (tip[0] + lower[0] + lip[0] + right[0]) / 4,
        (tip[1] + lower[1] + lip[1] + right[1]) / 4,
        (tip[2] + lower[2] + lip[2] + right[2]) / 4 + 2.0,
      ]

      function facet(color: string, ...points: Fold[]) {
        const face = new BufferGeometry()
        face.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
        face.computeVertexNormals()
        m.mesh(frame, face, color, [0, 0, 0]).userData.ownedGeo = true
      }

      // Upper pearl-white wing with subtle three-facet enamel camber.
      facet('#ffffff', tip, left, upperCrown)
      facet('#f4fbff', left, upper, upperCrown)
      facet('#e4f5ff', upper, tip, upperCrown)

      // Crisp royal-blue & sky-blue central valley crease and ice-blue tail fold.
      facet('#1c76dc', tip, upper, valley)
      facet('#3ea8ff', tip, valley, lower)
      facet('#8ed2ff', valley, tail, lower)

      // Lower snow-white / ice-blue wing with matching crowned enamel facets.
      facet('#f2f9ff', tip, lower, lowerCrown)
      facet('#e0f3ff', lower, lip, lowerCrown)
      facet('#ccebff', lip, right, lowerCrown)
      facet('#f7fcff', right, tip, lowerCrown)

      // Close the varying wing heights down to the top of the bevel.
      for (const [i, a] of outline.entries()) {
        const b = outline[(i + 1) % outline.length]
        const footA: Fold = [a[0], a[1], 8.5]
        const footB: Fold = [b[0], b[1], 8.5]
        facet('#3894e6', a, footA, footB, a, footB, b)
      }
    }),
  }
}
