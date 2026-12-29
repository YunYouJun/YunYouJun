import type { Object3D, Texture } from 'three'
import type { Hairpin } from '../game/hairpins'
import type { Art } from './textures'
import { CircleGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { Models } from './models'

// Q5's socket follows the head. Copy its authored pin's local transform,
// leaving the hair, clothing and the animation clips completely untouched.
export function attachHairpins(model: Object3D, art: Art) {
  const socket = model.getObjectByName('clipSocket')!
  const original = socket.getObjectByName('Clip_Original')!
  const m = new Models()

  function mount(name: Hairpin) {
    const piece = new Group()
    piece.name = `Pin_${name}`
    piece.position.copy(original.position)
    piece.quaternion.copy(original.quaternion)
    socket.add(piece)
    return piece
  }

  function enamel(name: Hairpin, map: Texture) {
    const piece = mount(name)
    // A pale enamel rim keeps the coloured mark legible against white hair.
    const base = new Mesh(new CircleGeometry(0.064, 32), new MeshBasicMaterial({ color: '#356bad' }))
    const face = new Mesh(new CircleGeometry(0.059, 32), new MeshBasicMaterial({ color: '#fffefa' }))
    const mark = new Mesh(new PlaneGeometry(0.102, 0.102), new MeshBasicMaterial({ map, alphaTest: 0.35, alphaToCoverage: true }))
    base.position.z = 0.009
    face.position.z = 0.011
    mark.position.z = 0.013
    piece.add(base, face, mark)
    return piece
  }

  const heart = mount('heart')
  m.ball(heart, '#d5752a', [0, 0, 0], [0.056, 0.064, 0.021])
  m.ball(heart, '#fff7cf', [0, 0, 0.009], [0.051, 0.059, 0.019])
  for (const k of [-1, 1])
    m.ball(heart, '#ff4864', [k * 0.014, 0, 0.027], [0.017, 0.033, 0.008]).rotation.z = -k * 0.69
  m.batch(heart)
  const letter = mount('letter')
  m.box(letter, '#ef4232', [0, 0, 0.01], [0.089, 0.111, 0.018], 0.009)
  for (const k of [-1, 1])
    m.beam(letter, '#ffcb5c', [k * 0.042, 0.035, 0.02], [0, 0.009, 0.02], 0.004)
  m.ball(letter, '#ffcd54', [0, 0.009, 0.023], [0.017, 0.017, 0.006])
  m.batch(letter)
  const pins: Record<Exclude<Hairpin, 'none'>, Object3D> = {
    original,
    star: socket.getObjectByName('Clip_Star')!,
    home: socket.getObjectByName('Clip_Home')!,
    element: enamel('element', art.ep),
    adv: enamel('adv', art.novel),
    valaxy: enamel('valaxy', art.blog),
    cook: enamel('cook', art.food),
    plane: enamel('plane', art.paper),
    heart,
    letter,
  }
  for (const piece of Object.values(pins)) {
    piece.scale.setScalar(1)
    piece.visible = false
  }
  let active: Object3D | undefined
  return (id: Hairpin) => {
    const next = id === 'none' ? undefined : pins[id]
    if (active === next)
      return
    if (active)
      active.visible = false
    active = next
    if (active)
      active.visible = true
  }
}
