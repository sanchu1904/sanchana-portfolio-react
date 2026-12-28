import { useMemo, useState } from 'react'
import { links } from './data.js'

const NODES = [
  {
    id: 'email',
    label: 'Email',
    pinLabel: 'Direct Mail',
    icon: 'envelope',
    handle: 'sanchanar6@gmail.com',
    quote: 'Always open to Full Stack & Java developer roles. Send a direct email anytime for quick replies.',
    href: links.email,
    ext: false,
    tilt: -2.2,
    card: { left: '6%', top: '12%' },
    pin: { x: 25, y: 40 },
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    pinLabel: 'Network',
    icon: 'linkedin',
    brand: true,
    handle: 'linkedin.com/in/sanchana19',
    quote: 'Let’s connect professionally and chat about internships, software engineering roles, or tech ideas.',
    href: links.linkedin,
    ext: true,
    tilt: 1.8,
    card: { left: '38%', top: '8%' },
    pin: { x: 47, y: 38 },
  },
  {
    id: 'github',
    label: 'GitHub',
    pinLabel: 'Open Code',
    icon: 'github',
    brand: true,
    handle: 'github.com/sanchu1904',
    quote: 'Browse my repositories including AI Email Assistant, Learning Hub, and hands-on Java & React builds.',
    href: links.github,
    ext: true,
    tilt: -1.6,
    card: { left: '70%', top: '14%' },
    pin: { x: 76, y: 42 },
  },
  {
    id: 'message',
    label: 'Message',
    pinLabel: 'Private Inbox',
    icon: 'paper-plane',
    handle: 'Drop a note below',
    quote: 'Have a project, collaboration, or job opportunity in mind? Write directly to my private message inbox.',
    action: 'form',
    tilt: 2.1,
    card: { left: '14%', top: '58%' },
    pin: { x: 43, y: 66 },
  },
  {
    id: 'location',
    label: 'Tamil Nadu',
    pinLabel: 'Gobi, India',
    icon: 'location-dot',
    handle: 'Open to Remote & Hybrid',
    quote: 'B.E. Computer Science & Engineering graduate based in Tamil Nadu, India — ready to collaborate worldwide.',
    action: 'form',
    tilt: -1.4,
    card: { left: '56%', top: '58%' },
    pin: { x: 66, y: 54 },
  },
]

// Compact stylized dotted world-map continents (column, row in 60x28 grid)
const CONTINENT_RECTS = [
  // North America
  [4, 4, 10, 6], [6, 10, 8, 4], [9, 14, 5, 3], [14, 6, 4, 3],
  // South America
  [14, 17, 6, 4], [15, 21, 4, 4], [16, 25, 2, 2],
  // Greenland
  [19, 2, 5, 3],
  // Europe
  [26, 5, 8, 4], [28, 9, 6, 2],
  // Africa
  [26, 12, 9, 6], [28, 18, 6, 5], [30, 23, 3, 2],
  // Asia
  [35, 4, 16, 6], [37, 10, 14, 4], [40, 14, 9, 3], [43, 17, 3, 3], [51, 9, 3, 3],
  // Australia
  [48, 20, 7, 4], [50, 24, 3, 1],
]

export default function ConnectMap({ onFocusForm }) {
  const [activeId, setActiveId] = useState('email')
  const [replayKey, setReplayKey] = useState(0)

  const dots = useMemo(() => {
    const set = new Set()
    for (const [cx, cy, w, h] of CONTINENT_RECTS) {
      for (let x = cx; x < cx + w; x++) {
        for (let y = cy; y < cy + h; y++) {
          set.add(`${x},${y}`)
        }
      }
    }
    return Array.from(set).map(key => {
      const [x, y] = key.split(',').map(Number)
      return { x: x * 1.65 + 2, y: y * 3.2 + 6, key }
    })
  }, [])

  const replay = () => {
    setReplayKey(k => k + 1)
  }

  const activateNode = node => {
    setActiveId(node.id)
    if (node.action === 'form') {
      onFocusForm?.()
    }
  }

  return (
    <div className="cmap-wrap">
      <div className="cmap-tabs" role="tablist" aria-label="Ways to connect">
        {NODES.map(node => (
          <button
            key={node.id}
            type="button"
            role="tab"
            aria-selected={activeId === node.id}
            className={`cmap-tab${activeId === node.id ? ' active' : ''}`}
            onClick={() => setActiveId(node.id)}
          >
            {node.label}
          </button>
        ))}
        <button type="button" className="cmap-tab replay" onClick={replay}>
          <i className="fas fa-rotate-right" aria-hidden="true" /> Replay pins
        </button>
      </div>

      <div className="cmap-board" key={replayKey}>
        {/* Stylized dotted world map background */}
        <svg className="cmap-dots" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {dots.map(d => (
            <circle key={d.key} cx={d.x} cy={d.y} r="0.48" />
          ))}
        </svg>

        {/* Dashed connector lines from pins to cards (desktop) */}
        <svg className="cmap-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {NODES.map(n => {
            const cx = parseFloat(n.card.left) + 12
            const cy = parseFloat(n.card.top) + 14
            const active = activeId === n.id
            return (
              <line
                key={n.id}
                x1={cx}
                y1={cy}
                x2={n.pin.x}
                y2={n.pin.y}
                className={active ? 'active' : ''}
              />
            )
          })}
        </svg>

        {/* Glowing map pins (desktop) */}
        {NODES.map(n => {
          const active = activeId === n.id
          return (
            <button
              key={`pin-${n.id}`}
              type="button"
              className={`cmap-pin${active ? ' active' : ''}`}
              style={{ left: `${n.pin.x}%`, top: `${n.pin.y}%` }}
              aria-label={`Highlight ${n.label}`}
              onClick={() => activateNode(n)}
            >
              <span className="cmap-pin-dot" />
              <span className="cmap-pin-label">{n.pinLabel}</span>
            </button>
          )
        })}

        {/* Pinned floating note cards */}
        <div className="cmap-cards">
          {NODES.map((n, idx) => {
            const active = activeId === n.id
            const inner = (
              <>
                <span className="cmap-pushpin" aria-hidden="true" />
                <p className="cmap-quote">“{n.quote}”</p>
                <div className="cmap-meta">
                  <span className="cmap-avatar" aria-hidden="true">
                    <i className={`${n.brand ? 'fab' : 'fas'} fa-${n.icon}`} />
                  </span>
                  <div className="cmap-meta-text">
                    <strong>{n.label}</strong>
                    <span>{n.handle}</span>
                  </div>
                </div>
              </>
            )
            const style = {
              '--left': n.card.left,
              '--top': n.card.top,
              '--tilt': `${n.tilt}deg`,
              '--delay': `${idx * 90}ms`,
            }
            if (n.href) {
              return (
                <a
                  key={n.id}
                  href={n.href}
                  target={n.ext ? '_blank' : undefined}
                  rel={n.ext ? 'noopener noreferrer' : undefined}
                  className={`cmap-card${active ? ' active' : ''}`}
                  style={style}
                  onMouseEnter={() => setActiveId(n.id)}
                  onFocus={() => setActiveId(n.id)}
                >
                  {inner}
                </a>
              )
            }
            return (
              <button
                key={n.id}
                type="button"
                className={`cmap-card${active ? ' active' : ''}`}
                style={style}
                onMouseEnter={() => setActiveId(n.id)}
                onFocus={() => setActiveId(n.id)}
                onClick={() => activateNode(n)}
              >
                {inner}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
