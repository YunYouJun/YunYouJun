import type { Object3D } from 'three'
import type { Hairpin } from '../game/hairpins'
import { Group } from 'three'
import { Models } from './models'
import { makePinwork } from './pinwork'

// Q5's socket follows the head. Copy its authored pin's local transform,
// leaving the hair, clothing and the animation clips completely untouched.
export function attachHairpins(model: Object3D) {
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

  const work = makePinwork(m)
  const heart = mount('heart')
  m.ball(heart, '#d5752a', [0, 0, 0], [0.056, 0.064, 0.021])
  m.ball(heart, '#fff7cf', [0, 0, 0.009], [0.051, 0.059, 0.019])
  for (const k of [-1, 1])
    m.ball(heart, '#ff4864', [k * 0.014, 0, 0.027], [0.017, 0.033, 0.008]).rotation.z = -k * 0.69
  work.finish(heart)
  const letter = mount('letter')
  m.box(letter, '#ef4232', [0, 0, 0.01], [0.089, 0.111, 0.018], 0.009)
  for (const k of [-1, 1])
    m.beam(letter, '#ffcb5c', [k * 0.042, 0.035, 0.02], [0, 0.009, 0.02], 0.004)
  m.ball(letter, '#ffcd54', [0, 0.009, 0.023], [0.017, 0.017, 0.006])
  work.finish(letter)
  const pins: Record<Exclude<Hairpin, 'none'>, Object3D> = {
    star: socket.getObjectByName('Clip_Star')!,
    home: socket.getObjectByName('Clip_Home')!,
    cloud: work.cloud(mount('cloud')),
    element: work.element(mount('element')),
    adv: work.adv(mount('adv')),
    valaxy: work.valaxy(mount('valaxy')),
    cook: work.cook(mount('cook')),
    plane: work.plane(mount('plane')),
    heart,
    letter,
  }
  original.visible = false
  original.scale.setScalar(1)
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
