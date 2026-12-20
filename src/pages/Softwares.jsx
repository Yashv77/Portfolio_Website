import { motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useAppMode } from '../context/ModeContext'
import EditableText from '../components/EditableText'
import NextCardArrow from '../components/NextCardArrow'

export default function Softwares() {
  const { softwaresData, updateField, isAdmin } = useStore()
  const mode = useAppMode()
  const isPro = mode === 'professional'

  const handleItemUpdate = (index, newValue) => {
    const updated = [...softwaresData]
    updated[index] = newValue
    updateField('softwaresData', updated)
  }

  return (
    <motion.div
      initial={{ opacity: 0.25, scale: 0.96 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ amount: 0.35 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="snap-card w-full flex flex-col justify-center items-center py-4 sm:py-8 lg:py-12 px-2 sm:px-6 will-change-transform"
    >
      <div
        className={`max-w-xl w-full p-5 sm:p-8 rounded-2xl sm:rounded-3xl border ${
          isPro
            ? 'bg-white border-slate-200'
            : 'bg-black border-stone-800'
        }`}
      >
        {isAdmin && (
          <div className="flex justify-end mb-3">
            <button
              onClick={() => updateField('softwaresData', [...softwaresData, 'New Software'])}
              className="flex items-center gap-1 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-bold hover:bg-blue-200 transition"
            >
              <Plus className="w-4 h-4" /> Add Software
            </button>
          </div>
        )}
        <ul className="flex flex-wrap gap-2 sm:gap-3.5 justify-center sm:justify-start">
          {softwaresData.map((software, index) => (
            <div key={index} className="flex items-center gap-1">
              <EditableText
                value={software}
                onChange={(val) => handleItemUpdate(index, val)}
                elementType="li"
                className={`text-xs sm:text-sm font-bold px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg transition-transform sm:hover:scale-105 ${
                  isPro
                    ? 'bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-100'
                    : 'bg-stone-800 text-stone-300 border border-stone-700 hover:bg-stone-700 hover:text-white'
                }`}
              />
              {isAdmin && (
                <button
                  onClick={() => updateField('softwaresData', softwaresData.filter((_, i) => i !== index))}
                  className="text-red-500 hover:text-red-700 ml-1 font-bold"
                  title="Remove"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </ul>
      </div>
      <NextCardArrow />
    </motion.div>
  )
}
