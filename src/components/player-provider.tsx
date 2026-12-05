import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Episode } from '~/lib/archive'
import { episodeLongDate } from '~/lib/dates'
import { SITE, audioUrl } from '~/lib/site'

const SPEEDS = [1, 1.25, 1.5, 2, 0.75] as const

type PlayerContextValue = {
  current: Episode | null
  isPlaying: boolean
  isLoading: boolean
  currentTime: number
  duration: number
  speed: number
  error: string | null
  isCurrent: (date: string) => boolean
  playEpisode: (episode: Episode) => void
  toggle: () => void
  seek: (seconds: number) => void
  skip: (seconds: number) => void
  cycleSpeed: () => void
  close: () => void
}

const PlayerContext = createContext<PlayerContextValue | null>(null)

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [current, setCurrent] = useState<Episode | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [error, setError] = useState<string | null>(null)

  const playEpisode = useCallback(
    (episode: Episode) => {
      const audio = audioRef.current
      if (!audio) return

      if (current?.date === episode.date) {
        if (audio.paused) {
          setError(null)
          void audio.play().catch(() => {
            setIsPlaying(false)
            setError("No s'ha pogut iniciar la reproducció.")
          })
        } else {
          audio.pause()
        }
        return
      }

      setCurrent(episode)
      setIsPlaying(true)
      setIsLoading(true)
      setCurrentTime(0)
      setDuration(episode.duration)
      setError(null)

      audio.pause()
      audio.src = audioUrl(episode.audioKey)
      audio.playbackRate = speed
      audio.load()
      void audio.play().catch(() => {
        setIsPlaying(false)
        setIsLoading(false)
        setError(
          "No s'ha pogut carregar l'àudio. Torna-ho a provar d'aquí a uns instants.",
        )
      })
    },
    [current?.date, speed],
  )

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio || !current) return
    if (audio.paused) {
      setError(null)
      void audio.play().catch(() => {
        setIsPlaying(false)
        setError("No s'ha pogut iniciar la reproducció.")
      })
    } else {
      audio.pause()
    }
  }, [current])

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioRef.current
      if (!audio || !current) return
      const total = Number.isFinite(audio.duration)
        ? audio.duration
        : current.duration
      const next = Math.min(Math.max(seconds, 0), total || 0)
      try {
        audio.currentTime = next
        setCurrentTime(next)
      } catch {
        // Ignore seeking errors before metadata is ready.
      }
    },
    [current],
  )

  const skip = useCallback(
    (seconds: number) => {
      const audio = audioRef.current
      if (!audio) return
      seek(audio.currentTime + seconds)
    },
    [seek],
  )

  const cycleSpeed = useCallback(() => {
    setSpeed((previous) => {
      const index = SPEEDS.indexOf(previous as (typeof SPEEDS)[number])
      const next = SPEEDS[(index + 1) % SPEEDS.length]
      if (audioRef.current) audioRef.current.playbackRate = next
      return next
    })
  }, [])

  const close = useCallback(() => {
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
    setCurrent(null)
    setIsPlaying(false)
    setIsLoading(false)
    setCurrentTime(0)
    setDuration(0)
    setError(null)
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0)
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration)
      }
      setIsLoading(false)
    }
    const onDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration)
      }
    }
    const onPlay = () => {
      setIsPlaying(true)
      setIsLoading(false)
      setError(null)
    }
    const onPause = () => setIsPlaying(false)
    const onWaiting = () => setIsLoading(true)
    const onPlaying = () => {
      setIsLoading(false)
      setIsPlaying(true)
    }
    const onEnded = () => {
      setIsPlaying(false)
      setIsLoading(false)
      setCurrentTime(audio.duration || 0)
    }
    const onError = () => {
      setIsPlaying(false)
      setIsLoading(false)
      setError(
        "No s'ha pogut carregar l'àudio. Torna-ho a provar d'aquí a uns instants.",
      )
    }

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('durationchange', onDurationChange)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('waiting', onWaiting)
    audio.addEventListener('playing', onPlaying)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('durationchange', onDurationChange)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('waiting', onWaiting)
      audio.removeEventListener('playing', onPlaying)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
    }
  }, [])

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return
    }
    if (!current) {
      navigator.mediaSession.metadata = null
      return
    }

    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'Programa Complet',
      artist: SITE.name,
      album: episodeLongDate(current),
      artwork: [
        {
          src: SITE.ogImage,
          sizes: '1200x630',
          type: 'image/jpeg',
        },
      ],
    })

    navigator.mediaSession.setActionHandler('play', toggle)
    navigator.mediaSession.setActionHandler('pause', toggle)
    navigator.mediaSession.setActionHandler('seekbackward', () => skip(-10))
    navigator.mediaSession.setActionHandler('seekforward', () => skip(30))

    return () => {
      navigator.mediaSession.setActionHandler('play', null)
      navigator.mediaSession.setActionHandler('pause', null)
      navigator.mediaSession.setActionHandler('seekbackward', null)
      navigator.mediaSession.setActionHandler('seekforward', null)
    }
  }, [current, skip, toggle])

  const value = useMemo<PlayerContextValue>(
    () => ({
      current,
      isPlaying,
      isLoading,
      currentTime,
      duration,
      speed,
      error,
      isCurrent: (date: string) => current?.date === date,
      playEpisode,
      toggle,
      seek,
      skip,
      cycleSpeed,
      close,
    }),
    [
      current,
      isPlaying,
      isLoading,
      currentTime,
      duration,
      speed,
      error,
      playEpisode,
      toggle,
      seek,
      skip,
      cycleSpeed,
      close,
    ],
  )

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="none" className="hidden" />
    </PlayerContext.Provider>
  )
}

export function usePlayer() {
  const context = useContext(PlayerContext)
  if (!context) {
    throw new Error('usePlayer must be used inside PlayerProvider')
  }
  return context
}
