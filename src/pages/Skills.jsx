import { motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useAppMode } from '../context/ModeContext'
import EditableText from '../components/EditableText'
import NextCardArrow from '../components/NextCardArrow'

export default function Skills() {
  const { skillsData, updateField, isAdmin } = useStore()
  const mode = useAppMode()
  const isPro = mode === 'professional'

  const handleGroupUpdate = (groupIndex, field, newValue) => {
    const updated = [...skillsData]
    updated[groupIndex] = { ...updated[groupIndex], [field]: newValue }
    updateField('skillsData', updated)
  }

  const handleItemUpdate = (groupIndex, itemIndex, newValue) => {
    const updated = [...skillsData]
    updated[groupIndex].items[mode] = [...updated[groupIndex].items[mode]]
    updated[groupIndex].items[mode][itemIndex] = newValue
    updateField('skillsData', updated)
  }

  const addNewSkillGroup = () => {
    const newGroup = {
      category: 'New Category',
      items: { professional: ['Skill'], creative: ['Skill'] },
    }
    updateField('skillsData', [...skillsData, newGroup])
  }

  const moveGroup = (index, direction) => {
    if (index + direction < 0 || index + direction >= skillsData.length) return
    const updated = [...skillsData]
    const temp = updated[index]
    updated[index] = updated[index + direction]
    updated[index + direction] = temp
    updateField('skillsData', updated)
  }

  const deleteGroup = (index) => {
    const updated = skillsData.filter((_, i) => i !== index)
    updateField('skillsData', updated)
  }

  return (
    <motion.div
      initial={{ opacity: 0.25, scale: 0.96 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ amount: 0.3 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="snap-card w-full flex flex-col justify-center py-4 sm:py-8 lg:py-12 relative will-change-transform"
    >
      {isAdmin && (
        <div className="flex justify-end px-2 sm:px-6 mb-3 relative z-50">
          <button
            onClick={addNewSkillGroup}
            className="flex items-center gap-1 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-bold hover:bg-blue-200 transition"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </div>
      )}
      <div className="flex flex-col w-full px-2 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          {skillsData.map((skillGroup, idx) => (
            <div
              key={idx}
              className={`p-3.5 sm:p-6 rounded-2xl border relative ${
                isPro
                  ? 'bg-white border-slate-200'
                  : 'bg-black border-stone-800'
              }`}
            >
              {isAdmin && (
                <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 flex gap-1 sm:gap-2 z-50">
                  <button
                    onClick={() => moveGroup(idx, -1)}
                    className="text-slate-400 hover:text-blue-500 bg-slate-100 dark:bg-stone-800 p-1 rounded"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => moveGroup(idx, 1)}
                    className="text-slate-400 hover:text-blue-500 bg-slate-100 dark:bg-stone-800 p-1 rounded"
                  >
                    ↓
                  </button>
                  <button
                    onClick={() => deleteGroup(idx)}
                    className="text-slate-400 hover:text-red-500 bg-slate-100 dark:bg-stone-800 p-1 rounded"
                  >
                    ✕
                  </button>
                </div>
              )}
              <EditableText
                value={skillGroup.category}
                onChange={(val) => handleGroupUpdate(idx, 'category', val)}
                elementType="h3"
                className={`text-sm sm:text-lg font-bold mb-2.5 sm:mb-4 ${isPro ? 'text-slate-900' : 'text-stone-100'}`}
              />
              <ul className="flex flex-wrap gap-1.5 sm:gap-2">
                {skillGroup.items[mode].map((item, itemIdx) => (
                  <EditableText
                    key={itemIdx}
                    value={item}
                    onChange={(val) => handleItemUpdate(idx, itemIdx, val)}
                    elementType="li"
                    className={`text-[10px] sm:text-xs font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full leading-tight ${
                      isPro
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-stone-800/50 text-stone-400 border border-stone-700/50'
                    }`}
                  />
                ))}
                {isAdmin && (
                  <button
                    onClick={() => {
                      const updated = [...skillsData]
                      updated[idx].items[mode] = [...updated[idx].items[mode], 'New Skill']
                      updateField('skillsData', updated)
                    }}
                    className="text-[10px] font-bold uppercase py-1 px-2.5 rounded-full border border-dashed border-slate-400 text-slate-500 hover:bg-slate-100 dark:hover:bg-stone-800"
                  >
                    + Skill
                  </button>
                )}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-center">
        <NextCardArrow />
      </div>
    </motion.div>
  )
}
