import { useEffect, useRef } from "react"

export const DARK_SAND_COLORS = [
  "#FDE68A",
  "#FBBF24",
  "#7dd3fc",
  "#e0f2fe",
  "#f5d0a9",
  "#fff7ed",
]

export const LIGHT_SAND_COLORS = [
  "#B45309",
  "#0369A1",
  "#C2410C",
  "#0F766E",
  "#78350F",
  "#475569",
]

const MAX_PARTICLES = 2600
const HOVER_SURFACE_SELECTOR = "button, a, input, textarea, select, [role='button'], article, .card"

export default function SandRipple({
  colors = DARK_SAND_COLORS,
  ringCount = 4,
  grainDensity = 1500,
  enableTrail = true,
  dragOnly = false,
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context || typeof window === "undefined") return
    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false

    const particles = []
    let animationFrameId = null
    let lastFrameTime = 0
    let isPointerDown = false
    let lastPosition = null
    let lastHoveredSurface = null
    let lastScrollY = window.scrollY

    const resizeCanvas = () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.2)
      canvas.width = Math.round(window.innerWidth * pixelRatio)
      canvas.height = Math.round(window.innerHeight * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    }

    const startAnimation = () => {
      if (animationFrameId === null) {
        animationFrameId = window.requestAnimationFrame(animate)
      }
    }

    const addParticle = (particle) => {
      if (particles.length >= MAX_PARTICLES) particles.shift()
      particles.push(particle)
    }

    const createSandRipple = (x, y, requestedRingCount = ringCount, requestedDensity = grainDensity) => {
      const safeRingCount = prefersReducedMotion
        ? 2
        : Math.max(1, Math.min(requestedRingCount, 4))
      const maxDensity = prefersReducedMotion ? 60 : 320
      const safeGrainDensity = Math.max(8, Math.min(requestedDensity, maxDensity))

      for (let ring = 0; ring < safeRingCount; ring += 1) {
        const count = safeGrainDensity + ring * 10
        const speed = 1.1 + ring * 0.12
        const ringRadius = prefersReducedMotion ? 10 : 0

        for (let index = 0; index < count; index += 1) {
          const angle = (Math.PI * 2 * index) / count + (Math.random() - 0.5) * 0.12
          const grainSpeed = prefersReducedMotion ? 0 : speed + (Math.random() - 0.5) * 0.12
          addParticle({
            x: x + Math.cos(angle) * ringRadius,
            y: y + Math.sin(angle) * ringRadius,
            vx: Math.cos(angle) * grainSpeed,
            vy: Math.sin(angle) * grainSpeed,
            size: Math.random() * 1 + 0.75,
            color: colors[Math.floor(Math.random() * colors.length)],
            alpha: prefersReducedMotion ? 0.9 : 0.85,
            delay: prefersReducedMotion ? 0 : ring * 60,
            decay: prefersReducedMotion ? 0.1 : 0.022,
          })
        }
      }

      startAnimation()
    }

    const handlePointerOver = (event) => {
      if (event.pointerType === "touch" || !(event.target instanceof Element)) return

      const surface = event.target.closest(HOVER_SURFACE_SELECTOR)
      if (!surface || surface === lastHoveredSurface) return

      lastHoveredSurface = surface
      createSandRipple(event.clientX, event.clientY, 1, 18)
    }

    const handlePointerOut = (event) => {
      if (!(event.target instanceof Element)) return

      const surface = event.target.closest(HOVER_SURFACE_SELECTOR)
      if (
        surface &&
        surface === lastHoveredSurface &&
        (!event.relatedTarget || !surface.contains(event.relatedTarget))
      ) {
        lastHoveredSurface = null
      }
    }

    const createSandTrail = (x, y, dx, dy) => {
      const speed = Math.min(Math.hypot(dx, dy), 25)

      const count = prefersReducedMotion
        ? 1
        : Math.min(3, Math.max(1, Math.ceil(speed / 10)))
      for (let index = 0; index < count; index += 1) {
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.2
        const drift = prefersReducedMotion
          ? 0
          : Math.random() * 0.3 + Math.max(speed, 2) * 0.015
        addParticle({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * drift,
          vy: Math.sin(angle) * drift,
          size: Math.random() * 0.8 + 1,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: prefersReducedMotion ? 0.9 : 0.85,
          delay: 0,
          decay: prefersReducedMotion ? 0.08 : 0.028,
        })
      }

      startAnimation()
    }

    const createCursorDust = (x, y) => {
      const count = prefersReducedMotion ? 4 : 6
      for (let index = 0; index < count; index += 1) {
        const angle = (Math.PI * 2 * index) / count + (Math.random() - 0.5) * 0.3
        const speed = prefersReducedMotion ? 0 : Math.random() * 0.35 + 0.45
        const spread = prefersReducedMotion ? 2 : 0
        addParticle({
          x: x + Math.cos(angle) * spread,
          y: y + Math.sin(angle) * spread,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() * 0.8 + 1.1,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 0.9,
          delay: 0,
          decay: prefersReducedMotion ? 0.08 : 0.028,
        })
      }

      startAnimation()
    }

    function animate(time) {
      animationFrameId = null
      const delta = lastFrameTime ? Math.min(time - lastFrameTime, 50) : 16.67
      const frameScale = delta / 16.67
      lastFrameTime = time
      context.clearRect(0, 0, window.innerWidth, window.innerHeight)

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const grain = particles[index]
        if (grain.delay > 0) {
          grain.delay -= delta
          continue
        }

        if (!prefersReducedMotion) {
          grain.x += grain.vx * frameScale
          grain.y += grain.vy * frameScale
          grain.vx *= 0.93 ** frameScale
          grain.vy *= 0.93 ** frameScale
        }
        grain.alpha -= grain.decay * frameScale

        if (grain.alpha <= 0) {
          particles.splice(index, 1)
          continue
        }

        context.globalAlpha = grain.alpha
        context.fillStyle = grain.color
        context.beginPath()
        context.arc(grain.x, grain.y, grain.size, 0, Math.PI * 2)
        context.fill()
      }

      context.globalAlpha = 1
      if (particles.length > 0) startAnimation()
      else lastFrameTime = 0
    }

    const handlePointerDown = (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return
      isPointerDown = true
      lastPosition = { x: event.clientX, y: event.clientY }
      createSandRipple(event.clientX, event.clientY)
    }

    const handlePointerUp = () => {
      isPointerDown = false
    }

    const handlePointerMove = (event) => {
      if (!enableTrail || (dragOnly && !isPointerDown)) return

      if (!lastPosition) {
        createCursorDust(event.clientX, event.clientY)
      } else {
        const dx = event.clientX - lastPosition.x
        const dy = event.clientY - lastPosition.y
        if (Math.hypot(dx, dy) > 0.5) {
          createSandTrail(event.clientX, event.clientY, dx, dy)
        }
      }
      lastPosition = { x: event.clientX, y: event.clientY }
    }

    const handleScroll = () => {
      const scrollDelta = window.scrollY - lastScrollY
      lastScrollY = window.scrollY
      for (const grain of particles) {
        grain.y -= scrollDelta * 0.18
        grain.vy -= scrollDelta * 0.008
      }
    }

    resizeCanvas()
    window.addEventListener("resize", resizeCanvas)
    window.addEventListener("pointerdown", handlePointerDown)
    window.addEventListener("pointerup", handlePointerUp)
    window.addEventListener("pointercancel", handlePointerUp)
    window.addEventListener("pointermove", handlePointerMove)
    window.addEventListener("pointerover", handlePointerOver)
    window.addEventListener("pointerout", handlePointerOut)
    window.addEventListener("scroll", handleScroll, { passive: true })

    return () => {
      window.removeEventListener("resize", resizeCanvas)
      window.removeEventListener("pointerdown", handlePointerDown)
      window.removeEventListener("pointerup", handlePointerUp)
      window.removeEventListener("pointercancel", handlePointerUp)
      window.removeEventListener("pointermove", handlePointerMove)
      window.removeEventListener("pointerover", handlePointerOver)
      window.removeEventListener("pointerout", handlePointerOut)
      window.removeEventListener("scroll", handleScroll)
      if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId)
      context.clearRect(0, 0, window.innerWidth, window.innerHeight)
    }
  }, [colors, ringCount, grainDensity, enableTrail, dragOnly])

  return (
    <canvas
      ref={canvasRef}
      className="sand-ripple-canvas"
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 2,
      }}
    />
  )
}
