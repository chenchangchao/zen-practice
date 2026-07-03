"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react"

const playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 2]

type ZenAudioPlayerProps = {
  src: string
  title?: string
  provider?: string
  voice?: string
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00"

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")

  return `${minutes}:${remainingSeconds}`
}

export default function ZenAudioPlayer({
  src,
  title = "清音伴诵",
  provider = "Edge-TTS",
  voice,
}: ZenAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1)

  const togglePlay = async () => {
    const audio = audioRef.current
    if (!audio) return

    if (audio.paused) {
      await audio.play()
      setIsPlaying(true)
      return
    }

    audio.pause()
    setIsPlaying(false)
  }

  const replay = async () => {
    const audio = audioRef.current
    if (!audio) return

    audio.currentTime = 0
    setCurrentTime(0)
    await audio.play()
    setIsPlaying(true)
  }

  const seek = (value: string) => {
    const audio = audioRef.current
    if (!audio) return

    const nextTime = Number(value)
    audio.currentTime = nextTime
    setCurrentTime(nextTime)
  }

  const changePlaybackRate = (value: string) => {
    const nextRate = Number(value)
    const audio = audioRef.current

    setPlaybackRate(nextRate)
    if (audio) audio.playbackRate = nextRate
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const syncTime = () => setCurrentTime(audio.currentTime)
    const syncDuration = () => setDuration(audio.duration)
    const handleEnded = () => setIsPlaying(false)

    audio.playbackRate = playbackRate
    audio.addEventListener("timeupdate", syncTime)
    audio.addEventListener("loadedmetadata", syncDuration)
    audio.addEventListener("durationchange", syncDuration)
    audio.addEventListener("ended", handleEnded)

    return () => {
      audio.removeEventListener("timeupdate", syncTime)
      audio.removeEventListener("loadedmetadata", syncDuration)
      audio.removeEventListener("durationchange", syncDuration)
      audio.removeEventListener("ended", handleEnded)
    }
  }, [playbackRate])

  const progressMax = duration || 0
  const audioMeta = ["AI 音频朗读", provider, voice].filter(Boolean).join(" · ")

  return (
    <section className="my-8 rounded-2xl border border-border/60 bg-background/80 px-5 py-5 shadow-sm sm:px-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={togglePlay}
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-foreground text-background shadow-md transition-opacity hover:opacity-85"
          aria-label={isPlaying ? "暂停朗读" : "播放朗读"}
        >
          {isPlaying ? <Pause className="h-7 w-7" /> : <Play className="h-7 w-7 translate-x-0.5" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-base font-semibold tracking-wider text-foreground">
                <Volume2 className="h-5 w-5 shrink-0" />
                <span className="truncate">朗读：{title}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{audioMeta}</p>
            </div>

            <div className="flex shrink-0 items-center gap-3 text-sm text-muted-foreground">
              <span className="tabular-nums">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
              <button
                type="button"
                onClick={replay}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted"
              >
                <RotateCcw className="h-4 w-4" />
                重播
              </button>
              <select
                value={playbackRate}
                onChange={(event) => changePlaybackRate(event.target.value)}
                className="h-10 rounded-full border border-border bg-background px-3 text-sm font-medium text-foreground shadow-sm outline-none transition-colors hover:bg-muted"
                aria-label="播放速度"
              >
                {playbackRates.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}x
                  </option>
                ))}
              </select>
            </div>
          </div>

          <input
            type="range"
            min="0"
            max={progressMax}
            step="0.1"
            value={Math.min(currentTime, progressMax)}
            onChange={(event) => seek(event.target.value)}
            className="h-2 w-full accent-foreground"
            aria-label="朗读进度"
          />
        </div>
      </div>

      <audio ref={audioRef} src={src} preload="metadata" />
    </section>
  )
}
