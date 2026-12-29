import type { Journey, Movement } from './journey'
import { start, stations } from './level'

const idle: Movement = { right: 0, forward: 0, orbit: 0 }
const walk: Movement = { ...idle, right: 1 }

interface Stop {
  x: number
  dwell: number
  change?: 'xiaoyun' | 'traveller'
}

// Stop where both the character and their work fit in the shot. The pauses
// use simulation time, so a book, a pause or a hidden tab cannot skip a line.
const itinerary: Stop[] = [
  { x: start, dwell: 2.8 },
  { x: stations.joystick - 0.36, dwell: 2.9 },
  { x: stations.adv - 2.35, dwell: 2.5 },
  { x: stations.adv + 0.92, dwell: 1.8 },
  { x: stations.fan - 1.6, dwell: 2.4 },
  { x: stations.landing + 1.71, dwell: 3.1 },
  { x: stations.badge + 1.24, dwell: 1.35 },
  { x: stations.blog + 1.14, dwell: 2.3 },
  { x: stations.page + 1.35, dwell: 1.45 },
  { x: stations.cookStart + 0.39, dwell: 2.0 },
  { x: stations.cook - 1.07, dwell: 2.15 },
  { x: stations.kitchen - 1.56, dwell: 3.7 },
  { x: stations.diary - 1.15, dwell: 2.2 },
  { x: stations.diary + 1.22, dwell: 2.0 },
  { x: stations.yun + 0.66, dwell: 5.15, change: 'xiaoyun' },
  { x: stations.games + 0.57, dwell: 3.1 },
  { x: stations.torch + 1.12, dwell: 1.72 },
  { x: stations.wechat + 1.69, dwell: 2.5 },
  { x: stations.envelope + 1.44, dwell: 2.72, change: 'traveller' },
  { x: stations.yearbook + 0.5, dwell: 3.75 },
  { x: stations.threshold - 0.4, dwell: 2.35 },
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
    const next = game.nextJump
    const chooseSky = !game.choice && game.x >= stations.adv - 1.03 && game.x < stations.adv
    if (game.grounded && (chooseSky || (next && next.x - game.x <= 0.78)))
      game.jump()
    return walk
  }
}
