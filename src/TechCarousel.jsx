import { useEffect, useRef, useState } from 'react'

export default function TechCarousel({ items }) {
  const viewportRef = useRef(null)
  const stageRef = useRef(null)
  const cardRefs = useRef([])
  const offsetRef = useRef(0)
  const targetOffsetRef = useRef(null)
  const velocityRef = useRef(0)
  const hoveredRef = useRef(-1)
  const hoverPausedRef = useRef(false)
  const dragRef = useRef({ active: false, moved: false, captured: false, pointerId: null, startX: 0, lastX: 0, lastTime: 0 })
  const resumeAtRef = useRef(0)
  const [hovered, setHovered] = useState(-1)

  const getStep = () => {
    const stageW = stageRef.current?.clientWidth || 1000
    const isMobile = stageW < 640
    return { stageW, isMobile, cardW: isMobile ? 148 : 196, step: (isMobile ? 148 : 196) + (isMobile ? 22 : 34) }
  }

  useEffect(() => {
    const stage = stageRef.current
    const viewport = viewportRef.current
    if (!stage || !viewport) return

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let rafId = 0
    let lastTime = performance.now()

    const updateCards = () => {
      const { stageW, isMobile, step } = getStep()
      const total = items.length * step
      const halfSpan = Math.min(stageW * 0.54, 600)
      const maxTilt = isMobile ? 22 : 34

      for (let i = 0; i < items.length; i++) {
        const el = cardRefs.current[i]
        if (!el) continue
        const raw = ((i * step - offsetRef.current) % total + total + total / 2) % total - total / 2
        const t = Math.max(-1, Math.min(1, raw / halfSpan))
        const abs = Math.abs(t)
        const isCenter = Math.abs(raw) < step * 0.52

        el.style.setProperty('--tx', `${raw.toFixed(1)}px`)
        el.classList.toggle('is-center', isCenter)

        if (hoveredRef.current === i && !dragRef.current.active) continue

        const scale = 1.12 - abs * 0.32
        const rotY = -t * maxTilt
        const z = (1 - abs) * 72 - abs * 42
        const opacity = abs > 0.96 ? 0 : Math.max(0.26, 1 - Math.pow(abs, 1.55) * 0.74)

        el.style.transform = `translate3d(calc(${raw.toFixed(1)}px - 50%), -50%, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`
        el.style.zIndex = String(Math.round((1 - abs) * 100))
        el.style.opacity = opacity.toFixed(3)
      }
    }

    const onWheel = e => {
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey
      if (!horiz) return
      e.preventDefault()
      const delta = e.deltaX || e.deltaY
      targetOffsetRef.current = null
      velocityRef.current = 0
      offsetRef.current += delta * 1.1
      resumeAtRef.current = performance.now() + 1400
    }

    viewport.addEventListener('wheel', onWheel, { passive: false })
    updateCards()

    const tick = now => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      if (targetOffsetRef.current != null) {
        const diff = targetOffsetRef.current - offsetRef.current
        if (Math.abs(diff) < 0.6) {
          offsetRef.current = targetOffsetRef.current
          targetOffsetRef.current = null
        } else {
          offsetRef.current += diff * Math.min(1, dt * 8.5)
        }
      } else if (!dragRef.current.active) {
        if (Math.abs(velocityRef.current) > 4) {
          offsetRef.current += velocityRef.current * dt
          velocityRef.current *= Math.pow(0.04, dt)
        } else {
          velocityRef.current = 0
          const canAuto = !hoverPausedRef.current && !reduceMotion && now > resumeAtRef.current
          if (canAuto) offsetRef.current += 62 * dt
        }
      }

      updateCards()
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      viewport.removeEventListener('wheel', onWheel)
    }
  }, [items.length])

  const nudge = dir => {
    const { step } = getStep()
    const base = targetOffsetRef.current ?? offsetRef.current
    targetOffsetRef.current = Math.round(base / step) * step + dir * step
    velocityRef.current = 0
    resumeAtRef.current = performance.now() + 2000
  }

  const centerCard = idx => {
    const { step } = getStep()
    const total = items.length * step
    const raw = ((idx * step - offsetRef.current) % total + total + total / 2) % total - total / 2
    targetOffsetRef.current = offsetRef.current + raw
    velocityRef.current = 0
    resumeAtRef.current = performance.now() + 2200
  }

  const enter = idx => {
    if (dragRef.current.active) return
    hoveredRef.current = idx
    hoverPausedRef.current = true
    setHovered(idx)
  }

  const leave = () => {
    hoveredRef.current = -1
    hoverPausedRef.current = false
    setHovered(-1)
  }

  const onPointerDown = e => {
    if (e.button !== undefined && e.button !== 0) return
    dragRef.current = { active: true, moved: false, captured: false, pointerId: e.pointerId, startX: e.clientX, lastX: e.clientX, lastTime: performance.now() }
    targetOffsetRef.current = null
    velocityRef.current = 0
  }

  const onPointerMove = e => {
    if (!dragRef.current.active) return
    const now = performance.now()
    const dx = e.clientX - dragRef.current.lastX
    const dt = Math.max(0.008, (now - dragRef.current.lastTime) / 1000)
    if (!dragRef.current.moved && Math.abs(e.clientX - dragRef.current.startX) > 6) {
      dragRef.current.moved = true
      dragRef.current.captured = true
      viewportRef.current?.setPointerCapture?.(dragRef.current.pointerId)
      viewportRef.current?.classList.add('is-dragging')
      hoveredRef.current = -1
      setHovered(-1)
    }
    if (dragRef.current.moved) {
      offsetRef.current -= dx
      velocityRef.current = -dx / dt
    }
    dragRef.current.lastX = e.clientX
    dragRef.current.lastTime = now
  }

  const onPointerUp = e => {
    if (!dragRef.current.active) return
    dragRef.current.active = false
    if (dragRef.current.captured) {
      viewportRef.current?.releasePointerCapture?.(e.pointerId)
      viewportRef.current?.classList.remove('is-dragging')
      dragRef.current.captured = false
    }
    if (dragRef.current.moved) {
      velocityRef.current = Math.max(-1600, Math.min(1600, velocityRef.current))
      resumeAtRef.current = performance.now() + 1800
    }
  }

  const onKeyDown = e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); nudge(1) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); nudge(-1) }
  }

  return (
    <div className="tech-carousel-shell">
      <div
        ref={viewportRef}
        className="tech-viewport"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={leave}
        role="region"
        aria-roledescription="carousel"
        aria-label="Technical skills 3D carousel. Drag, swipe, or use controls to explore."
      >
        <div className="tech-fade tech-fade-left" aria-hidden="true" />
        <div className="tech-fade tech-fade-right" aria-hidden="true" />
        <div className="tech-stage" ref={stageRef}>
          {items.map((tech, i) => (
            <article
              key={tech.name}
              ref={el => { cardRefs.current[i] = el }}
              className={`tech-card${hovered === i ? ' is-hovered' : ''}${tech.invertDark ? ' invert-dark' : ''}`}
              tabIndex={-1}
              aria-label={`${tech.name}: ${tech.desc}`}
              onPointerEnter={e => { if (e.pointerType === 'mouse') enter(i) }}
              onPointerLeave={e => { if (e.pointerType === 'mouse') leave() }}
              onClick={() => {
                if (dragRef.current.moved) return
                centerCard(i)
              }}
            >
              <div className="tech-logo-wrap">
                <img src={tech.logo} alt={`${tech.name} logo`} draggable="false" loading="lazy" />
              </div>
              <h3>{tech.name}</h3>
              <p className="tech-desc">{tech.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
