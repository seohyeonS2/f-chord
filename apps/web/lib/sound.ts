// 녹음 파일 없이 줄 튕기는 소리를 만든다(Karplus-Strong).
let context: AudioContext | null = null
let ringing: GainNode[] = []

/** 브라우저는 누르는 순간에만 소리를 켤 수 있어서, 클릭 처리 안에서 부른다. */
export function wakeSound() {
  context ??= new AudioContext()
  void context.resume()
}

export function hush() {
  for (const gain of ringing) gain.gain.setTargetAtTime(0, context!.currentTime, 0.03)
  ringing = []
}

/** 음(MIDI)을 차례로 튕긴다. */
export function strum(notes: number[], gapSeconds = 0.035) {
  if (!context) return
  hush()
  notes.forEach((note, i) => pluck(context!, note, i * gapSeconds))
}

function pluck(ac: AudioContext, midi: number, delay: number) {
  const rate = ac.sampleRate
  const period = Math.round(rate / (440 * 2 ** ((midi - 69) / 12)))
  const buffer = ac.createBuffer(1, Math.floor(rate * 2.6), rate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] =
      i < period
        ? Math.random() * 2 - 1
        : (data[i - period]! + data[i - period + (i > period ? -1 : 0)]!) * 0.498
  }

  const source = ac.createBufferSource()
  source.buffer = buffer
  const lowpass = ac.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 3200
  const gain = ac.createGain()
  gain.gain.value = 0.2
  source.connect(lowpass).connect(gain).connect(ac.destination)
  source.start(ac.currentTime + delay)
  ringing.push(gain)
}
