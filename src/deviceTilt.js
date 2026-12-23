// Tilting the phone tilts what is on screen: the device's orientation sensor,
// read as a pair of angles around the position the phone was in when the hook
// switched on. Returns null until the sensor has actually reported something,
// so a computer, a phone without the sensor, or iOS (which only delivers these
// events after a permission prompt this app does not raise) all keep whatever
// the caller does without it.
import { useEffect, useState } from 'react'

const GAIN = 0.7        // degrees of tilt on screen per degree of the phone
const RECENTRE = 0.015  // share of the offset given back per reading, so a new resting angle becomes neutral
const STEP = 0.2        // smallest change worth a re-render, in degrees

export function useDeviceTilt(active, maxDeg) {
  const [tilt, setTilt] = useState(null)
  useEffect(() => {
    if (!active || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let base = null, last = null, frame = 0, pending = null
    const clamp = v => Math.max(-maxDeg, Math.min(maxDeg, v))
    const flush = () => {
      frame = 0
      if (!pending) return
      if (!last || Math.abs(pending.rx - last.rx) >= STEP || Math.abs(pending.ry - last.ry) >= STEP) {
        last = pending
        setTilt(pending)
      }
    }
    const onOrientation = e => {
      if (e.beta == null || e.gamma == null) return
      // beta: front-to-back, gamma: left-to-right, both for a phone held
      // upright; turn them to match how the screen is currently rotated.
      const angle = window.screen?.orientation?.angle ?? 0
      let x = e.gamma, y = e.beta
      if (angle === 90) { x = e.beta; y = -e.gamma }
      else if (angle === 270 || angle === -90) { x = -e.beta; y = e.gamma }
      else if (angle === 180) { x = -e.gamma; y = -e.beta }
      if (!base) base = { x, y }
      base.x += (x - base.x) * RECENTRE
      base.y += (y - base.y) * RECENTRE
      // The card leans against the phone's own tilt, as if it floated behind
      // the glass and stayed put while the phone moved around it.
      pending = { rx: clamp((y - base.y) * GAIN), ry: clamp(-(x - base.x) * GAIN) }
      if (!frame) frame = requestAnimationFrame(flush)
    }
    window.addEventListener('deviceorientation', onOrientation)
    return () => {
      window.removeEventListener('deviceorientation', onOrientation)
      if (frame) cancelAnimationFrame(frame)
      setTilt(null)
    }
  }, [active, maxDeg])
  return tilt
}
