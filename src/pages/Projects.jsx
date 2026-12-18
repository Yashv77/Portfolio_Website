import { motion } from 'framer-motion'
import { ExternalLink, Github, Plus } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useAppMode } from '../context/ModeContext'
import { useNavigate } from 'react-router-dom'
import EditableText from '../components/EditableText'

// eslint-disable-next-line react/prop-types
const ProjectCard = ({ project, index, storeField, data }) => {
  const { isAdmin, updateField } = useStore()
  const mode = useAppMode()
  const isPro = mode === 'professional'
  const navigate = useNavigate()
  const projectType = storeField === 'academicProjectsData' ? 'academic-project' : 'personal-project'

  const handleItemUpdate = (field, newValue, isDualMode = true) => {
    const updated = [...data]
    if (isDualMode) {
      updated[index] = { ...updated[index], [field]: { ...updated[index][field], [mode]: newValue } }
    } else {
      updated[index] = { ...updated[index], [field]: newValue }
    }
    updateField(storeField, updated)
  }

  const moveItem = (direction) => {
    if (index + direction < 0 || index + direction >= data.length) return
    const updated = [...data]
    const temp = updated[index]
    updated[index] = updated[index + direction]
    updated[index + direction] = temp
    updateField(storeField, updated)
  }

  const deleteItem = () => {
    const updated = data.filter((_, i) => i !== index)
    updateField(storeField, updated)
  }

  const scrollByStep = (dir) => {
    const pane = document.getElementById(`content-${mode}`)
    if (pane) {
      pane.scrollBy({ top: dir * pane.clientHeight * 0.9, behavior: 'smooth' })
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0.25, scale: 0.96 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ amount: 0.35 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="snap-card w-full flex flex-col justify-center py-4 sm:py-8 lg:py-10 relative items-center will-change-transform"
    >
      {index > 0 && (
        <button
          type="button"
          onClick={() => scrollByStep(-1)}
          className="hidden lg:block mb-4 p-2 text-slate-400 hover:text-blue-500 cursor-pointer z-30 transition-colors"
          aria-label="Previous project"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </button>
      )}

      <div
        className={`group relative w-full flex flex-col lg:flex-row items-center gap-4 sm:gap-6 lg:gap-8 p-5 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl border transition-shadow hover:shadow-xl ${
          !isAdmin ? 'cursor-pointer' : ''
        } ${
          isPro
            ? 'bg-white border-slate-200 hover:border-blue-300'
            : 'bg-black border-stone-800 hover:border-stone-600'
        }`}
        onClick={() => !isAdmin && navigate(`/detail/${projectType}/${project.id}`)}
      >
        {isAdmin && (
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex gap-1.5 sm:gap-2 z-50">
            <button
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/detail/${projectType}/${project.id}`)
              }}
              className="text-slate-400 hover:text-blue-500 bg-slate-100 dark:bg-stone-800 p-1 rounded"
              title="Detail Page"
            >
              <ExternalLink className="w-3 h-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                moveItem(-1)
              }}
              className="text-slate-400 hover:text-blue-500 bg-slate-100 dark:bg-stone-800 p-1 rounded"
              title="Move Up"
            >
              ↑
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                moveItem(1)
              }}
              className="text-slate-400 hover:text-blue-500 bg-slate-100 dark:bg-stone-800 p-1 rounded"
              title="Move Down"
            >
              ↓
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                deleteItem()
              }}
              className="text-slate-400 hover:text-red-500 bg-slate-100 dark:bg-stone-800 p-1 rounded"
              title="Delete"
            >
              ✕
            </button>
          </div>
        )}

        {(project.imageUrl || isAdmin) && (
          <div className="relative z-10 w-full lg:w-5/12 shrink-0 overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200 dark:border-stone-800 max-h-[21dvh] sm:max-h-[26dvh] lg:max-h-none">
            {isAdmin && (
              <EditableText
                value={project.imageUrl || '/assets/placeholder.png'}
                onChange={(val) => handleItemUpdate('imageUrl', val, false)}
                className="absolute top-2 left-2 z-20 bg-black/60 text-white text-xs p-1 rounded"
              />
            )}
            {project.imageUrl && (
              <img
                src={project.imageUrl}
                alt={project.title[mode]}
                loading="lazy"
                decoding="async"
                className="aspect-video w-full h-full object-cover transition-transform duration-500 lg:group-hover:scale-105"
              />
            )}
          </div>
        )}

        <div className={`relative z-10 w-full ${project.imageUrl || isAdmin ? 'lg:w-7/12' : ''} space-y-2.5 sm:space-y-3.5`}>
          <EditableText
            value={project.title[mode]}
            onChange={(val) => handleItemUpdate('title', val)}
            elementType="h3"
            className={`text-lg sm:text-xl lg:text-2xl font-bold leading-snug transition-colors ${
              isPro ? 'text-slate-900 group-hover:text-blue-600' : 'text-stone-100 group-hover:text-stone-300'
            }`}
          />

          <div className="flex">
            <EditableText
              value={project.category}
              onChange={(val) => handleItemUpdate('category', val, false)}
              elementType="span"
              className={`text-[11px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full ${
                isPro ? 'bg-blue-100 text-blue-700' : 'bg-stone-800 text-stone-300'
              }`}
            />
          </div>

          {project.description?.[mode] && (
            <EditableText
              value={project.description[mode]}
              onChange={(val) => handleItemUpdate('description', val)}
              multiline={true}
              renderAsList={true}
              elementType="div"
              className="text-xs sm:text-sm text-slate-600 dark:text-stone-400 leading-relaxed font-medium block"
            />
          )}
          {!project.description?.[mode] && isAdmin && (
            <EditableText
              value=""
              onChange={(val) => handleItemUpdate('description', val)}
              multiline={true}
              elementType="div"
              className="text-xs text-slate-400 italic block"
            />
          )}

          <ul className="flex flex-wrap gap-1.5 sm:gap-2 pt-1">
            {project.tags.map((tag, tIdx) => (
              <EditableText
                key={tIdx}
                value={tag}
                onChange={(val) => {
                  const newTags = [...project.tags]
                  newTags[tIdx] = val
                  handleItemUpdate('tags', newTags, false)
                }}
                elementType="li"
                className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full ${
                  isPro
                    ? 'bg-slate-100 text-slate-700'
                    : 'bg-stone-800/50 text-stone-400 border border-stone-700/50'
                }`}
              />
            ))}
            {isAdmin && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  const newTags = [...project.tags, 'New Tag']
                  handleItemUpdate('tags', newTags, false)
                }}
                className="text-[10px] font-bold uppercase py-1 px-2.5 rounded-full border border-dashed border-slate-400 text-slate-500 hover:bg-slate-100 dark:hover:bg-stone-800"
              >
                + Tag
              </button>
            )}
          </ul>

          {(project.link || project.github) && (
            <div className="flex gap-4 pt-1.5 sm:pt-3">
              {project.link && (
                <a
                  href={project.link}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className={`flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                    isPro ? 'text-blue-600 hover:text-blue-800' : 'text-stone-300 hover:text-white'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Live
                </a>
              )}
              {project.github && (
                <a
                  href={project.github}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className={`flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                    isPro ? 'text-slate-600 hover:text-slate-900' : 'text-stone-500 hover:text-stone-300'
                  }`}
                >
                  <Github className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Source
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {index < data.length - 1 && (
        <button
          type="button"
          onClick={() => scrollByStep(1)}
          className="hidden lg:block mt-4 p-2 text-slate-400 hover:text-blue-500 cursor-pointer z-30 transition-colors"
          aria-label="Next project"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      )}
    </motion.div>
  )
}

// eslint-disable-next-line react/prop-types
export default function Projects({ data, storeField }) {
  const { isAdmin, updateField } = useStore()

  const addNewProject = () => {
    const newProj = {
      id: Date.now().toString(),
      title: { professional: 'New Title', creative: 'Quirky Title' },
      description: { professional: 'First point.\nSecond point.', creative: 'Quirky point 1.\nQuirky point 2.' },
      category: 'Web Dev',
      tags: ['Tag1'],
      imageUrl: '',
      github: '',
      link: '',
      detailBlocks: [],
    }
    updateField(storeField, [newProj, ...data])
  }

  return (
    <div className="w-full relative">
      {isAdmin && (
        <div className="flex justify-end px-2 sm:px-6 pt-4 relative z-50">
          <button
            onClick={addNewProject}
            className="flex items-center gap-1 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-bold hover:bg-blue-200 transition"
          >
            <Plus className="w-4 h-4" /> Add Project
          </button>
        </div>
      )}
      <div className="flex flex-col w-full px-2 sm:px-6">
        {/* eslint-disable-next-line react/prop-types */}
        {data.map((project, index) => (
          <ProjectCard key={project.id} project={project} index={index} storeField={storeField} data={data} />
        ))}
      </div>
    </div>
  )
}
