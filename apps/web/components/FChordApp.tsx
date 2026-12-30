'use client'

import {
  closerGuitar,
  isPlayable,
  thirdFretMm,
  type ChordMode,
  type Guitar,
  type PlayableGuitar,
} from '@f-chord/core'
import { useEffect, useState } from 'react'
import { guessPxPerMm, savePxPerMm, savedPxPerMm } from '../lib/screen-scale'
import { guitarPath } from '../lib/site'
import { strum, wakeSound } from '../lib/sound'
import type { GuitarList } from '../server/guitars'
import { DoneScreen, type Done } from './DoneScreen'
import { FitScreen } from './FitScreen'
import { PlayScreen } from './PlayScreen'
import { StartScreen } from './StartScreen'

type Step =
  | { name: 'start' }
  | { name: 'fit' }
  | { name: 'play'; mode: ChordMode }
  | { name: 'done'; mode: ChordMode; done: Done }

const F_NOTES = [53, 57, 60, 65]

/** 기타 고르기 → 카드로 크기 맞추기 → 쉬운 F → 진짜 F */
export function FChordApp({ list, initialSlug }: { list: GuitarList; initialSlug?: string }) {
  const { guitars } = list
  const [guitar, setGuitar] = useState<Guitar>(
    () => guitars.find((g) => g.slug === initialSlug) ?? guitars[0]!,
  )
  const [step, setStep] = useState<Step>({ name: 'start' })
  const [pxPerMm, setPxPerMm] = useState<number | null>(null)

  useEffect(() => {
    scrollTo(0, 0)
  }, [step.name])

  const select = (next: Guitar) => {
    setGuitar(next)
    history.replaceState(null, '', guitarPath(next.slug))
  }
  const goStart = () => setStep({ name: 'start' })
  const goPlay = (mode: ChordMode) => setStep({ name: 'play', mode })

  const start = () => {
    wakeSound()
    const known = pxPerMm ?? savedPxPerMm()
    if (!known) return setStep({ name: 'fit' })
    setPxPerMm(known)
    goPlay('easy')
  }
  const held = (mode: ChordMode) => {
    const done: Done =
      mode === 'easy'
        ? { title: '잡았어요', button: '여섯 줄 다 잡기', onNext: () => goPlay('full') }
        : {
            title: '손이 닿아요',
            text: '매장에서도 이 모양으로 눌러 보세요.',
            button: '다른 기타 잡기',
            onNext: goStart,
          }
    setStep({ name: 'done', mode, done })
  }
  const tooFar = (current: PlayableGuitar, mode: ChordMode) => {
    const closer = closerGuitar(guitars, current)
    const done: Done = closer
      ? {
          title: `${thirdFretMm(current) - thirdFretMm(closer)}mm 더 가까운 기타`,
          text: closer.name,
          button: '잡아 보기',
          onNext: () => {
            select(closer)
            goPlay(mode)
          },
        }
      : { title: '세 손가락부터', button: '잡아 보기', onNext: () => goPlay('easy') }
    setStep({ name: 'done', mode, done })
  }

  return (
    <main className="app">
      {step.name === 'start' && (
        <StartScreen
          list={list}
          guitar={guitar}
          onSelect={(next) => {
            select(next)
            wakeSound()
            strum(F_NOTES, 0.05)
          }}
          onStart={start}
        />
      )}
      {step.name === 'fit' && (
        <FitScreen
          pxPerMm={pxPerMm ?? guessPxPerMm()}
          onFit={(value) => {
            savePxPerMm(value)
            setPxPerMm(value)
            goPlay('easy')
          }}
          onSkip={() => {
            setPxPerMm(guessPxPerMm())
            goPlay('easy')
          }}
        />
      )}
      {step.name === 'play' && isPlayable(guitar) && (
        <PlayScreen
          key={step.mode}
          guitar={guitar}
          mode={step.mode}
          pxPerMm={pxPerMm ?? guessPxPerMm()}
          onHeld={() => held(step.mode)}
          onTooFar={() => tooFar(guitar, step.mode)}
          onRefit={() => setStep({ name: 'fit' })}
          onHome={goStart}
        />
      )}
      {step.name === 'done' && <DoneScreen done={step.done} onRetry={() => goPlay(step.mode)} />}
    </main>
  )
}
