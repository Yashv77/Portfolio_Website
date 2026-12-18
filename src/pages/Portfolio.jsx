import { motion, useScroll, AnimatePresence } from 'framer-motion'
import { Mail, Linkedin, Github, Twitter, ChevronDown, ChevronUp } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useState, useEffect, useRef, useCallback } from 'react'
import { logoutAdmin } from '../utils/api'
import { ModeProvider } from '../context/ModeContext'
import LiquidBackground from '../components/LiquidBackground'
import About from './About'
import Experience from './Experience'
import Projects from './Projects'
import Education from './Education'
import Skills from './Skills'
import Softwares from './Softwares'
import Extracurricular from './Extracurricular'
import Blog from './Blog'
import ResumeGeneratorModal from '../components/ResumeGeneratorModal'
import LlmJsonModal from '../components/LlmJsonModal'

const UpworkIcon = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.4,14.6c-1.3,0-2.4-0.6-3.1-1.6l-1.3-4.5c0.8-2.1,2.5-3.6,4.7-3.6c2.8,0,5,2.3,5,5.1 S20.2,14.6,17.4,14.6 M17.4,3c-3.1,0-5.7,1.8-6.8,4.3L9.5,4.2H7.2V11c0,1.2-1,2.1-2.1,2.1S3,12.2,3,11V4.2H0.7V11 c0,2.4,2,4.4,4.4,4.4s4.4-2,4.4-4.4V8.4l0.8,2.7c-0.8,1.4-1.3,3-1.4,4.5l-2.2,6.3h2.4l1.4-4c0.1-1.3,0.5-2.6,1-3.7 c1.1,1.8,3,2.9,5.2,2.9c4,0,7.3-3.3,7.3-7.3C24.7,6.3,21.5,3,17.4,3" />
  </svg>
)

const SECTIONS = [
  'about',
  'education',
  'experience',
  'academic-projects',
  'personal-projects',
  'extracurricular',
  'skills',
  'softwares',
  'blog',
]

function getSectionLabel(section, isPro) {
  if (isPro) {
    if (section === 'academic-projects') return 'academic projects'
    if (section === 'personal-projects') return 'personal projects'
    return section
  }
  switch (section) {
    case 'about': return 'the lore'
    case 'education': return 'place where I supposedly learned things'
    case 'experience': return 'things I did to make a career'
    case 'academic-projects': return 'things I did for resume'
    case 'personal-projects': return 'things I did for me'
    case 'extracurricular': return 'life beyond textbooks'
    case 'skills': return 'superpowers I have'
    case 'softwares': return 'tools I somewhat know'
    case 'blog': return 'my ramblings'
    default: return section
  }
}

function getMobileSectionLabel(section, isPro) {
  if (isPro) {
    switch (section) {
      case 'about': return 'About'
      case 'education': return 'Education'
      case 'experience': return 'Experience'
      case 'academic-projects': return 'Academic Projects'
      case 'personal-projects': return 'Personal Projects'
      case 'extracurricular': return 'Extracurricular'
      case 'skills': return 'Skills'
      case 'softwares': return 'Softwares'
      case 'blog': return 'Blog'
      default: return section
    }
  }
  switch (section) {
    case 'about': return 'The Lore'
    case 'education': return 'Schooling'
    case 'experience': return 'Career Stuff'
    case 'academic-projects': return 'For Resume'
    case 'personal-projects': return 'For Me'
    case 'extracurricular': return 'Beyond Textbooks'
    case 'skills': return 'Superpowers'
    case 'softwares': return 'Tools I Know'
    case 'blog': return 'My Ramblings'
    default: return section
  }
}

const SOCIAL_LINKS = [
  { icon: Mail, href: 'mailto:yashvardhan7749@gmail.com', label: 'Email' },
  { icon: Linkedin, href: 'https://www.linkedin.com/in/yash-vardhan-111904186/', label: 'LinkedIn' },
  { icon: Github, href: 'https://github.com/Yashv77', label: 'GitHub' },
  { icon: Twitter, href: 'https://x.com/yashv_7', label: 'X' },
  { icon: UpworkIcon, href: 'https://www.upwork.com/freelancers/~01f6c24c7b6fc85c66', label: 'Upwork' },
]

