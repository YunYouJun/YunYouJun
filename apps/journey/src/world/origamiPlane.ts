import type { Material } from 'three'
import {
  BufferGeometry,
  Float32BufferAttribute,
  FrontSide,
  Group,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three'

export interface OrigamiAngles {
  centerPreview: number
  cornerFold: number
  centerFold: number
  wingFold: number
  hemFold: number
  pitch: number
  yaw: number
  roll: number
  hoverY: number
  scale: number
}

export interface CreasePair {
  a: Vector3
  b: Vector3
}

export interface SideCreaseAnchors {
  innerCornerNQ: CreasePair
  outerCornerNQ: CreasePair
  keelNK: CreasePair
  wingNK: CreasePair
  spineNT0: CreasePair
  nose: Vector3
  wingtip: Vector3
  keelTail: Vector3
}

export interface OrigamiPlaneController {
  group: Group
  update: (fold: number, timeSec: number, boopProgress: number, leaving: boolean, reduced: boolean) => void
  getCreaseAnchors: () => { left: SideCreaseAnchors, right: SideCreaseAnchors }
  dispose: () => void
}

// Flat sheet coordinates (meters): nose along +X, sheet lies in XZ plane with top normal +Y.
const NOSE_X = 0.72
const TAIL_X = -0.64
const HALF_WIDTH = 0.56
const KEEL_TAIL_Z = 0.24
const SHEET_LENGTH = NOSE_X - TAIL_X // 1.36
const CORNER_HINGE_X = NOSE_X - HALF_WIDTH // 0.16
// Wing crease intersection with line x = CORNER_HINGE_X:
const P_Z = HALF_WIDTH * (KEEL_TAIL_Z / SHEET_LENGTH)
// Exact pre-image of P reflected across the 45-degree crease (x + z = NOSE_X):
const Q_X = NOSE_X - P_Z
const HEM_WIDTH = 0.044

// Sequential fold thresholds aligned cleanly with introStageAt (0.26 / 0.56 / 0.86).
export const ORIGAMI_STAGE_1_AT = 0.26
export const ORIGAMI_STAGE_2_AT = 0.56
export const ORIGAMI_STAGE_3_AT = 0.86

function clamp01(value: number) {
  if (!Number.isFinite(value))
    return 0
  return Math.min(1, Math.max(0, value))
}

function smooth(t: number) {
  const u = clamp01(t)
  return u * u * (3 - 2 * u)
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

export function computeOrigamiAngles(fold: number): OrigamiAngles {
  const f = clamp01(fold)

  // Stage 0 (0.00 -> 0.26): gentle breath on the center crease, strictly 0 at boundary.
  const u0 = f < ORIGAMI_STAGE_1_AT ? f / ORIGAMI_STAGE_1_AT : 1
  const centerPreview = f < ORIGAMI_STAGE_1_AT ? Math.sin(Math.PI * u0) * 0.14 : 0

  // Stage 1 (0.26 -> 0.56): 45-degree front corners fold 0 -> 180 deg onto centerline.
  const u1 = f <= ORIGAMI_STAGE_1_AT
    ? 0
    : f >= ORIGAMI_STAGE_2_AT
      ? 1
      : (f - ORIGAMI_STAGE_1_AT) / (ORIGAMI_STAGE_2_AT - ORIGAMI_STAGE_1_AT)
  const cornerFold = smooth(u1) * Math.PI

  // Stage 2 (0.56 -> 0.86): center spine folds into V-keel while wings open horizontally.
  const u2 = f <= ORIGAMI_STAGE_2_AT
    ? 0
    : f >= ORIGAMI_STAGE_3_AT
      ? 1
      : (f - ORIGAMI_STAGE_2_AT) / (ORIGAMI_STAGE_3_AT - ORIGAMI_STAGE_2_AT)
  const e2 = smooth(u2)
  const centerFold = e2 * (80 * Math.PI / 180)
  const wingFold = e2 * (70 * Math.PI / 180)
  const hemFold = smooth((u2 - 0.52) / 0.48) * (108 * Math.PI / 180)

  // Stage 3 (0.86 -> 1.00): graceful nose-up glide posture.
  const u3 = f <= ORIGAMI_STAGE_3_AT ? 0 : (f - ORIGAMI_STAGE_3_AT) / (1 - ORIGAMI_STAGE_3_AT)
  const e3 = smooth(u3)

  // View angle transitions from 3/4 desk folding view to heroic rightward side-3/4 flight.
  const poseBlend = smooth(u2 * 0.85 + e3 * 0.15)
  const yaw = lerp(-0.46, -0.18, poseBlend) + e3 * 0.04
  const pitch = lerp(0.56, 0.2, poseBlend) - e3 * 0.04
  const roll = lerp(0.0, 0.15, poseBlend) + e3 * 0.06
  const hoverY = lerp(-0.04, 0.08, e3)
  const scale = lerp(0.96, 1.08, poseBlend)

  return {
    centerPreview,
    cornerFold,
    centerFold,
    wingFold,
    hemFold,
    pitch,
    yaw,
    roll,
    hoverY,
    scale,
  }
}

interface Hinge {
  mount: Group
  pivot: Group
  toLocal: (pt: Vector3) => Vector3
  upSign: number
}

function makeHinge(
  parent: Group,
  origin: Vector3,
  axisPoint: Vector3,
  swingSample: Vector3,
  upAxis: Vector3,
): Hinge {
  // Explicit right-handed basis (u = hinge axis, v = sheet normal, w = u x v)
  // prevents setFromUnitVectors from flipping Y -> -Y on antiparallel axes like N -> T0.
  const u = axisPoint.clone().sub(origin).normalize()
  const v = upAxis.clone().addScaledVector(u, -upAxis.dot(u)).normalize()
  const w = new Vector3().crossVectors(u, v).normalize()
  const basis = new Matrix4().makeBasis(u, v, w)
  const quat = new Quaternion().setFromRotationMatrix(basis)
  const mount = new Group()
  mount.position.copy(origin)
  mount.quaternion.copy(quat)
  parent.add(mount)

  const pivot = new Group()
  mount.add(pivot)

  const invMount = new Matrix4().compose(origin, quat, new Vector3(1, 1, 1)).invert()
  const toLocal = (pt: Vector3) => pt.clone().applyMatrix4(invMount)

  // In this frame +Y is guaranteed to be sheet-UP.
  // Positive rotation around +X maps (0,0,+z) -> (0,-z*sin,z*cos), so choose upSign to lift toward +Y.
  const sampleLocal = toLocal(swingSample)
  const upSign = sampleLocal.z >= 0 ? -1 : 1

  return { mount, pivot, toLocal, upSign }
}

function buildPanelGeometry(verts: readonly Vector3[], flipWinding: boolean, normalOffset: number): BufferGeometry {
  const a = verts[0]
  const b = verts[1]
  const c = verts[2]
  const e1 = b.clone().sub(a)
  const e2 = c.clone().sub(a)
  const n = new Vector3().crossVectors(e1, e2).normalize()
  const needsSwap = n.y < 0
  const oriented = (p0: Vector3, p1: Vector3, p2: Vector3): [Vector3, Vector3, Vector3] => {
    const tri: [Vector3, Vector3, Vector3] = needsSwap ? [p0, p2, p1] : [p0, p1, p2]
    return flipWinding ? [tri[0], tri[2], tri[1]] : tri
  }

  const faceNormal = flipWinding ? new Vector3(0, -1, 0) : new Vector3(0, 1, 0)
  const shift = faceNormal.clone().multiplyScalar(normalOffset)
  const positions: number[] = []
  const pushTri = (p0: Vector3, p1: Vector3, p2: Vector3) => {
    for (const p of oriented(p0, p1, p2)) {
      positions.push(p.x + shift.x, p.y + shift.y, p.z + shift.z)
    }
  }
  pushTri(verts[0], verts[1], verts[2])
  if (verts.length === 4)
    pushTri(verts[0], verts[2], verts[3])

  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.computeVertexNormals()
  return geo
}

function createAnchor(parent: Group, localPos: Vector3): Group {
  const node = new Group()
  node.position.copy(localPos)
  parent.add(node)
  return node
}

function makeCreaseLines(segments: readonly [Vector3, Vector3][], mat: LineBasicMaterial): LineSegments {
  const pts: number[] = []
  for (const [a, b] of segments) {
    pts.push(a.x, a.y + 0.006, a.z, b.x, b.y + 0.006, b.z)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pts, 3))
  return new LineSegments(geo, mat)
}

export function createOrigamiPlane(): OrigamiPlaneController {
  const root = new Group()
  root.name = 'OrigamiPlaneRoot'
  const rig = new Group()
  rig.name = 'OrigamiPlaneRig'
  root.add(rig)

  const geometries: BufferGeometry[] = []
  const materials: Material[] = []

  const trackGeo = <T extends BufferGeometry>(geo: T): T => {
    geometries.push(geo)
    return geo
  }
  const trackMat = <T extends Material>(mat: T): T => {
    materials.push(mat)
    return mat
  }

  const baseWingTopMat = trackMat(new MeshLambertMaterial({
    color: '#fffef9',
    side: FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  }))
  const baseWingBackMat = trackMat(new MeshLambertMaterial({
    color: '#7ac6ff',
    side: FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  }))
  const baseKeelTopMat = trackMat(new MeshLambertMaterial({
    color: '#f4f9fd',
    side: FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  }))
  const baseKeelBackMat = trackMat(new MeshLambertMaterial({
    color: '#256ad4',
    side: FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  }))
  const flapTopMat = trackMat(new MeshLambertMaterial({
    color: '#ffffff',
    side: FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }))
  const flapBackMat = trackMat(new MeshLambertMaterial({
    color: '#3f91e8',
    side: FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }))
  const hemMat = trackMat(new MeshLambertMaterial({
    color: '#2d72f2',
    side: FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }))
  const hemBackMat = trackMat(new MeshLambertMaterial({
    color: '#1f5fd6',
    side: FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }))
  const creaseMat = trackMat(new LineBasicMaterial({
    color: '#4e8fd1',
    transparent: true,
    opacity: 0.42,
  }))

  const addDualPanel = (
    parent: Group,
    hinge: Hinge,
    vertsInParent: readonly Vector3[],
    frontMat: Material,
    backMat: Material,
    frontOffset: number,
    backOffset: number,
    name: string,
  ): { group: Group, front: Mesh, back: Mesh } => {
    const localVerts = vertsInParent.map(hinge.toLocal)
    const panelGroup = new Group()
    panelGroup.name = name
    const frontMesh = new Mesh(trackGeo(buildPanelGeometry(localVerts, false, frontOffset)), frontMat)
    frontMesh.name = `${name}_front`
    const backMesh = new Mesh(trackGeo(buildPanelGeometry(localVerts, true, backOffset)), backMat)
    backMesh.name = `${name}_back`
    panelGroup.add(frontMesh, backMesh)
    parent.add(panelGroup)
    return { group: panelGroup, front: frontMesh, back: backMesh }
  }

  const SHEET_UP = new Vector3(0, 1, 0)

  const buildSide = (side: -1 | 1) => {
    const N = new Vector3(NOSE_X, 0, 0)
    const T0 = new Vector3(TAIL_X, 0, 0)
    const C = new Vector3(NOSE_X, 0, side * HALF_WIDTH)
    const S = new Vector3(CORNER_HINGE_X, 0, side * HALF_WIDTH)
    const T2 = new Vector3(TAIL_X, 0, side * HALF_WIDTH)
    const K = new Vector3(TAIL_X, 0, side * KEEL_TAIL_Z)
    const Q = new Vector3(Q_X, 0, side * HALF_WIDTH)

    // Root keel hinge along spine N -> T0 (sample point K lifts upward during center fold).
    const keelHinge = makeHinge(rig, N, T0, K, SHEET_UP)
    addDualPanel(keelHinge.pivot, keelHinge, [N, T0, K], baseKeelTopMat, baseKeelBackMat, 0.001, 0.001, `keel_${side > 0 ? 'R' : 'L'}`)

    // Express coordinates inside keelHinge's local frame for child hinges (+Y is guaranteed sheet-UP).
    const N_k = keelHinge.toLocal(N)
    const S_k = keelHinge.toLocal(S)
    const C_k = keelHinge.toLocal(C)
    const Q_k = keelHinge.toLocal(Q)
    const K_k = keelHinge.toLocal(K)
    const T2_k = keelHinge.toLocal(T2)
    const T0_k = keelHinge.toLocal(T0)

    // Inner nose corner triangle (N, C, Q) hinged on exact 45-deg crease N -> S.
    // Offset backMesh at -0.0038 so once folded 180 deg it rests strictly above base (+0.001 keel / +0.0012 wing).
    const innerCornerHinge = makeHinge(keelHinge.pivot, N_k, S_k, C_k, SHEET_UP)
    const innerCornerPanel = addDualPanel(
      innerCornerHinge.pivot,
      innerCornerHinge,
      [N_k, C_k, Q_k],
      flapTopMat,
      flapBackMat,
      0.001,
      0.0038,
      `innerCorner_${side > 0 ? 'R' : 'L'}`,
    )

    // Wing hinge along N -> K (child of keelHinge; sample point T2 lifts up with positive angle).
    const wingHinge = makeHinge(keelHinge.pivot, N_k, K_k, T2_k, SHEET_UP)
    addDualPanel(
      wingHinge.pivot,
      wingHinge,
      [N_k, K_k, T2_k, S_k],
      baseWingTopMat,
      baseWingBackMat,
      0.0012,
      0.0012,
      `wing_${side > 0 ? 'R' : 'L'}`,
    )

    // Coordinates inside wingHinge's local frame for outerCornerHinge & hemHinge (+Y is guaranteed sheet-UP).
    const N_w = wingHinge.toLocal(N_k)
    const S_w = wingHinge.toLocal(S_k)
    const Q_w = wingHinge.toLocal(Q_k)
    const T2_w = wingHinge.toLocal(T2_k)
    const K_w = wingHinge.toLocal(K_k)

    // Outer nose corner triangle (N, Q, S) shares exact crease N -> S and cornerFold angle.
    const outerCornerHinge = makeHinge(wingHinge.pivot, N_w, S_w, Q_w, SHEET_UP)
    const outerCornerPanel = addDualPanel(
      outerCornerHinge.pivot,
      outerCornerHinge,
      [N_w, Q_w, S_w],
      flapTopMat,
      flapBackMat,
      0.001,
      0.0038,
      `outerCorner_${side > 0 ? 'R' : 'L'}`,
    )

    // Narrow cobalt-blue wingtip hem hinged along outer edge S -> T2 (matching flight.ts).
    const hemHinge = makeHinge(wingHinge.pivot, S_w, T2_w, K_w, SHEET_UP)
    const hemInnerS = S_w.clone().addScaledVector(K_w.clone().sub(S_w).normalize(), HEM_WIDTH)
    const hemInnerT = T2_w.clone().addScaledVector(K_w.clone().sub(T2_w).normalize(), HEM_WIDTH)
    const { group: hemGroup } = addDualPanel(
      hemHinge.pivot,
      hemHinge,
      [S_w, T2_w, hemInnerT, hemInnerS],
      hemMat,
      hemBackMat,
      0.0018,
      0.0018,
      `hem_${side > 0 ? 'R' : 'L'}`,
    )

    // Delicate fold crease guide lines anchored to their exact owning hinge pivots
    // so N -> S rotates with the wing instead of floating in keel space during Stage 2.
    const keelCrease = makeCreaseLines([[N_k, K_k]], creaseMat)
    trackGeo(keelCrease.geometry)
    keelHinge.pivot.add(keelCrease)
    const wingCrease = makeCreaseLines([[N_w, S_w]], creaseMat)
    trackGeo(wingCrease.geometry)
    wingHinge.pivot.add(wingCrease)

    // Inspection anchors attached at exact crease endpoints inside each owning pivot.
    const innerCornerN = createAnchor(innerCornerHinge.pivot, innerCornerHinge.toLocal(N_k))
    const innerCornerQ = createAnchor(innerCornerHinge.pivot, innerCornerHinge.toLocal(Q_k))
    const outerCornerN = createAnchor(outerCornerHinge.pivot, outerCornerHinge.toLocal(N_w))
    const outerCornerQ = createAnchor(outerCornerHinge.pivot, outerCornerHinge.toLocal(Q_w))
    const keelN = createAnchor(keelHinge.pivot, N_k)
    const keelK = createAnchor(keelHinge.pivot, K_k)
    const keelT0 = createAnchor(keelHinge.pivot, T0_k)
    const wingN = createAnchor(wingHinge.pivot, N_w)
    const wingK = createAnchor(wingHinge.pivot, K_w)
    const wingT2 = createAnchor(wingHinge.pivot, T2_w)

    return {
      keelHinge,
      innerCornerHinge,
      wingHinge,
      outerCornerHinge,
      hemHinge,
      hemGroup,
      innerCornerFront: innerCornerPanel.front,
      outerCornerFront: outerCornerPanel.front,
      anchors: {
        innerCornerN,
        innerCornerQ,
        outerCornerN,
        outerCornerQ,
        keelN,
        keelK,
        keelT0,
        wingN,
        wingK,
        wingT2,
      },
    }
  }

  const left = buildSide(-1)
  const right = buildSide(1)

  const readAnchors = (s: ReturnType<typeof buildSide>): SideCreaseAnchors => ({
    innerCornerNQ: {
      a: s.anchors.innerCornerN.getWorldPosition(new Vector3()),
      b: s.anchors.innerCornerQ.getWorldPosition(new Vector3()),
    },
    outerCornerNQ: {
      a: s.anchors.outerCornerN.getWorldPosition(new Vector3()),
      b: s.anchors.outerCornerQ.getWorldPosition(new Vector3()),
    },
    keelNK: {
      a: s.anchors.keelN.getWorldPosition(new Vector3()),
      b: s.anchors.keelK.getWorldPosition(new Vector3()),
    },
    wingNK: {
      a: s.anchors.wingN.getWorldPosition(new Vector3()),
      b: s.anchors.wingK.getWorldPosition(new Vector3()),
    },
    spineNT0: {
      a: s.anchors.keelN.getWorldPosition(new Vector3()),
      b: s.anchors.keelT0.getWorldPosition(new Vector3()),
    },
    nose: s.anchors.keelN.getWorldPosition(new Vector3()),
    wingtip: s.anchors.wingT2.getWorldPosition(new Vector3()),
    keelTail: s.anchors.keelT0.getWorldPosition(new Vector3()),
  })

  const update = (
    fold: number,
    timeSec: number,
    boopProgress: number,
    leaving: boolean,
    reduced: boolean,
  ) => {
    const angles = computeOrigamiAngles(fold)
    const bp = clamp01(boopProgress)
    const boopSpin = reduced ? 0 : Math.sin(bp * Math.PI) * 0.12
    const boopRoll = reduced ? 0 : (1 - bp) * Math.PI * 2 * Number(bp > 0.001) * (bp > 0 ? 1 : 0)
    const boopLift = reduced ? 0 : Math.sin(bp * Math.PI) * 0.16

    const flapFrontVisible = angles.cornerFold < Math.PI - 1e-3
    for (const s of [left, right]) {
      // Stage 0 breath & Stage 2 center valley fold lift sides up toward +Y.
      s.keelHinge.pivot.rotation.x = s.keelHinge.upSign * (angles.centerFold + angles.centerPreview)
      // Stage 1 folds both front corners upward over onto the centerline simultaneously.
      s.innerCornerHinge.pivot.rotation.x = s.innerCornerHinge.upSign * angles.cornerFold
      s.outerCornerHinge.pivot.rotation.x = s.outerCornerHinge.upSign * angles.cornerFold
      // Hide enclosed inner white flap faces once pressed flat onto the base sheet at 180 deg,
      // preventing coplanar bleed-through on the keel underside.
      s.innerCornerFront.visible = flapFrontVisible
      s.outerCornerFront.visible = flapFrontVisible
      // Stage 2 opens wings outward/downward from the raised keel to horizontal with +10 deg dihedral.
      s.wingHinge.pivot.rotation.x = -s.wingHinge.upSign * angles.wingFold
      // Wingtip hem stays tucked & hidden until Stage 2 reveals the cobalt-blue trim.
      s.hemGroup.visible = angles.hemFold > 0.005
      s.hemHinge.pivot.rotation.x = s.hemHinge.upSign * angles.hemFold
    }

    const hover = reduced ? 0 : Math.sin(timeSec * 2.4) * 0.038 * (0.35 + 0.65 * clamp01(fold))
    const sway = reduced ? 0 : Math.sin(timeSec * 1.45) * 0.04
    const leaveBank = leaving && !reduced ? -0.22 : 0
    const leavePitch = leaving && !reduced ? -0.18 : 0

    creaseMat.opacity = 0.48 * (1 - smooth((clamp01(fold) - 0.62) / 0.3))
    rig.position.set(0, angles.hoverY + hover + boopLift, 0)
    rig.rotation.order = 'YXZ'
    rig.rotation.set(
      angles.pitch + leavePitch + sway * 0.4 + boopSpin,
      angles.yaw + sway,
      angles.roll + leaveBank + boopRoll,
    )
    rig.scale.setScalar(angles.scale)
  }

  const getCreaseAnchors = () => {
    root.updateMatrixWorld(true)
    return { left: readAnchors(left), right: readAnchors(right) }
  }

  const dispose = () => {
    for (const geo of geometries)
      geo.dispose()
    for (const mat of materials)
      mat.dispose()
  }

  update(0, 0, 0, false, false)

  return { group: root, update, getCreaseAnchors, dispose }
}
