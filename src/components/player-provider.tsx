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
import { getEpisode, type Episode } from '~/lib/archive'
import { episodeLongDate } from '~/lib/dates'
import { SITE, audioUrl } from '~/lib/site'

const SPEEDS = [1, 1.25, 1.5, 2, 0.75] as const
const LISTENING_PROGRESS_KEY = 'la-segona-hora:listening-progress:v1'

export type ListeningProgress = {
  position: number
  duration: number
  completed: boolean
  updatedAt: number
  completedAt?: number
}

type PlayerContextValue = {
  current: Episode | null
  isPlaying: boolean
  isLoading: boolean
  currentTime: number
  duration: number
  speed: number
  error: string | null
  progressByDate: Record<string, ListeningProgress>
  isCurrent: (date: string) => boolean
  playEpisode: (episode: Episode) => void
  markEpisodeCompleted: (date: string, completed: boolean) => void
  toggle: () => void
  seek: (seconds: number) => void
  skip: (seconds: number) => void
  cycleSpeed: () => void
  close: () => void
}

const PlayerContext = createContext<PlayerContextValue | null>(null)

function readListeningProgress(): Record<string, ListeningProgress> {
  try {
    const raw = window.localStorage.getItem(LISTENING_PROGRESS_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}

    const records: Record<string, ListeningProgress> = {}
    for (const [date, value] of Object.entries(parsed)) {
      const episode = getEpisode(date)
      if (!episode || !value || typeof value !== 'object') continue
      const record = value as Partial<ListeningProgress>
      if (typeof record.position !== 'number' || !Number.isFinite(record.position)) {
        continue
      }
      const savedDuration =
        typeof record.duration === 'number' && Number.isFinite(record.duration)
          ? Math.max(record.duration, 0)
          : episode.duration
      const duration = savedDuration || episode.duration
      const position = Math.min(Math.max(record.position, 0), duration)
      const completed = record.completed === true || position / duration >= 0.9
      const updatedAt =
        typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt)
          ? record.updatedAt
          : 0
      const completedAt =
        typeof record.completedAt === 'number' && Number.isFinite(record.completedAt)
          ? record.completedAt
          : completed
            ? updatedAt
            : undefined
      records[date] = {
        position,
        duration,
        completed,
        updatedAt,
        ...(completedAt ? { completedAt } : {}),
      }
    }
    return records
  } catch {
    return {}
  }
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [current, setCurrent] = useState<Episode | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [progressByDate, setProgressByDate] = useState<
    Record<string, ListeningProgress>
  >({})
  const currentRef = useRef<Episode | null>(null)
  const progressByDateRef = useRef<Record<string, ListeningProgress>>({})
  const currentTimeRef = useRef(0)
  const durationRef = useRef(0)
  const pendingSeekRef = useRef<{ date: string; position: number } | null>(null)
  const lastSavedSecondRef = useRef(-1)
  const ignoreNextPauseRef = useRef(false)
  const progressLoadedRef = useRef(false)

  const loadSavedProgress = useCallback(() => {
    if (progressLoadedRef.current) return
    const savedProgress = readListeningProgress()
    progressByDateRef.current = savedProgress
    progressLoadedRef.current = true
    setProgressByDate(savedProgress)
  }, [])

  useEffect(() => loadSavedProgress(), [loadSavedProgress])

  const saveProgress = useCallback(
    (
      episode: Episode,
      position: number,
      duration: number,
      forceCompleted?: boolean,
    ) => {
      loadSavedProgress()
      const previous = progressByDateRef.current[episode.date]
      const safeDuration =
        Number.isFinite(duration) && duration > 0
          ? duration
          : previous?.duration || episode.duration
      const safePosition = Math.min(Math.max(position || 0, 0), safeDuration)
      const crossedThreshold = safeDuration > 0 && safePosition / safeDuration >= 0.9
      const completed = forceCompleted ?? (previous?.completed || crossedThreshold)
      const now = Date.now()
      const completedAt = completed
        ? previous?.completedAt || now
        : undefined
      const nextRecord: ListeningProgress = {
        position: safePosition,
        duration: safeDuration,
        completed,
        updatedAt: now,
        ...(completedAt ? { completedAt } : {}),
      }
      const next = { ...progressByDateRef.current, [episode.date]: nextRecord }
      progressByDateRef.current = next
      setProgressByDate(next)
      try {
        window.localStorage.setItem(LISTENING_PROGRESS_KEY, JSON.stringify(next))
      } catch {
        // Playback still works if browser storage is unavailable or full.
      }
    },
    [loadSavedProgress],
  )

  const saveCurrentProgress = useCallback(() => {
    const episode = currentRef.current
    const audio = audioRef.current
    if (!episode || !audio) return
    const audioDuration =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : durationRef.current || episode.duration
    saveProgress(episode, audio.currentTime || currentTimeRef.current, audioDuration)
  }, [saveProgress])

  const markEpisodeCompleted = useCallback(
    (date: string, completed: boolean) => {
      loadSavedProgress()
      const episode = getEpisode(date)
      if (!episode) return
      const audio = audioRef.current
      if (completed) {
        saveProgress(episode, episode.duration, episode.duration, true)
        return
      }

      if (currentRef.current?.date === date && audio) {
        try {
          audio.currentTime = 0
        } catch {
          // Ignore seeking errors before metadata is ready.
        }
        currentTimeRef.current = 0
        setCurrentTime(0)
      }
      saveProgress(episode, 0, episode.duration, false)
    },
    [loadSavedProgress, saveProgress],
  )

  const playEpisode = useCallback(
    (episode: Episode) => {
      const audio = audioRef.current
      if (!audio) return

      if (currentRef.current?.date === episode.date) {
        if (audio.paused) {
          setError(null)
          void audio.play().catch(() => {
            setIsPlaying(false)
            setError("No s'ha pogut iniciar la reproducció.")
          })
        } else {
          saveCurrentProgress()
          audio.pause()
        }
        return
      }

      loadSavedProgress()
      saveCurrentProgress()
      const saved = progressByDateRef.current[episode.date]
      const resumePosition = saved?.completed
        ? 0
        : Math.min(Math.max(saved?.position ?? 0, 0), episode.duration)
      ignoreNextPauseRef.current = true
      audio.pause()
      currentRef.current = episode
      currentTimeRef.current = resumePosition
      durationRef.current = episode.duration
      pendingSeekRef.current =
        resumePosition > 0
          ? { date: episode.date, position: resumePosition }
          : null
      lastSavedSecondRef.current = -1
      setCurrent(episode)
      setIsPlaying(true)
      setIsLoading(true)
      setCurrentTime(resumePosition)
      setDuration(episode.duration)
      setError(null)

      audio.src = audioUrl(episode.audioKey)
      audio.playbackRate = speed
      audio.load()
      saveProgress(episode, resumePosition, episode.duration)
      void audio.play().catch(() => {
        ignoreNextPauseRef.current = false
        setIsPlaying(false)
        setIsLoading(false)
        setError(
          "No s'ha pogut carregar l'àudio. Torna-ho a provar d'aquí a uns instants.",
        )
      })
    },
    [loadSavedProgress, saveCurrentProgress, saveProgress, speed],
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
      saveCurrentProgress()
      audio.pause()
    }
  }, [current, saveCurrentProgress])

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
        currentTimeRef.current = next
        setCurrentTime(next)
        saveCurrentProgress()
      } catch {
        // Ignore seeking errors before metadata is ready.
      }
    },
    [current, saveCurrentProgress],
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
      saveCurrentProgress()
      ignoreNextPauseRef.current = true
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
    currentRef.current = null
    currentTimeRef.current = 0
    durationRef.current = 0
    pendingSeekRef.current = null
    setCurrent(null)
    setIsPlaying(false)
    setIsLoading(false)
    setCurrentTime(0)
    setDuration(0)
    setError(null)
  }, [saveCurrentProgress])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const onTimeUpdate = () => {
      const time = audio.currentTime || 0
      currentTimeRef.current = time
      setCurrentTime(time)
      const episode = currentRef.current
      if (!episode) return
      const total = Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : durationRef.current || episode.duration
      if (pendingSeekRef.current?.date === episode.date) {
        currentTimeRef.current = pendingSeekRef.current.position
        setCurrentTime(pendingSeekRef.current.position)
        return
      }
      const second = Math.floor(time)
      const completed = progressByDateRef.current[episode.date]?.completed
      if (second % 5 === 0 && second !== lastSavedSecondRef.current) {
        lastSavedSecondRef.current = second
        saveProgress(episode, time, total)
      } else if (!completed && total > 0 && time / total >= 0.9) {
        lastSavedSecondRef.current = second
        saveProgress(episode, time, total, true)
      }
    }
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        durationRef.current = audio.duration
        setDuration(audio.duration)
      }
      const pendingSeek = pendingSeekRef.current
      if (pendingSeek && pendingSeek.date === currentRef.current?.date) {
        const seekPosition = Math.min(pendingSeek.position, audio.duration || pendingSeek.position)
        try {
          audio.currentTime = seekPosition
          currentTimeRef.current = seekPosition
          setCurrentTime(seekPosition)
        } catch {
          // Ignore seeking errors before metadata is ready.
        }
        pendingSeekRef.current = null
      }
      setIsLoading(false)
    }
    const onDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        durationRef.current = audio.duration
        setDuration(audio.duration)
      }
    }
    const onPlay = () => {
      ignoreNextPauseRef.current = false
      setIsPlaying(true)
      setIsLoading(false)
      setError(null)
    }
    const onPause = () => {
      setIsPlaying(false)
      if (ignoreNextPauseRef.current) {
        ignoreNextPauseRef.current = false
        return
      }
      saveCurrentProgress()
    }
    const onWaiting = () => setIsLoading(true)
    const onPlaying = () => {
      setIsLoading(false)
      setIsPlaying(true)
    }
    const onEnded = () => {
      setIsPlaying(false)
      setIsLoading(false)
      const total = audio.duration || durationRef.current || 0
      currentTimeRef.current = total
      setCurrentTime(total)
      const episode = currentRef.current
      if (episode) saveProgress(episode, total, total, true)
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
    window.addEventListener('pagehide', saveCurrentProgress)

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
      window.removeEventListener('pagehide', saveCurrentProgress)
    }
  }, [saveCurrentProgress, saveProgress])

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
      progressByDate,
      isCurrent: (date: string) => current?.date === date,
      playEpisode,
      markEpisodeCompleted,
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
      progressByDate,
      playEpisode,
      markEpisodeCompleted,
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
