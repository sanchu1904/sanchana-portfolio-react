import { useEffect, useRef, useState } from 'react'
import { achievements, journeyPanels, links, profiles, projects, techStack } from './data.js'
import TechCarousel from './TechCarousel.jsx'
import ContactForm from './ContactForm.jsx'
import AdminInbox from './AdminInbox.jsx'
import ConnectMap from './ConnectMap.jsx'

const Icon = ({ name, brand }) => <i className={`${brand ? 'fab' : 'fas'} fa-${name}`} aria-hidden="true" />
const Tags = ({ items }) => <div className="tags">{items.map(t => <span key={t}>{t}</span>)}</div>
const Ext = props => <a target="_blank" rel="noopener noreferrer" {...props} />
const Art = ({ p, id }) => (
  <span className="art" style={{ '--bg': p.bg }}><Icon name={p.icon} /><h3 id={id}>{p.title}</h3></span>
)
const Box = ({ icon, title, children }) => <div className="box"><h3><Icon name={icon} />{title}</h3>{children}</div>
const nav = ['home', 'about', 'projects', 'skills', 'experience', 'contact']

let heroIntroPlayed = false

const readTheme = () => {
  try { return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light' } catch { return 'light' }
}

export default function App() {
  const [route, setRoute] = useState(() => (location.pathname === '/admin' ? 'admin' : 'portfolio'))
  const [profile, setProfile] = useState(null)
  const [nudge, setNudge] = useState(false)
  const [theme, setTheme] = useState(readTheme)
  const [project, setProject] = useState(null)
  const [activeProj, setActiveProj] = useState(0)
  const [openPanel, setOpenPanel] = useState(null)
  const [openCert, setOpenCert] = useState(null)
  const [paused, setPaused] = useState(false)
  const [heroAnimate] = useState(() => {
    if (heroIntroPlayed) return false
    heroIntroPlayed = true
    return true
  })
  const [scroll, setScroll] = useState({ progress: 0, solid: false, active: 'home' })
  const info = useRef(null), switcher = useRef(null), dragX = useRef(null), hoverLockUntil = useRef(0)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('theme', theme) } catch { /* storage unavailable */ }
  }, [theme])

  const toggleTheme = () => setTheme(t => (t === 'light' ? 'dark' : 'light'))

  useEffect(() => {
    const onPop = () => setRoute(location.pathname === '/admin' ? 'admin' : 'portfolio')
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  const openAdmin = e => {
    e?.preventDefault()
    history.pushState(null, '', '/admin')
    setRoute('admin')
    scrollTo({ top: 0 })
  }

  const exitAdmin = () => {
    history.pushState(null, '', '/')
    setRoute('portfolio')
    scrollTo({ top: 0 })
  }

  useEffect(() => {
    if (!profile && location.hash && location.hash !== '#home') {
      history.replaceState(null, '', location.pathname + location.search)
    }
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight
      let active = 'home'
      document.querySelectorAll('section').forEach(s => { if (scrollY >= s.offsetTop - 200) active = s.id })
      setScroll({ progress: h ? (scrollY / h) * 100 : 0, solid: scrollY > 40, active })
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [profile])

  useEffect(() => { if (project && !info.current.open) info.current.showModal() }, [project])

  useEffect(() => {
    if (paused || project) return
    const timer = setInterval(() => {
      setActiveProj(i => (i + 1) % projects.length)
    }, 3500)
    return () => clearInterval(timer)
  }, [paused, project])

  const choose = p => {
    setProfile(p)
    setNudge(false)
    try { sessionStorage.setItem('profile', p.name) } catch { /* storage unavailable */ }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })
      })
    })
  }
  const focusContactForm = () => {
    const el = document.getElementById('cf-name')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      setTimeout(() => el.focus({ preventScroll: true }), 420)
    } else {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
    }
  }
  const jumpToTalk = () => {
    if (!profile) {
      setProfile(profiles[1])
      try { sessionStorage.setItem('profile', profiles[1].name) } catch { /* storage unavailable */ }
      requestAnimationFrame(() => requestAnimationFrame(focusContactForm))
      return
    }
    focusContactForm()
  }
  const onNavClick = (e, id) => {
    if (id !== 'home' && !profile) {
      e.preventDefault()
      setNudge(false)
      requestAnimationFrame(() => setNudge(true))
      setTimeout(() => setNudge(false), 700)
      switcher.current?.querySelector('button')?.focus({ preventScroll: true })
    }
  }
  const jumpToProfiles = () => {
    document.getElementById('home')?.scrollIntoView({ behavior: 'smooth' })
    setTimeout(() => switcher.current?.querySelector('.role-pill.active')?.focus({ preventScroll: true }), 450)
  }
  const stepProj = dir => setActiveProj(i => (i + dir + projects.length) % projects.length)
  const onCardHover = (e, idx, isFront) => {
    if (isFront || e.pointerType !== 'mouse' || Date.now() < hoverLockUntil.current) return
    hoverLockUntil.current = Date.now() + 600
    setActiveProj(idx)
  }
  const onDeckDown = e => { if (!e.target.closest('button, a')) dragX.current = e.clientX }
  const onDeckUp = e => {
    if (dragX.current == null) return
    const dx = e.clientX - dragX.current
    dragX.current = null
    if (dx < -45) stepProj(1)
    else if (dx > 45) stepProj(-1)
  }

  if (route === 'admin') {
    return <AdminInbox theme={theme} onToggleTheme={toggleTheme} onExit={exitAdmin} />
  }

  return (
    <>
      <div className="progress-bar" style={{ width: scroll.progress + '%' }} />

      <nav className={scroll.solid ? 'solid' : ''}>
        <a className="logo" href="#home">S<span>R</span></a>
        <div className="nav-right">
          <div className="nav-links">
            {nav.map(id => <a key={id} href={'#' + id} className={scroll.active === id ? 'active' : ''} onClick={e => onNavClick(e, id)}>{id[0].toUpperCase() + id.slice(1)}</a>)}
          </div>
          <span className="nav-divider" aria-hidden="true" />
          <button className="switch" aria-label="Switch profile" title="Choose viewing mode" onClick={jumpToProfiles}><Icon name="user" /></button>
          <button
            className="theme-toggle"
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-pressed={theme === 'dark'}
          >
            <span aria-hidden="true">{theme === 'light' ? '☀️' : '🌙'}</span>
          </button>
        </div>
      </nav>

      <section className={`hero${heroAnimate ? ' hero-intro' : ' hero-settled'}`} id="home">
        <div className="hero-media">
          <div className="hero-glow" aria-hidden="true" />
          <div className="portrait-frame">
            <img className="portrait-base-blur" src="/img/about.jpg" alt="" aria-hidden="true" />
            <div className="portrait-slices" aria-hidden="true">
              <img className="slice slice-1" src="/img/about.jpg" alt="" />
              <img className="slice slice-2" src="/img/about.jpg" alt="" />
              <img className="slice slice-3" src="/img/about.jpg" alt="" />
            </div>
            <img className="portrait-sharp" src="/img/about.jpg" alt="Sanchana R - Full Stack Developer" />
          </div>
          <div className="hero-vignette" aria-hidden="true" />
        </div>
        <div className="hero-content">
          <p className="hero-eyebrow reveal reveal-1"><span>Welcome to my portfolio</span></p>
          <h1 className="hero-title reveal reveal-2">Sanchana <span>R</span></h1>
          <p className="hero-subtitle reveal reveal-3">Full Stack Developer <span className="pipe" aria-hidden="true">|</span> Java Developer</p>
          <div className="hero-ornament reveal reveal-3" aria-hidden="true"><Icon name="code" /></div>
          <div className={`role-pills reveal reveal-4${nudge ? ' is-nudged' : ''}`} ref={switcher} role="group" aria-label="Choose your profile">
            {profiles.map(p => (
              <button
                key={p.name}
                type="button"
                className={`role-pill${profile?.name === p.name ? ' active' : ''}`}
                aria-pressed={profile?.name === p.name}
                onClick={() => choose(p)}
              >
                <span className="pill-left"><Icon name={p.icon} />{p.name}</span>
                <Icon name="chevron-right" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {profile && (
      <>
      <section className="about-hero" id="about">
        <div className="about-layout">
          <div className="about-hero-content">
            <span className="about-label">About me{profile ? ` · ${profile.name} View` : ''}</span>
            <h2>Sanchana R</h2>
            <p className="role">Full Stack / Java Developer</p>
            <p>Full-stack developer building scalable web applications. Computer Science &amp; Engineering graduate with hands-on experience in Java, Spring Boot, and modern web technologies. I craft clean, maintainable code and develop robust applications that solve real-world problems.</p>
            <p>During my internship at Tech Ara, I worked on real-world projects using Java, Spring Boot, and MySQL. I gained experience in the complete development lifecycle, from requirements analysis to deployment.</p>
            <p>I believe in writing clean, maintainable code and collaborating effectively with teams. I'm always eager to learn new technologies and solve challenging problems.</p>
            <div className="btns">
              <a className="btn red" href={'#' + (profile?.go ?? 'projects')}><Icon name="play" />{profile?.label ?? 'View my work'}</a>
              <a className="btn" href={links.email}><Icon name="envelope" />Contact me</a>
              <Ext className="ico" href={links.github} aria-label="GitHub"><Icon name="github" brand /></Ext>
              <Ext className="ico" href={links.linkedin} aria-label="LinkedIn"><Icon name="linkedin" brand /></Ext>
            </div>
          </div>
          <div className="about-photo-wrap">
            <div className="about-photo-card">
              <img src="/img/about.jpg" alt="Sanchana R - Full Stack Developer" />
            </div>
          </div>
        </div>
      </section>

      <section id="projects">
        <div className="rowhead">
          <div>
            <h2>Featured projects</h2>
            <p className="stack-sub">Hover or tap a card behind to cycle through my work</p>
          </div>
        </div>

        <div
          className="stack-wrap"
          tabIndex={0}
          aria-roledescription="carousel"
          aria-label="Featured projects deck"
          onKeyDown={e => { if (e.key === 'ArrowRight') stepProj(1); if (e.key === 'ArrowLeft') stepProj(-1) }}
          onPointerEnter={e => { if (e.pointerType === 'mouse') setPaused(true) }}
          onPointerLeave={() => { setPaused(false); hoverLockUntil.current = 0 }}
          onPointerDown={onDeckDown}
          onPointerUp={onDeckUp}
          onPointerCancel={() => { dragX.current = null }}
        >
          <div className="stack-stage">
            {projects.map((p, i) => {
              const offset = (i - activeProj + projects.length) % projects.length
              const isFront = offset === 0
              const isPrev = offset === projects.length - 1
              const isNext = offset === 1
              const state = isFront ? 'is-front' : isNext ? 'is-next' : isPrev ? 'is-prev' : 'is-hidden'
              return (
                <article
                  key={p.title}
                  className={`stack-card ${state}`}
                  style={{ '--bg': p.bg }}
                  aria-hidden={!isFront && !isNext && !isPrev}
                  onPointerEnter={e => onCardHover(e, i, isFront)}
                  onClick={() => { if (isFront) setProject(p); else setActiveProj(i) }}
                >
                  <div className="stack-art" aria-hidden="true">
                    <Icon name={p.icon} />
                  </div>
                  <div className="stack-scrim" aria-hidden="true" />
                  <div className="stack-body">
                    <div className="stack-info">
                      <span className="stack-badge"><span className="dot" />{p.role}</span>
                      <h3>{p.title}</h3>
                      <p className="stack-meta">{p.stack.join(' • ')}</p>
                      <p className="stack-desc">{p.desc}</p>
                    </div>
                    <div className="stack-actions" onClick={e => e.stopPropagation()}>
                      <button
                        type="button"
                        className="circle-btn plus"
                        tabIndex={isFront ? 0 : -1}
                        aria-label={`View details for ${p.title}`}
                        title="Project details"
                        onClick={() => setProject(p)}
                      >
                        <Icon name="plus" />
                      </button>
                      {p.repo ? (
                        <Ext
                          className="circle-btn play"
                          tabIndex={isFront ? 0 : -1}
                          href={p.repo}
                          aria-label={`View source code for ${p.title}`}
                          title="View code on GitHub"
                        >
                          <Icon name="play" />
                        </Ext>
                      ) : (
                        <button
                          type="button"
                          className="circle-btn play"
                          tabIndex={isFront ? 0 : -1}
                          aria-label={`Open ${p.title}`}
                          title="Open project details"
                          onClick={() => setProject(p)}
                        >
                          <Icon name="play" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          <div className="stack-dots" role="tablist" aria-label="Select project">
            {projects.map((p, i) => (
              <button
                key={p.title}
                type="button"
                role="tab"
                aria-selected={i === activeProj}
                aria-label={`Show ${p.title}`}
                className={i === activeProj ? 'active' : ''}
                onClick={() => setActiveProj(i)}
              />
            ))}
          </div>
        </div>
      </section>

      <section id="skills" className="skills-3d-section">
        <div className="skills-head">
          <h2>Skills &amp; expertise</h2>
        </div>
        <TechCarousel items={techStack} />
      </section>

      <section id="experience" className="exp-section">
        <div className="section-intro">
          <h2>Experience &amp; education</h2>
        </div>
        <div className="exp-panels">
          {journeyPanels.map(panel => {
            const isOpen = openPanel === panel.id
            const isCompact = openPanel !== null && !isOpen
            return (
              <article
                key={panel.id}
                className={`exp-panel${isOpen ? ' is-open' : ''}${isCompact ? ' is-compact' : ''}`}
              >
                <button
                  type="button"
                  className="exp-panel-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`panel-${panel.id}`}
                  onClick={() => setOpenPanel(cur => (cur === panel.id ? null : panel.id))}
                >
                  <div className="exp-panel-top">
                    <span className="exp-num">{panel.num}</span>
                    <span className="exp-toggle" aria-hidden="true">
                      <Icon name="plus" />
                    </span>
                  </div>
                  <div className="exp-panel-heading">
                    <h3>{panel.title}</h3>
                    <p className="exp-summary">{panel.summary}</p>
                  </div>
                </button>
                <div className="exp-panel-body" id={`panel-${panel.id}`} aria-hidden={!isOpen}>
                  <div className="exp-panel-inner">
                    <span className="exp-rule" aria-hidden="true" />
                    <p className="exp-role">{panel.role}</p>
                    <p className="exp-org">{panel.org}</p>
                    <p className="exp-meta">{panel.meta}</p>
                    <p className="exp-details">{panel.details}</p>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section id="certifications" className="proof-section">
        <div className="section-intro">
          <span className="proof-eyebrow">Proof of progress</span>
          <h2>Certificates &amp; achievements</h2>
        </div>
        <div className="proof-timeline">
          <div className="proof-line" aria-hidden="true" />
          {achievements.map(item => {
            const isOpen = openCert === item.num
            return (
              <article key={item.num} className={`proof-item${isOpen ? ' is-open' : ''}`}>
                <span className="proof-node" aria-hidden="true" />
                <button
                  type="button"
                  className="proof-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`cert-${item.num}`}
                  onClick={() => setOpenCert(cur => (cur === item.num ? null : item.num))}
                >
                  <span className="proof-num">{item.num}</span>
                  <div className="proof-main">
                    <h3>{item.title}</h3>
                    <p className="proof-meta">
                      <span>{item.issuer}</span>
                      <span className="proof-sep" aria-hidden="true">/</span>
                      <span className="proof-highlight">{item.highlight}</span>
                    </p>
                  </div>
                  <span className="proof-toggle" aria-hidden="true">
                    <Icon name="plus" />
                  </span>
                </button>
                <div className="proof-body" id={`cert-${item.num}`} aria-hidden={!isOpen}>
                  <div className="proof-body-inner">
                    <p className="proof-desc">{item.desc}</p>
                    {item.file ? (
                      <div className="proof-file-wrap">
                        {/\.(png|jpe?g|webp|gif)$/i.test(item.file) && (
                          <img className="proof-preview" src={item.file} alt={`${item.title} certificate`} loading="lazy" />
                        )}
                        <Ext className="proof-link" href={item.file}>
                          View original certificate <Icon name="arrow-up-right-from-square" />
                        </Ext>
                      </div>
                    ) : (
                      <p className="proof-note">Original certificate file not attached yet.</p>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section id="contact" className="connect-section">
        <div className="section-intro connect-intro">
          <h2>Let's connect</h2>
          <p>I'm always open to new opportunities and interesting projects. Feel free to reach out and let's create something amazing together.</p>
        </div>
        <ConnectMap onFocusForm={focusContactForm} />
        <ContactForm />
      </section>
      <footer className="site-footer">
        <span>© 2024 Sanchana R. All rights reserved.</span>
        <a className="footer-admin-link" href="/admin" onClick={openAdmin} title="Private Admin Inbox">
          <i className="fas fa-lock" aria-hidden="true" /> Admin Inbox
        </a>
      </footer>
      </>
      )}

      <button type="button" className="float-talk-btn" onClick={jumpToTalk} aria-label="Let's talk — jump to contact form">
        <span className="talk-dot" aria-hidden="true" />
        <span>Let's talk</span>
      </button>

      <dialog id="info" ref={info} aria-labelledby="it" onClose={() => setProject(null)}
        onClick={e => e.target === info.current && info.current.close()}>
        {project && (
          <>
            <Art p={project} id="it" />
            <div className="body">
              <p className="role">{project.role}</p>
              <p>{project.desc}</p>
              <div className="btns"><Tags items={project.stack} /></div>
              <div className="btns">
                {project.repo && <Ext className="btn red" href={project.repo}><Icon name="github" brand />View code</Ext>}
                <button className="btn" onClick={() => info.current.close()}>Close</button>
              </div>
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
