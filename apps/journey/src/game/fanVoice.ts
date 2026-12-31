// Talk into the fan — local-only Web Audio blade-chopper adapted from
// ElpsyCN/electric-fan/src/composables/voice.ts. Audio never leaves the device.
// Includes a zero-permission synthesized vocal-formant "啊——" fallback.

const MAX_SECONDS = 6

let ctx: AudioContext | undefined
let stream: MediaStream | undefined
let recorder: MediaRecorder | undefined
let chunks: Blob[] = []
let chop: GainNode | undefined
let depth: GainNode | undefined
let lfo: OscillatorNode | undefined
let playing: AudioScheduledSourceNode | undefined
let stopTimer: number | undefined
let currentRatio = 0.6
let appliedRatio = -1

function ensureContext(): AudioContext | undefined {
  if (typeof window === 'undefined' || !window.AudioContext)
    return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended')
    void ctx.resume().catch(() => {})
  return ctx
}

function ensureChain(audio: AudioContext) {
  if (chop)
    return chop
  chop = audio.createGain()
  depth = audio.createGain()
  lfo = audio.createOscillator()
  // Rounded square wave chops the signal at blade-pass rate without harsh clicks.
  lfo.setPeriodicWave(audio.createPeriodicWave(
    new Float32Array([0, 0, 0, 0, 0, 0]),
    new Float32Array([0, 1, 0, 1 / 3, 0, 1 / 5]),
  ))
  lfo.connect(depth).connect(chop.gain)
  lfo.start()
  const compressor = audio.createDynamicsCompressor()
  compressor.threshold.value = -24
  compressor.ratio.value = 4
  const loud = audio.createGain()
  loud.gain.value = 1.65
  chop.connect(compressor).connect(loud).connect(audio.destination)
  setFanVoiceSpeed(currentRatio)
  return chop
}

export function setFanVoiceSpeed(ratio: number) {
  const clamped = Math.max(0, Math.min(1, ratio))
  currentRatio = clamped
  if (!ctx || !chop || !depth || !lfo)
    return
  if (clamped === appliedRatio)
    return
  appliedRatio = clamped
  const amount = clamped < 0.03 ? 0 : 0.8 + 0.15 * clamped
  const now = ctx.currentTime
  chop.gain.setTargetAtTime(1 - amount / 2, now, 0.05)
  depth.gain.setTargetAtTime(amount / 2, now, 0.05)
  lfo.frequency.setTargetAtTime(12 + 33 * clamped, now, 0.05)
}

function stopPlayback() {
  try {
    playing?.stop()
  }
  catch {}
  playing = undefined
}

export function playSynthAh(fanSpeed: number, duration = 1.35): Promise<void> {
  const audio = ensureContext()
  if (!audio)
    return Promise.resolve()
  stopPlayback()
  setFanVoiceSpeed(Math.max(1, fanSpeed) / 3)
  const target = ensureChain(audio)
  const now = audio.currentTime
  const osc = audio.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(215, now)
  osc.frequency.exponentialRampToValueAtTime(232, now + 0.18)
  osc.frequency.linearRampToValueAtTime(208, now + duration)

  // Two vocal formants approximate an open "啊——" vowel through the spinning blades.
  const f1 = audio.createBiquadFilter()
  f1.type = 'bandpass'
  f1.frequency.value = 730
  f1.Q.value = 4.2
  const f2 = audio.createBiquadFilter()
  f2.type = 'bandpass'
  f2.frequency.value = 1090
  f2.Q.value = 5.4
  const mix = audio.createGain()
  mix.gain.setValueAtTime(0, now)
  mix.gain.linearRampToValueAtTime(0.45, now + 0.06)
  mix.gain.setValueAtTime(0.42, now + duration - 0.18)
  mix.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(f1).connect(mix)
  osc.connect(f2).connect(mix)
  mix.connect(target)
  playing = osc

  return new Promise((resolve) => {
    osc.onended = () => {
      osc.disconnect()
      f1.disconnect()
      f2.disconnect()
      mix.disconnect()
      if (playing === osc)
        playing = undefined
      resolve()
    }
    osc.start(now)
    osc.stop(now + duration)
  })
}

export async function startMicRecording(onLimit: () => void): Promise<boolean> {
  const audio = ensureContext()
  if (!audio || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined')
    return false
  try {
    if (!stream?.active) {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
    }
  }
  catch {
    return false
  }
  stopPlayback()
  chunks = []
  try {
    recorder = new MediaRecorder(stream)
    recorder.ondataavailable = event => event.data.size && chunks.push(event.data)
    recorder.start()
    stopTimer = window.setTimeout(onLimit, MAX_SECONDS * 1000)
    return true
  }
  catch {
    return false
  }
}

export async function finishMicRecording(fanSpeed: number): Promise<boolean> {
  window.clearTimeout(stopTimer)
  const active = recorder
  recorder = undefined
  if (!active || active.state === 'inactive' || !ctx)
    return false
  const audio = ctx
  const stopped = new Promise(resolve => active.addEventListener('stop', resolve, { once: true }))
  active.stop()
  await stopped
  if (!chunks.length)
    return false
  try {
    const buffer = await audio.decodeAudioData(await new Blob(chunks, { type: active.mimeType }).arrayBuffer())
    if (buffer.duration < 0.2)
      return false
    setFanVoiceSpeed(Math.max(1, fanSpeed) / 3)
    const source = audio.createBufferSource()
    source.buffer = buffer
    source.connect(ensureChain(audio))
    playing = source
    await new Promise<void>((resolve) => {
      source.onended = () => {
        source.disconnect()
        if (playing === source)
          playing = undefined
        resolve()
      }
      source.start()
    })
    return true
  }
  catch {
    return false
  }
}

export function disposeFanVoice() {
  window.clearTimeout(stopTimer)
  if (recorder?.state === 'recording')
    recorder.stop()
  recorder = undefined
  stopPlayback()
  stream?.getTracks().forEach(track => track.stop())
  stream = undefined
  chop?.disconnect()
  depth?.disconnect()
  lfo?.stop()
  lfo?.disconnect()
  chop = depth = lfo = undefined
  appliedRatio = -1
  if (ctx) {
    void ctx.close().catch(() => {})
    ctx = undefined
  }
}
