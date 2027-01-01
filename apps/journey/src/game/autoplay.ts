import type { Journey, Movement } from './journey'
import type { InteractableId } from './level'
import { propsX, start, stations, storyStops } from './level'

const idle: Movement = { right: 0, forward: 0, orbit: 0 }
const walk: Movement = { ...idle, right: 1 }

interface Stop {
  x: number
  dwell: number
  precise?: boolean
  change?: 'xiaoyun' | 'traveller'
  stay?: boolean
  ride?: boolean
  interact?: InteractableId
}

// Stop where both the character and their work fit in the shot. The pauses
// use simulation time, so a book, a pause or a hidden tab cannot skip a line.
const itinerary: Stop[] = [
  { x: start, dwell: 3 },
  { x: stations.exam + 0.3, dwell: 2.9 },
  { x: stations.decision + 0.4, dwell: 4.7, stay: true },
  { x: stations.hamster + 0.4, dwell: 2.9 },
  { x: stations.plane + 0.4, dwell: 2.7 },
  { x: stations.elementPr + 0.1, dwell: 1.6 },
  { x: stations.joystick - 0.36, dwell: 2.55 },
  { x: stations.theme + 0.49, dwell: 2.3 },
  { x: stations.graduate + 0.4, dwell: 2.9 },
  { x: storyStops.fan, dwell: 2.6, precise: true, interact: 'electricFan' },
  { x: stations.landing + 1.61, dwell: 2.45 },
  { x: stations.mirai + 0.43, dwell: 2.4 },
  { x: stations.adv - 2.35, dwell: 2.45 },
  { x: stations.adv + 0.92, dwell: 1.75 },
  { x: stations.element + 0.67, dwell: 1.7 },
  { x: stations.notification + 1.21, dwell: 1.35 },
  { x: stations.travel + 0.74, dwell: 1.6 },
  { x: stations.forest + 0.49, dwell: 2.65 },
  { x: stations.badge + 1.24, dwell: 1.3 },
  { x: stations.starters + 0.68, dwell: 2.1 },
  { x: stations.dark + 0.4, dwell: 1.4 },
  { x: stations.toggle + 1.21, dwell: 1.25 },
  { x: stations.blog + 1.14, dwell: 2.2 },
  { x: stations.page + 1.35, dwell: 1.3 },
  { x: stations.cookStart + 0.39, dwell: 1.9 },
  { x: stations.cook - 1.07, dwell: 2.0 },
  { x: stations.thesis + 0.45, dwell: 3.0 },
  { x: stations.kitchen - 1.15, dwell: 2.9 },
  { x: stations.yun + 0.66, dwell: 4.4, change: 'xiaoyun' },
  { x: stations.diary - 1.15, dwell: 2.15 },
  { x: stations.diary + 1.22, dwell: 1.85 },
  { x: stations.games + 0.57, dwell: 2.7 },
  { x: stations.torch + 1.12, dwell: 1.6 },
  { x: storyStops.couplets, dwell: 2.0, precise: true },
  { x: stations.wechat + 1.3, dwell: 2.2 },
  { x: stations.envelope + 1.44, dwell: 2.0 },
  { x: stations.maintain + 0.55, dwell: 1.9 },
  { x: propsX.hospital - 0.55, dwell: 5.4, precise: true, interact: 'hospital' },
  { x: storyStops.scooter, dwell: 2.9, precise: true, ride: true },
  { x: stations.template + 0.75, dwell: 2.6, interact: 'puppy' },
  { x: stations.release + 0.25, dwell: 1.5 },
  { x: stations.fridge + 0.25, dwell: 1.5 },
  { x: stations.yearbook + 0.45, dwell: 3.2, ride: false, change: 'traveller' },
  { x: stations.threshold - 0.4, dwell: 2.2 },
]

/** Play by the same rules as a visitor. Never move the player by teleporting. */
export class Autoplay {
  private index: number
  private arrival?: number
  finished = false

  constructor(game: Journey) {
    this.index = itinerary.findIndex(stop => stop.x >= game.x - 0.2)
    if (this.index < 0)
      this.index = itinerary.length
  }

  read(game: Journey, canTransform: boolean): Movement {
    if (game.phase === 'meadow') {
      this.finished = game.meadowTime > 3.8
      return idle
    }
    if (game.phase === 'turn')
      return idle

    const stop = itinerary[this.index]
    if (stop && game.x >= stop.x && game.grounded) {
      this.arrival ??= game.time
      const elapsed = game.time - this.arrival
      if (elapsed < stop.dwell) {
        if (stop.stay && !game.stayed && elapsed > stop.dwell * 0.42)
          game.stay(true)
        if (stop.interact === 'electricFan' && !game.fanActive && elapsed > stop.dwell * 0.48)
          game.interact(true)
        if (stop.interact === 'hospital' && !game.pokes.has('hospital') && elapsed > stop.dwell * 0.42)
          game.interact(true)
        if (stop.interact === 'puppy' && !game.puppyAdopted && elapsed > stop.dwell * 0.45) {
          game.adoptPuppy(false, true)
          game.pokes.set('puppy', game.time)
        }
        if (stop.ride === true && !game.riding && elapsed > stop.dwell * 0.48)
          game.mount()
        if (stop.ride === false && game.riding && elapsed > stop.dwell * 0.48)
          game.dismount()
        if (canTransform && stop.change && game.form !== stop.change && elapsed > stop.dwell * 0.49)
          game.transform()
        return idle
      }
      this.arrival = undefined
      this.index++
    }

    if (game.atEdge) {
      game.depart()
      return idle
    }
    // Ease into the tight two-subject shots. At 7 fps a full-speed frame
    // alone can carry the traveller half a metre past the intended mark.
    if (stop?.precise && stop.x > game.x && stop.x - game.x < 0.85)
      return { ...walk, right: Math.min(1, Math.max(0.12, (stop.x - game.x) * 1.65)) }

    const next = game.nextJump
    const chooseSky = !game.choice && game.x >= stations.adv - 1.03 && game.x < stations.adv
    if (game.grounded && (chooseSky || (next && next.x - game.x <= 0.78)))
      game.jump()
    return walk
  }
}
