import type { Group, Material, Object3D, PerspectiveCamera, Texture } from 'three'
import type { Journey } from '../game/journey'
import type { FollowCamera } from './camera'
import type { PaletteUniforms } from './palette'
import type { QualityProfile } from './quality'
import type { Art } from './textures'
import {
  Color,
  DoubleSide,
  InstancedMesh,
  LessEqualDepth,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SkinnedMesh,
  SphereGeometry,
  Sprite,
  Object3D as Transform,
  Vector2,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { smooth, start, viewDirection } from '../game/level'
import { randomSource } from './models'
import { paintShader } from './palette'
import { desktopQuality } from './quality'

export function disposeWorld(root: Group, art: Art) {
  const materials = new Set<Material>()
  root.traverse((object) => {
    if (object instanceof Sprite)
      materials.add(object.material)
    if (object instanceof Mesh) {
      object.geometry.dispose()
      if (object instanceof InstancedMesh)
        object.dispose()
      if (object instanceof SkinnedMesh)
        object.skeleton.dispose()
      for (const material of [object.material].flat())
        materials.add(material)
      const extras = object.userData.extraMaterials as Material[] | undefined
      if (extras) {
        for (const extra of extras)
          materials.add(extra)
      }
    }
  })
  materials.forEach(m => m.dispose())
  Object.values(art).forEach(t => t.dispose())
}

function tile(index: number, count: number, bottom = 0, top = 1) {
  const geometry = new PlaneGeometry()
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (index + 0.004 + 0.992 * uv.getX(i)) / count, bottom + uv.getY(i) * (top - bottom))
  return geometry
}

export function pickup(art: Art, parent: Object3D, index: number, size: number) {
  // The star, its halo and its orbiting flecks share this parent.
  if (index === 0)
    parent.userData.keepColor = true
  const obj = new Mesh(tile(index, 3), new MeshBasicMaterial({
    map: art.items,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
  }))
  obj.scale.setScalar(size)
  obj.renderOrder = 3
  parent.add(obj)
  return obj
}

const skyPaint = `
  ${paintShader}
  vec3 washSky(vec3 color, vec3 p) {
    if (uReveal <= 0.0 || uBurst >= 1.0) return color;
    float light = dot(color, vec3(0.299, 0.587, 0.114));
    vec3 silver = vec3(0.055, 0.062, 0.078) + 0.89 * light;
    float mask = paintMask(p);
    // Leave headroom for the sun and the already white cloud crests.
    return mix(mix(silver, color, mask), wetPaint(silver, color, mask), 0.36);
  }
`