// eslint-disable-next-line react/prop-types
const PortfolioSlide = ({ slideMode, activeSection, setActiveSection }) => {
  const isPro = slideMode === 'professional'
  const { academicProjectsData, personalProjectsData } = useStore()
  const mainRef = useRef(null)
  const [atBottom, setAtBottom] = useState(false)

  // Keep --pane-h synced to the exact available scrollport height so every .snap-card centers dead-on
  useEffect(() => {
    const el = mainRef.current
    if (!el) return

    const syncHeight = () => {
      if (el.clientHeight > 0) {
        el.style.setProperty('--pane-h', `${el.clientHeight}px`)
      }
    }
    syncHeight()

    const ro = new ResizeObserver(syncHeight)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Track whether the user has scrolled to the bottom of the vertical pane
  useEffect(() => {
    const el = mainRef.current
    if (!el) return
    const checkScroll = () => {
      const remaining = el.scrollHeight - el.scrollTop - el.clientHeight
      setAtBottom(remaining < 48)
    }
    checkScroll()
    el.addEventListener('scroll', checkScroll, { passive: true })
    return () => el.removeEventListener('scroll', checkScroll)
  }, [academicProjectsData.length, personalProjectsData.length])

  // Track active section within this slide's scroll container
  useEffect(() => {
    const rootEl = mainRef.current
    if (!rootEl) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sec = entry.target.getAttribute('data-section')
            if (sec) setActiveSection(sec)
          }
        })
      },
      {
        root: rootEl,
        rootMargin: '-40% 0px -50% 0px',
      }
    )

    const sections = rootEl.querySelectorAll('section[data-section]')
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [slideMode, setActiveSection])

  const scrollToSection = useCallback((sectionKey) => {
    const rootEl = mainRef.current
    if (!rootEl) return
    const target = rootEl.querySelector(`section[data-section="${sectionKey}"]`)
    if (target) {
      rootEl.scrollTo({ top: target.offsetTop, behavior: 'smooth' })
    }
  }, [])

  const scrollStepDownOrTop = useCallback(() => {
    const rootEl = mainRef.current
    if (!rootEl) return
    if (atBottom) {
      rootEl.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      rootEl.scrollBy({ top: rootEl.clientHeight * 0.9, behavior: 'smooth' })
    }
  }, [atBottom])

  const activeIdx = Math.max(0, SECTIONS.indexOf(activeSection))
  const nextSection = activeIdx < SECTIONS.length - 1 ? SECTIONS[activeIdx + 1] : null

  return (
    <ModeProvider mode={slideMode}>
      <div className="w-full max-w-screen-xl px-4 sm:px-6 font-sans md:px-10 lg:px-20 xl:px-24 h-full relative z-10 mx-auto">
        <div className="flex flex-col lg:flex-row lg:justify-between lg:gap-12 h-full">
          {/* HEADER: Bold Hero + Active-Only Section Tracker on Mobile/Tablet; Sticky left column on Desktop */}
          <header className="shrink-0 pt-5 pb-3 sm:pt-6 sm:pb-3.5 border-b border-slate-200/70 dark:border-stone-800/80 lg:border-b-0 lg:pt-0 lg:pb-0 lg:sticky lg:top-0 lg:flex lg:w-5/12 xl:w-1/2 lg:flex-col lg:justify-start lg:h-full lg:overflow-y-auto hide-scrollbar relative">
            {/* MOBILE & TABLET HEADER (< lg) — No mode toggle button; creative mode is horizontal-scroll only */}
            <div className="lg:hidden flex flex-col gap-2">
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-stone-100 leading-none">
                    Yash Vardhan
                  </h1>
                  <p className="text-sm sm:text-base font-medium text-slate-600 dark:text-stone-400 mt-1.5">
                    {isPro ? 'Mechanical Engineer | Minor in CSE' : 'Professional Builder'}
                  </p>
                </div>

                {/* Compact Social Icons on Tablet/Wider Mobile */}
                <ul className="hidden sm:flex items-center gap-3.5 shrink-0 pb-0.5">
                  {SOCIAL_LINKS.map((social, idx) => (
                    <li key={idx}>
                      <a
                        href={social.href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={social.label}
                        className="block text-slate-500 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-200 transition-colors"
                      >
                        <social.icon className="w-4 h-4" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Active-Only Section Tracker (Starts at About, transitions as user scrolls + subtle next topic peek) */}
              <div className="flex items-center justify-between gap-3 pt-1.5">
                <div className="flex items-center min-w-0 overflow-hidden">
                  <span
                    className={`mr-2.5 h-px w-8 shrink-0 ${
                      isPro ? 'bg-slate-900' : 'bg-stone-300'
                    }`}
                  />
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={`${slideMode}-${activeSection}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      className={`text-xs sm:text-sm font-bold uppercase tracking-widest truncate ${
                        isPro ? 'text-slate-900' : 'text-stone-200'
                      }`}
                    >
                      {getMobileSectionLabel(activeSection, isPro)}
                    </motion.span>
                  </AnimatePresence>
                </div>

                {nextSection ? (
                  <button
                    type="button"
                    onClick={() => scrollToSection(nextSection)}
                    className={`shrink-0 inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold tracking-wide transition-opacity opacity-45 hover:opacity-90 ${
                      isPro ? 'text-slate-600' : 'text-stone-400'
                    }`}
                    title={`Next: ${getMobileSectionLabel(nextSection, isPro)}`}
                  >
                    <span className="truncate max-w-[120px]">
                      {getMobileSectionLabel(nextSection, isPro)}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 animate-scroll-bob shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => scrollToSection('about')}
                    className={`shrink-0 inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold tracking-wide transition-opacity opacity-45 hover:opacity-90 ${
                      isPro ? 'text-slate-600' : 'text-stone-400'
                    }`}
                  >
                    <span>Top</span>
                    <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
            </div>

            {/* DESKTOP STICKY LEFT PANEL (lg+) */}
            <div className="hidden lg:flex flex-col my-auto py-16 w-full">
              <div className="flex flex-col gap-2 relative z-20">
                <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-stone-200 sm:text-5xl lg:text-6xl xl:text-7xl">
                  Yash Vardhan
                </h1>
                <h2 className="mt-3 text-base font-medium tracking-tight text-slate-900 dark:text-stone-400 sm:text-lg lg:text-xl">
                  {isPro ? 'Mechanical Engineer | Minor in CSE' : 'Professional Builder'}
                </h2>
                <p className="mt-4 max-w-sm leading-relaxed text-slate-600 dark:text-stone-500">
                  {isPro
                    ? 'Mechanical Engineering student combining engineering expertise with modern tech skills.'
                    : 'I build things. Sometimes they fly, sometimes they hover, and occasionally they are just centered divs.'}
                </p>

                {/* DESKTOP NAVIGATION */}
                <nav className="nav mt-14">
                  <ul className="w-max space-y-3.5">
                    {SECTIONS.map((section) => {
                      const isActive = activeSection === section
                      const navLabel = getSectionLabel(section, isPro)
                      return (
                        <li key={section}>
                          <button
                            type="button"
                            onClick={() => scrollToSection(section)}
                            className={`group flex items-center py-1.5 relative transition-opacity text-left ${
                              isActive ? 'opacity-100' : 'opacity-50 hover:opacity-100'
                            }`}
                          >
                            <span
                              className={`nav-indicator mr-4 h-px transition-all group-hover:w-16 group-hover:bg-slate-900 dark:group-hover:bg-stone-300 ${
                                isActive
                                  ? 'w-16 bg-slate-900 dark:bg-stone-300'
                                  : 'w-8 bg-slate-400 dark:bg-stone-700'
                              }`}
                            />
                            <span
                              className={`nav-text text-sm md:text-base font-bold uppercase tracking-widest transition-colors group-hover:text-slate-900 dark:group-hover:text-stone-300 ${
                                isActive
                                  ? 'text-slate-900 dark:text-stone-300'
                                  : 'text-slate-500 dark:text-stone-500'
                              }`}
                            >
                              {navLabel}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </nav>
              </div>

              {/* DESKTOP SOCIAL ICONS */}
              <ul className="mt-12 flex items-center gap-5 relative z-20">
                {SOCIAL_LINKS.map((social, idx) => (
                  <li key={idx} className="shrink-0">
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={social.label}
                      className="block hover:text-slate-900 dark:hover:text-stone-200 text-slate-500 dark:text-stone-500 transition-colors"
                    >
                      <social.icon className="w-6 h-6" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </header>

          {/* SCROLLING SNAP PANE WRAPPER */}
          <div className="flex-1 min-h-0 w-full lg:w-7/12 xl:w-1/2 lg:h-full relative z-20">
            <main
              ref={mainRef}
              id={`content-${slideMode}`}
              className="h-full w-full overflow-y-auto overflow-x-hidden snap-y snap-mandatory overscroll-y-contain hide-scrollbar"
            >
              <section id={`${slideMode}-about`} data-section="about" className="w-full">
                <About />
              </section>

              <section id={`${slideMode}-education`} data-section="education" className="w-full">
                <Education />
              </section>

              <section id={`${slideMode}-experience`} data-section="experience" className="w-full">
                <Experience />
              </section>

              <section id={`${slideMode}-academic-projects`} data-section="academic-projects" className="w-full">
                <Projects
                  title={isPro ? 'Academic Projects' : 'Things I did for resume'}
                  data={academicProjectsData}
                  mode={slideMode}
                  storeField="academicProjectsData"
                />
              </section>

              <section id={`${slideMode}-personal-projects`} data-section="personal-projects" className="w-full">
                <Projects
                  title={isPro ? 'Personal Projects' : 'Things I did for me'}
                  data={personalProjectsData}
                  mode={slideMode}
                  storeField="personalProjectsData"
                />
              </section>

              <section id={`${slideMode}-extracurricular`} data-section="extracurricular" className="w-full">
                <Extracurricular />
              </section>

              <section id={`${slideMode}-skills`} data-section="skills" className="w-full">
                <Skills />
              </section>

              <section id={`${slideMode}-softwares`} data-section="softwares" className="w-full">
                <Softwares />
              </section>

              <section id={`${slideMode}-blog`} data-section="blog" className="w-full">
                <Blog />
              </section>
            </main>

            {/* MOBILE/TABLET ANIMATED SCROLL-DOWN / SCROLL-UP ARROW CUE */}
            <div className="lg:hidden pointer-events-none absolute bottom-3 inset-x-0 flex justify-center z-30">
              <button
                type="button"
                onClick={scrollStepDownOrTop}
                aria-label={atBottom ? 'Scroll back to top' : 'Scroll down'}
                className={`pointer-events-auto inline-flex items-center justify-center p-2 rounded-full backdrop-blur-sm border transition active:scale-95 ${
                  isPro
                    ? 'bg-white/75 border-slate-200/80 text-slate-500 shadow-sm'
                    : 'bg-stone-900/75 border-stone-700/80 text-stone-400 shadow-sm'
                }`}
              >
                {atBottom ? (
                  <ChevronUp className="w-5 h-5 animate-scroll-bob" />
                ) : (
                  <ChevronDown className="w-5 h-5 animate-scroll-bob" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModeProvider>
  )
}

export default function Portfolio() {
  const { mode, setMode, fetchSupabaseData, isAdmin, isSaving, saveSuccess, saveError, saveSupabaseData } = useStore()
  const [activeSectionPro, setActiveSectionPro] = useState('about')
  const [activeSectionCreative, setActiveSectionCreative] = useState('about')
  const [showResumeModal, setShowResumeModal] = useState(false)
  const [showLlmModal, setShowLlmModal] = useState(false)
  const horizontalScrollRef = useRef(null)

  // Desktop mouse-only horizontal drag state (never interferes with touch or vertical clicks)
  const dragState = useRef({ down: false, active: false, startX: 0, startY: 0, scrollLeft: 0 })

  const { scrollXProgress } = useScroll({
    container: horizontalScrollRef,
  })

  useEffect(() => {
    fetchSupabaseData()
  }, [fetchSupabaseData])

  const handleHorizontalScroll = (e) => {
    const sLeft = e.currentTarget.scrollLeft
    const width = e.currentTarget.offsetWidth
    if (width <= 0) return
    if (sLeft < width / 2) {
      if (mode !== 'professional') setMode('professional')
    } else {
      if (mode !== 'creative') setMode('creative')
    }
  }

  const onMouseDown = (e) => {
    if (e.button !== 0) return
    if (e.target.closest('button, a, input, textarea, label, [contenteditable="true"]')) return
    const el = horizontalScrollRef.current
    if (!el) return
    dragState.current = {
      down: true,
      active: false,
      startX: e.pageX,
      startY: e.pageY,
      scrollLeft: el.scrollLeft,
    }
  }

  const endMouseDrag = () => {
    if (!dragState.current.down) return
    const wasActive = dragState.current.active
    dragState.current.down = false
    dragState.current.active = false
    const el = horizontalScrollRef.current
    if (el && wasActive) {
      el.style.cursor = ''
      const targetLeft = el.scrollLeft >= el.clientWidth / 2 ? el.clientWidth : 0
      el.scrollTo({ left: targetLeft, behavior: 'smooth' })
    }
  }

  const onMouseMove = (e) => {
    const st = dragState.current
    if (!st.down) return
    const dx = e.pageX - st.startX
    const dy = e.pageY - st.startY

    if (!st.active) {
      if (Math.abs(dx) < 10) return
      if (Math.abs(dy) > Math.abs(dx)) {
        st.down = false
        return
      }
      st.active = true
      if (horizontalScrollRef.current) {
        horizontalScrollRef.current.style.cursor = 'grabbing'
      }
    }

    e.preventDefault()
    if (horizontalScrollRef.current) {
      horizontalScrollRef.current.scrollLeft = st.scrollLeft - dx * 1.5
    }
  }

  return (
    <div className="relative h-dvh-screen w-full overflow-hidden">
      {/* GPU-COMPOSITED LIQUID SILK BACKGROUND */}
      <LiquidBackground darkOpacity={scrollXProgress} />

      {/* HORIZONTAL SNAP CONTAINER */}
      <div
        ref={horizontalScrollRef}
        onScroll={handleHorizontalScroll}
        onMouseDown={onMouseDown}
        onMouseLeave={endMouseDrag}
        onMouseUp={endMouseDrag}
        onMouseMove={onMouseMove}
        className="h-full w-full overflow-x-auto overflow-y-hidden snap-x snap-mandatory overscroll-x-contain flex hide-scrollbar relative z-10"
      >
        {/* PROFESSIONAL SLIDE */}
        <div className="min-w-full h-full snap-center snap-always relative">
          <PortfolioSlide
            slideMode="professional"
            activeSection={activeSectionPro}
            setActiveSection={setActiveSectionPro}
          />
        </div>

        {/* CREATIVE SLIDE */}
        <div className="min-w-full h-full snap-center snap-always relative">
          <PortfolioSlide
            slideMode="creative"
            activeSection={activeSectionCreative}
            setActiveSection={setActiveSectionCreative}
          />
        </div>
      </div>

      {/* FLOATING ADMIN SAVE PANEL */}
      {isAdmin && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-2.5">
          {saveSuccess && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-emerald-500 text-white px-4 py-2 rounded shadow text-xs sm:text-sm font-bold"
            >
              Successfully Saved to VPS
            </motion.div>
          )}
          {saveError && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-600 text-white px-4 py-2 rounded shadow text-xs sm:text-sm font-bold max-w-sm"
            >
              {saveError}
            </motion.div>
          )}
          <div className="flex flex-wrap gap-2 justify-end">
            <button
              onClick={() => setShowLlmModal(true)}
              className="flex items-center justify-center bg-violet-600 hover:bg-violet-700 text-white px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full shadow-lg text-xs sm:text-sm font-bold tracking-wider transition hover:scale-105"
            >
              LLM JSON
            </button>
            <button
              onClick={() => setShowResumeModal(true)}
              className="flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full shadow-lg text-xs sm:text-sm font-bold tracking-wider transition hover:scale-105"
            >
              Export Resume
            </button>
            <button
              onClick={async () => {
                await logoutAdmin()
                useStore.getState().setAdmin(false)
              }}
              className="flex items-center justify-center bg-slate-800 hover:bg-slate-900 text-white px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full shadow-lg text-xs sm:text-sm font-bold tracking-wider transition hover:scale-105"
            >
              Sign Out
            </button>
            <button
              onClick={saveSupabaseData}
              disabled={isSaving}
              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 sm:px-6 sm:py-3 rounded-full shadow-xl text-xs sm:text-sm font-bold tracking-wider transition hover:scale-105 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save to Cloud'}
            </button>
          </div>
        </div>
      )}

      {showResumeModal && <ResumeGeneratorModal onClose={() => setShowResumeModal(false)} />}
      {showLlmModal && <LlmJsonModal onClose={() => setShowLlmModal(false)} />}
    </div>
  )
}
