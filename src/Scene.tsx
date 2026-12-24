import { useEffect, useRef, useState } from 'react'
import { calm, useStill } from './ui.tsx'

const FILES = import.meta.glob<string>('./assets/scenes/*', { eager: true, query: '?url', import: 'default' })
const file = (name: string) => FILES[`./assets/scenes/${name}`]

/** A short silent loop. The still picture shows first, and the loop is fetched and played only while it is on screen. */
export function Scene({ name, alt }: { name: string; alt: string }) {
  const box = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [near, setNear] = useState(false)
  const [fetched, setFetched] = useState(false)
  const still = useStill()
  useEffect(() => {
    if (calm()) return
    const watch = new IntersectionObserver(([e]) => { setNear(e.isIntersecting); if (e.isIntersecting) setFetched(true) }, { rootMargin: '80px' })
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [])
  const show = fetched && !calm()
  useEffect(() => {
    const v = video.current
    if (!v) return
    // Some browsers refuse to play without a tap. The still picture stays in that case.
    if (near && !still) v.play().catch(() => {})
    else v.pause()
  }, [near, still, show])
  return (
    <div className="scene-loop" ref={box}>
      <img src={file(`${name}.webp`)} alt={alt} width="720" height="540" loading="lazy" />
      {show && <video ref={video} src={file(`${name}.mp4`)} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} disablePictureInPicture />}
    </div>
  )
}