function cloudPuffs(parent: Group, uniforms: PaletteUniforms, night: { value: number }, count = desktopQuality.cloudPuffCount) {
  // One scalloped silhouette, with the smaller lobes tucked under the crown.
  const lobes = [
    [0, 0, 1.22, 1],
    [-1.14, -0.24, 0.92, 0.73],
    [1.02, -0.17, 0.84, 0.64],
    [-1.98, -0.49, 0.78, 0.38],
    [1.79, -0.44, 0.93, 0.41],
  ].map(([x, y, w, h]) => new SphereGeometry(1, 14, 9).scale(w, h, h).translate(x, y, 0))
  const geometry = mergeGeometries(lobes)
  lobes.forEach(lobe => lobe.dispose())
  const fade = { value: 1 }
  const puffs = new InstancedMesh(geometry, new ShaderMaterial({
    uniforms: { ...uniforms, fade, night },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      varying vec3 point;
      varying float sunlight;
      varying float facing;
      void main() {
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        world.x += 0.72 * sin(uTime * 0.13 + instanceMatrix[3].x);
        world.y += 0.09 * sin(uTime * 0.24 + instanceMatrix[3].z);
        point = world.xyz;
        vec3 scale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        facing = (normalMatrix * normalize(normal / scale)).z;
        sunlight = smoothstep(-0.7, 0.9, position.y + normal.x * 0.19);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      ${skyPaint}
      uniform float fade;
      uniform float night;
      varying vec3 point;
      varying float sunlight;
      varying float facing;
      void main() {
        vec3 dayTint = mix(vec3(0.49, 0.73, 0.94), vec3(1.0, 0.985, 0.94), sunlight);
        vec3 nightTint = mix(vec3(0.08, 0.16, 0.34), vec3(0.46, 0.62, 0.88), sunlight);
        vec3 tint = mix(dayTint, nightTint, night);
        gl_FragColor = vec4(tint, fade * smoothstep(0.0, 0.72, facing));
        #include <colorspace_fragment>
        gl_FragColor.rgb = washSky(gl_FragColor.rgb, vec3(point.xy, 0.0));
      }
    `,
  }), count)
  const transform = new Transform()
  const random = randomSource(811)
  for (let i = 0; i < puffs.count; i++) {
    transform.position.set(start - 7 + (i + random()) * (41 - (start - 7)) / puffs.count, -2.3 + 2.3 * random(), -8 - 7 * random())
    transform.scale.set(1.4 + random() * 0.8, 0.72 + random() * 0.61, 1.32)
    transform.updateMatrix()
    puffs.setMatrixAt(i, transform.matrix)
  }
  puffs.castShadow = puffs.receiveShadow = false
  puffs.renderOrder = -999
  parent.add(puffs)
  return (reveal: number) => {
    fade.value = 0.42 * (1 - smooth(reveal / 0.55))
    puffs.visible = fade.value > 0
  }
}

export function backdrop(parent: Group, _art: Art, uniforms: PaletteUniforms, quality: QualityProfile = desktopQuality) {
  const night = { value: 0 }
  const drift = cloudPuffs(parent, uniforms, night, quality.cloudPuffCount)
  const nightStars = quality.skyNightDetail === 'mobile'
    ? `vec3 heroStars = starLayer(starUv, 19.0, 0.84, 0.105, 1.4, clock, 1.0);
          vec3 midStars = starLayer(starUv + vec2(3.7, 1.9), 42.0, 0.76, 0.115, 2.2, clock, 0.32);
          color += (heroStars * 1.18 + midStars * 0.82) * horizonFade * night;`
    : `vec3 heroStars = starLayer(starUv, 19.0, 0.84, 0.105, 1.4, clock, 1.0);
          vec3 midStars = starLayer(starUv + vec2(3.7, 1.9), 42.0, 0.76, 0.115, 2.2, clock, 0.32);
          vec3 fineDust = starLayer(starUv + vec2(9.2, 5.4), 86.0, 0.72, 0.13, 3.0, clock, 0.0) * (0.55 + 0.65 * milkyBand);
          color += (heroStars * 1.18 + midStars * 0.82 + fineDust * 0.48) * horizonFade * night;`
  const nightTrails = quality.skyNightDetail === 'mobile'
    ? 'trailLayer(radius, theta, pixel, 233.0)'
    : 'trailLayer(radius, theta, pixel, 233.0) + 0.42 * trailLayer(radius, theta, pixel, 367.0)'
  const skyPan = new Vector2()
  const spin = new Vector2()
  const exposure = { value: 0 }
  const lens = new Vector2()
  const framing = new Vector2()
  const clock = { value: 0 }
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: {
      ...uniforms,
      skyPan: { value: skyPan },
      spin: { value: spin },
      exposure,
      lens: { value: lens },
      framing: { value: framing },
      crest: { value: new Color('#fffdf8') },
      shadowBlue: { value: new Color('#a8d0f2') },
      mist: { value: new Color('#cbe7f6') },
      clock,
      night,
    },
    depthWrite: false,
    depthTest: true,
    depthFunc: LessEqualDepth,
    vertexShader: `
      varying vec3 ray;
      varying vec3 sheet;
      uniform vec2 lens, framing;
      void main() {
        // The sky always has perspective, even while the trail is parallel.
        ray = (vec4(position.xy * lens, -1.0, 0.0) * viewMatrix).xyz;
        sheet = vec3(cameraPosition.x + position.x * framing.x, position.y * framing.y, 0.0);
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }
    `,
    fragmentShader: `
      ${skyPaint}
      varying vec3 ray;
      varying vec3 sheet;
      uniform vec3 crest, shadowBlue, mist;
      uniform float clock;
      uniform float night, exposure;
      uniform vec2 skyPan, spin, lens;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      vec3 starColorFor(float seed) {
        vec3 warmGold = vec3(1.0, 0.90, 0.72);
        vec3 pureWhite = vec3(0.95, 0.97, 1.0);
        vec3 iceBlue = vec3(0.72, 0.90, 1.0);
        vec3 softViolet = vec3(0.84, 0.80, 1.0);
        if (seed < 0.30) return warmGold;
        if (seed < 0.66) return pureWhite;
        if (seed < 0.88) return iceBlue;
        return softViolet;
      }

      vec3 starLayer(vec2 uv, float density, float threshold, float size, float twinkleSpeed, float clockVal, float sparkleCross) {
        vec2 grid = uv * density;
        vec2 cell = floor(grid);
        vec2 f = fract(grid) - 0.5;
        float rnd = hash21(cell);
        float present = step(threshold, rnd);
        vec2 jitter = (vec2(hash21(cell + 19.7), hash21(cell + 71.3)) - 0.5) * 0.66;
        vec2 d = f - jitter;
        float dist = length(d);
        float twinkle = 0.60 + 0.40 * sin(clockVal * (twinkleSpeed + rnd * 1.9) + rnd * 51.0);
        float aa = min(0.11, 0.55 * density * length(dFdy(ray)));
        float core = 1.0 - smoothstep(max(0.0, size * 0.48 - aa), size * 0.55 + aa, dist);
        float halo = (1.0 - smoothstep(0.0, size * 1.65, dist)) * 0.12;
        float crossX = exp(-abs(d.x) / (size * 0.13)) * exp(-abs(d.y) / (size * 0.92));
        float crossY = exp(-abs(d.y) / (size * 0.13)) * exp(-abs(d.x) / (size * 0.92));
        float spike = sparkleCross * (crossX + crossY) * 0.42;
        float brightness = present * twinkle * (core + halo + spike);
        return starColorFor(hash21(cell + 113.5)) * brightness;
      }

      // Polar coordinates on the celestial sphere. Each narrow annulus gets
      // a random phase, with up to four stars at slightly different radii.
      vec3 trailLayer(float radius, float theta, float pixel, float density) {
        float row = floor(radius * density);
        float phase = hash21(vec2(row, density)) * 4.0;
        float sector = theta * (4.0 / 6.2831853) + phase;
        vec2 id = vec2(row + density, mod(floor(sector), 4.0));
        float magnitude = hash21(id + 5.7);
        float light = magnitude * magnitude * magnitude;
        float offset = 0.24 + 0.52 * hash21(id + 31.4);
        float d = abs(fract(radius * density) - offset) / density;
        float width = 0.00018 + 0.00023 * light;
        float sigma = sqrt(width * width + 0.135 * pixel * pixel);
        float x = d / sigma;
        float profile = (exp(-0.5 * x * x) + 0.035 * exp(-0.12 * x * x)) * width / sigma;

        float head = 0.81 + 0.17 * hash21(id + 13.2);
        float age = head - fract(sector);
        float span = (0.31 + 0.46 * exposure) * (0.74 + 0.26 * magnitude);
        float edge = clamp(pixel / max(radius, 0.001), 0.002, 0.02);
        float shutter = smoothstep(-edge, edge, age) * (1.0 - smoothstep(span * 0.68, span, age));
        float tip = exp(-abs(age) / edge);
        vec3 tint = mix(vec3(1.0, 0.42, 0.16), vec3(0.93, 0.96, 1.0), smoothstep(0.0, 0.24, hash21(id + 61.0)));
        tint = mix(tint, vec3(0.19, 0.53, 1.0), smoothstep(0.48, 1.0, hash21(id + 61.0)));
        return tint * profile * (0.014 + 0.86 * light) * (shutter + 1.5 * tip);
      }

      // Overlap round lobes on a circular horizon. Integer frequencies make
      // both the silhouette and its shading continuous across the azimuth seam.
      float bank(float angle, float layer) {
        float n = 45.0 + 9.0 * layer;
        float x = angle * n + layer * 2.4 + clock * (0.004 + 0.002 * layer);
        float top = -1.0;
        for (int i = -1; i <= 1; i++) {
          float cell = floor(x) + float(i);
          float a = 6.2831853 * cell / n;
          float height = 0.067 + 0.027 * sin(7.0 * a) + 0.021 * cos(17.0 * a + layer);
          float dx = (x - cell - 0.5) * 1.53;
          float arc = height - 0.086 * dx * dx;
          // Two smaller scallops soften the shoulders of each billow.
          float shoulder = abs(dx) - 0.57;
          arc = max(arc, height * 0.69 - 0.16 * shoulder * shoulder);
          float blend = max(0.0, 0.015 - abs(top - arc));
          top = max(top, arc) + blend * blend / 0.06;
        }
        return top + 0.024 * sin(x * 0.6981317 + layer);
      }

      void main() {
        vec3 dir = normalize(ray);
        float h = dir.y;
        float angle = atan(dir.x, -dir.z) / 6.2831853 + cameraPosition.x * 0.00045;
        vec3 daySky = mix(mist, vec3(0.043, 0.35, 0.86), smoothstep(-0.14, 0.37, h));
        // Linear-light gradient from the turquoise horizon to indigo and midnight.
        vec3 nightSky = mix(vec3(0.009, 0.122, 0.244), vec3(0.005, 0.014, 0.105), smoothstep(0.0, 0.21, h));
        nightSky = mix(nightSky, vec3(0.0012, 0.002, 0.019), smoothstep(0.16, 0.47, h));
        vec3 color = mix(daySky, nightSky, night);
        float sun = max(0.0, dot(dir, normalize(vec3(0.42, 0.20, -1.0))));
        color = mix(color, vec3(1.0, 0.93, 0.75), (1.0 - night) * (0.4 * pow(sun, 23.0) + 0.55 * pow(sun, 450.0)));
        color += (1.0 - night) * vec3(1.0, 0.90, 0.72) * 0.14 * pow(sun, 5.0) * smoothstep(-0.18, 0.25, h);
        if (night > 0.01) {
          float horizonFade = smoothstep(0.0, 0.14, h);
          // Carry the sky through the scripted pan, then let free orbit
          // look around it. Rotate stars and their exposures as one field.
          vec3 skyDir = dir;
          skyDir.xz = mat2(skyPan.x, -skyPan.y, skyPan.y, skyPan.x) * dir.xz;
          // Keep the pole above the lamps in the wider vertical field of view.
          float portrait = smoothstep(0.5, 1.25, lens.y);
          vec3 pole = normalize(vec3(-min(0.17, lens.x * 0.48), 0.165 + portrait * 0.22, -1.0));
          vec3 right = normalize(cross(pole, vec3(0.0, 1.0, 0.0)));
          vec3 up = cross(right, pole);
          vec2 plane = vec2(dot(skyDir, right), dot(skyDir, up));
          plane = mat2(spin.x, -spin.y, spin.y, spin.x) * plane;
          float axial = dot(skyDir, pole);
          float radius = atan(length(plane), axial);
          float pixel = max(length(dFdx(dir)), length(dFdy(dir)));
          float theta = atan(plane.y, plane.x);
          vec3 stars = pole * axial + right * plane.x + up * plane.y;
          vec2 starUv = vec2(atan(stars.x, -stars.z), stars.y);

          // Whisper of a diagonal Milky Way band to lift the deep-blue sky.
          float bandCoord = skyDir.x * 0.62 + h * 0.78 - 0.14;
          float milkyWave = 0.06 * sin(angle * 18.8495 + 1.2) + 0.03 * cos(angle * 37.699);
          float milkyBand = exp(-pow(abs(bandCoord + milkyWave) / 0.145, 2.0)) * smoothstep(0.02, 0.22, h);
          color += vec3(0.031, 0.009, 0.084) * milkyBand * night;

          // Three jittered star layers (hero sparkles, mid twinklers, fine stardust).
          vec3 base = color;
          ${nightStars}
          float field = smoothstep(0.003, 0.024, radius) * (1.0 - smoothstep(0.78, 1.38, radius));
          color = mix(color, base, field * (0.66 + 0.29 * exposure));
          if (field > 0.0 && h > 0.0) {
            vec3 trails = ${nightTrails};
            // Quieter swirl (~40% dimmer) that dissolves toward the cloud-bank line
            // so it never competes with the title or the horizon billows.
            float trailHorizon = smoothstep(0.1, 0.34, h);
            color += trails * 0.6 * (0.83 + 0.67 * exposure) * field * trailHorizon * night;
          }

          // Subtle periodic shooting star across the upper sky (paused when clock == 0).
          if (clock > 0.01 && h > 0.06) {
            float cycle = floor(clock / 6.2);
            float localT = mod(clock, 6.2);
            float meteorOn = step(localT, 1.05);
            float prog = localT / 1.05;
            float seed = hash21(vec2(cycle, 7.3));
            vec2 startPt = vec2(-0.35 + seed * 0.72, 0.34 + hash21(vec2(cycle, 13.1)) * 0.16);
            vec2 vel = normalize(vec2(0.86, -0.44)) * 0.42;
            vec2 meteorPos = startPt + vel * prog;
            vec2 q = vec2(dir.x, dir.y) - meteorPos;
            vec2 tailDir = -normalize(vel);
            float alongTail = dot(q, tailDir);
            float perp = length(q - tailDir * alongTail);
            float tailLen = 0.18;
            float fadeLife = smoothstep(0.0, 0.12, prog) * (1.0 - smoothstep(0.72, 1.0, prog));
            float tailMask = step(0.0, alongTail) * step(alongTail, tailLen) * (1.0 - alongTail / tailLen);
            float streak = tailMask * smoothstep(0.0085, 0.001, perp);
            float head = smoothstep(0.014, 0.002, length(q));
            color += vec3(0.95, 0.98, 1.0) * (streak * 0.75 + head * 1.35) * meteorOn * fadeLife * step(0.0, -dir.z) * night;
          }

          vec3 moonDir = normalize(vec3(0.26, 0.22, -1.0));
          vec3 moonRight = normalize(cross(vec3(0.0, 1.0, 0.0), moonDir));
          vec3 moonUp = cross(moonDir, moonRight);
          vec2 moonUv = vec2(dot(dir, moonRight), dot(dir, moonUp));
          float moonDot = dot(dir, moonDir);
          float moonHalo = pow(max(0.0, moonDot), 460.0) * 0.16 + pow(max(0.0, moonDot), 62.0) * 0.034;
          float disc = (1.0 - smoothstep(0.039 - pixel, 0.039 + pixel, length(moonUv))) * step(0.0, moonDot);
          float bite = (1.0 - smoothstep(0.032 - pixel, 0.032 + pixel, length(moonUv - vec2(0.016, 0.012)))) * step(0.0, moonDot);
          color += vec3(0.38, 0.61, 1.0) * moonHalo * night;
          color = mix(color, vec3(1.0, 0.97, 0.84), clamp(disc - bite, 0.0, 1.0) * night * 0.98);
        }
        float wisps = sin(h * 95.0 + 2.3 * sin(angle * 31.41593 + clock * 0.042))
                    + sin(h * 147.0 + 1.7 * cos(angle * 56.54867));
        vec3 cloudCrest = mix(crest, vec3(0.46, 0.60, 0.86), night);
        vec3 cloudShadow = mix(shadowBlue, vec3(0.075, 0.145, 0.34), night);
        vec3 cloudMist = mix(mist, vec3(0.055, 0.125, 0.28), night);
        color = mix(color, cloudCrest, (0.073 - 0.067 * night) * smoothstep(0.6, 2.0, wisps) * smoothstep(0.02, 0.2, h));
        for (int i = 0; i < ${quality.skyCloudLayers}; i++) {
          float layer = float(i);
          float depth = bank(angle, layer) - 0.036 - 0.072 * layer - h;
          vec3 cloud = mix(cloudCrest, cloudShadow, smoothstep(0.0, 0.089, depth));
          cloud = mix(cloud, cloudMist, 0.28 - layer * 0.085);
          float rim = smoothstep(0.0, 0.016, depth) * (1.0 - smoothstep(0.016, 0.058, depth)) * (1.0 - night * 0.75);
          cloud += vec3(0.08, 0.07, 0.045) * rim * (1.0 - layer * 0.18);
          color = mix(color, cloud, smoothstep(-0.005, 0.008, depth));
        }
        color = mix(cloudMist, color, smoothstep(-0.35, -0.18, h));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
        // Unfold the parallel sky into the valley, from the horizon up.
        vec3 farPoint = cameraPosition + ray * (11.0 + 21.0 * smoothstep(-0.15, 0.4, h));
        vec3 p = mix(sheet, farPoint, smoothstep(0.0, 0.58, uBurst));
        gl_FragColor.rgb = washSky(gl_FragColor.rgb, p);
      }
    `,
  }))
  sky.frustumCulled = false
  sky.renderOrder = 1000
  parent.add(sky)
  return (_game: Journey, camera: FollowCamera, aspect: number, view: PerspectiveCamera, time: number, nightValue = 0) => {
    const tanHalfFov = Math.tan(view.fov * Math.PI / 360)
    lens.set(aspect * tanHalfFov, tanHalfFov)
    framing.set(1 / view.projectionMatrix.elements[0], 1 / view.projectionMatrix.elements[5])
    clock.value = time
    // The shutter opens on the push and closes as the camera settles.
    // Derive both from the camera so pauses and rewinds stay in sync.
    const pan = camera.turnPan
    const bearing = viewDirection * pan
    const rotation = time * 0.012 + pan * 2.4
    skyPan.set(Math.cos(bearing), Math.sin(bearing))
    spin.set(Math.cos(rotation), Math.sin(rotation))
    exposure.value = 4 * pan * (1 - pan)
    night.value = nightValue
    drift(camera.reveal)
  }
}

interface Plant {
  x: number
  y: number
  z: number
  w: number
  h: number
  yaw: number
  tint: number
}

/** A flower patch is a single instanced draw per atlas tile, including wind. */
export class Garden {
  private batches: Plant[][] = Array.from({ length: 6 }, () => [])
  private clock = { value: 0 }

  place(kind: number, x: number, y: number, z: number, h: number, yaw = 0, tint = 1, stretch = 1) {
    this.batches[kind].push({ x, y, z, w: h * stretch * 1.21, h, yaw, tint })
  }

  build(parent: Group, art: Art, alphaToCoverage = true, meadow = false) {
    const foliage: MeshBasicMaterial[] = []
    for (const [i, plants] of this.batches.entries()) {
      if (!plants.length)
        continue
      const tree = i >= 4
      const geometry = tree ? tile(i - 4, 2, 0.094, 0.931) : tile(i, 4, 0.136, 0.717)
      geometry.translate(0, 0.5, 0)
      const material = this.leaves(tree ? art.woods : art.plants, tree, alphaToCoverage, meadow, i === 0)
      foliage.push(material)
      const mesh = new InstancedMesh(geometry, material, plants.length)
      mesh.frustumCulled = !meadow
      const transform = new Transform()
      const colour = new Color()
      plants.forEach((p, j) => {
        transform.position.set(p.x, p.y - 0.015, p.z)
        transform.rotation.y = p.yaw
        transform.scale.set(p.w, p.h, 1)
        transform.updateMatrix()
        mesh.setMatrixAt(j, transform.matrix)
        mesh.setColorAt(j, colour.setScalar(p.tint))
      })
      parent.add(mesh)
    }
    this.batches = []
    const clock = this.clock
    // MeshBasicMaterial's diffuse uniform also works through the palette patch.
    const moonlight = new Color(0.105, 0.21, 0.38)
    let previous = 0
    return (time: number, night = 0) => {
      clock.value = time
      if (night === previous)
        return
      previous = night
      for (const material of foliage)
        material.color.setScalar(1).lerp(moonlight, night)
    }
  }

  private leaves(map: Texture, tree: boolean, alphaToCoverage: boolean, meadow: boolean, cover: boolean) {
    const material = new MeshBasicMaterial({
      map,
      side: DoubleSide,
      alphaTest: 0.45,
      alphaToCoverage,
    })
    const clock = this.clock
    const key = tree ? (meadow ? 'tree' : 'trail-tree') : (meadow && cover ? 'meadow-cover' : 'flora')
    material.customProgramCacheKey = () => key
    material.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = clock
      shader.vertexShader = `uniform float breeze;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float gust = sin(breeze * 1.55 + dot(instanceMatrix[3].xz, vec2(.68, .49)));
        transformed.x += .043 * position.y * gust / max(1., length(instanceMatrix[1].xyz));`,
      )
      if (meadow && (tree || cover)) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          ${tree
            ? 'diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.77,1.,.93), diffuse * vec3(.34,.69,.77), .32);'
            : `diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.86,.94,.84), diffuse * vec3(.13,.34,.085), .5);
               diffuseColor.rgb *= mix(.7, 1., smoothstep(.136, .42, vMapUv.y));`}
        `)
      }
      // Keep the trunk upright in world space, but turn the broad canopy
      // towards the lens. A near tree must never fill the player's view.
      if (tree) {
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
          mat4 local = modelViewMatrix * instanceMatrix;
          vec4 mvPosition = local * vec4(0., transformed.y, 0., 1.);
          float clearView = smoothstep(0.82, 1., local[3].z * projectionMatrix[2].w + projectionMatrix[3].w);
          mvPosition.x += transformed.x * length(local[0].xyz) * clearView;
          gl_Position = projectionMatrix * mvPosition;`)
      }
    }
    return material
  }
}
