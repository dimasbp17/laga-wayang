import { useEffect } from 'react'
import { setSound } from './game/game'
import { setMusic } from './game/music'
import { useApp, useLaga } from './store'
import { Fight } from './ui/Fight'
import { Pick } from './ui/Pick'
import { Title } from './ui/Title'

const SCREENS = { title: Title, pick: Pick, fight: Fight }

export default function App() {
  const { screen, opened } = useApp()
  const Screen = SCREENS[screen]
  const sound = useLaga((s) => s.sound)
  useEffect(() => setSound(sound), [sound])
  // Musik menu; saat bertarung hanya bunyi pertarungan
  const music = opened && screen !== 'fight'
  useEffect(() => {
    setMusic(music)
    return () => setMusic(false)
  }, [music])
  return <Screen />
}
