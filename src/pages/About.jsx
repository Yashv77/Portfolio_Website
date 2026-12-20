import { motion } from 'framer-motion'
import { useStore } from '../store/useStore'
import { useAppMode } from '../context/ModeContext'
import EditableText from '../components/EditableText'
import NextCardArrow from '../components/NextCardArrow'

export default function About() {
  const { aboutData, updateField } = useStore()
  const mode = useAppMode()
  const isPro = mode === 'professional'

  const handleUpdate = (newText) => {
    updateField('aboutData', { ...aboutData, [mode]: newText })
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
        className={`max-w-xl w-full p-5 sm:p-8 rounded-2xl sm:rounded-3xl transition-shadow ${
          isPro
            ? 'bg-white sm:bg-slate-50 border border-slate-200 text-slate-800 hover:shadow-xl'
            : 'bg-black border border-stone-800 text-stone-300 hover:border-stone-700'
        }`}
      >
        <EditableText
          value={aboutData[mode]}
          onChange={handleUpdate}
          multiline={true}
          elementType="p"
          className="text-sm sm:text-base md:text-lg leading-relaxed whitespace-pre-wrap block"
        />
      </div>
      <NextCardArrow />
    </motion.div>
  )
}
