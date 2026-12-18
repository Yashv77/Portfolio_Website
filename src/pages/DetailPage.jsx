import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Plus, Trash2, Type, Image, LinkIcon, ArrowUp, ArrowDown, FileText, Code, Upload, Loader2 } from 'lucide-react'
import { useStore } from '../store/useStore'
import { uploadAsset } from '../utils/api'
import LiquidBackground from '../components/LiquidBackground'

// Block type definitions
const BLOCK_TYPES = [
  { type: 'text', label: 'Text / Paragraph', icon: Type },
  { type: 'heading', label: 'Heading', icon: Type },
  { type: 'image', label: 'Image', icon: Image },
  { type: 'link', label: 'Link Card', icon: LinkIcon },
  { type: 'document', label: 'Document / PDF', icon: FileText },
  { type: 'embed', label: 'Embed (iframe)', icon: Code },
]

// Upload file to self-hosted VPS storage
async function uploadToVps(file, folder = 'images') {
  return uploadAsset(file, folder)
}


// Resolve which store field + item from the URL params
function resolveItem(type, id, store) {
  const fieldMap = {
    experience: 'experienceData',
    education: 'educationData',
    'academic-project': 'academicProjectsData',
    'personal-project': 'personalProjectsData',
    extracurricular: 'extracurricularData',
    blog: 'blogData',
  }
  const storeField = fieldMap[type]
  if (!storeField) return null
  const data = store[storeField]
  if (!data) return null
  const index = data.findIndex(item => item.id === id)
  if (index === -1) return null
  return { storeField, data, index, item: data[index] }
}

// File upload button component
function FileUploadButton({ onUpload, accept, label, className }) {
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef(null)

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadToVps(file, accept?.includes('pdf') ? 'documents' : 'images')
      onUpload(url)
    } catch (err) {
      console.error('Upload failed:', err)
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <label className={`inline-flex items-center gap-1.5 cursor-pointer text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${className || 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}>
      {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
      {uploading ? 'Uploading...' : label || 'Upload'}
      <input ref={inputRef} type="file" accept={accept} onChange={handleFile} className="hidden" />
    </label>
  )
}


// Render a single block
function RenderBlock({ block, isAdmin, onUpdate, onDelete, onMove, totalBlocks, blockIndex }) {
  const isPro = useStore(state => state.mode) === 'professional'

  if (block.type === 'heading') {
    return (
      <div className="relative group">
        {isAdmin ? (
          <div className="flex items-start gap-2">
            <BlockControls onDelete={onDelete} onMove={onMove} totalBlocks={totalBlocks} blockIndex={blockIndex} />
            <input
              className={`w-full bg-transparent text-2xl md:text-3xl font-bold outline-none border-b-2 border-transparent focus:border-blue-500 py-2 ${isPro ? 'text-slate-900' : 'text-stone-100'}`}
              value={block.content}
              onChange={e => onUpdate({ ...block, content: e.target.value })}
              placeholder="Heading text..."
            />
          </div>
        ) : (
          <h2 className={`text-2xl md:text-3xl font-bold py-2 ${isPro ? 'text-slate-900' : 'text-stone-100'}`}>{block.content}</h2>
        )}
      </div>
    )
  }

  if (block.type === 'text') {
    return (
      <div className="relative group">
        {isAdmin ? (
          <div className="flex items-start gap-2">
            <BlockControls onDelete={onDelete} onMove={onMove} totalBlocks={totalBlocks} blockIndex={blockIndex} />
            <textarea
              className={`w-full bg-transparent outline-none border border-transparent focus:border-blue-500 rounded-lg p-3 min-h-[120px] text-base leading-relaxed resize-y ${isPro ? 'text-slate-700' : 'text-stone-300'}`}
              value={block.content}
              onChange={e => onUpdate({ ...block, content: e.target.value })}
              placeholder="Write your paragraph here..."
            />
          </div>
        ) : (
          <div className={`text-base leading-relaxed whitespace-pre-line ${isPro ? 'text-slate-700' : 'text-stone-300'}`}>
            {block.content}
          </div>
        )}
      </div>
    )
  }

  if (block.type === 'image') {
    return (
      <div className="relative group">
        {isAdmin && <BlockControls onDelete={onDelete} onMove={onMove} totalBlocks={totalBlocks} blockIndex={blockIndex} />}
        {block.url ? (
          <div className="rounded-2xl overflow-hidden shadow-lg">
            <img src={block.url} alt={block.caption || ''} className="w-full object-cover" />
            {block.caption && (
              <p className={`text-center text-xs py-2 ${isPro ? 'text-slate-500 bg-slate-50' : 'text-stone-500 bg-stone-900'}`}>{block.caption}</p>
            )}
          </div>
        ) : null}
        {isAdmin && (
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex gap-2 items-center">
              <input
                className="flex-1 text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none"
                value={block.url || ''}
                onChange={e => onUpdate({ ...block, url: e.target.value })}
                placeholder="Image URL or upload →"
              />
              <FileUploadButton accept="image/*" label="Upload Image" onUpload={(url) => onUpdate({ ...block, url })} />
            </div>
            <input
              className="text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none"
              value={block.caption || ''}
              onChange={e => onUpdate({ ...block, caption: e.target.value })}
              placeholder="Caption (optional)..."
            />
          </div>
        )}
      </div>
    )
  }

  if (block.type === 'link') {
    return (
      <div className="relative group">
        {isAdmin && <BlockControls onDelete={onDelete} onMove={onMove} totalBlocks={totalBlocks} blockIndex={blockIndex} />}
        {!isAdmin ? (
          <a
            href={block.url}
            target="_blank"
            rel="noreferrer"
            className={`flex items-center gap-3 p-4 rounded-xl border transition-all hover:shadow-md ${isPro ? 'bg-blue-50 border-blue-200 hover:border-blue-400' : 'bg-stone-900 border-stone-700 hover:border-stone-500'}`}
          >
            <LinkIcon className={`w-5 h-5 shrink-0 ${isPro ? 'text-blue-600' : 'text-stone-400'}`} />
            <div>
              <div className={`font-bold text-sm ${isPro ? 'text-blue-700' : 'text-stone-200'}`}>{block.text || block.url}</div>
              {block.description && <div className={`text-xs mt-1 ${isPro ? 'text-slate-500' : 'text-stone-500'}`}>{block.description}</div>}
            </div>
          </a>
        ) : (
          <div className="flex flex-col gap-2">
            <input className="text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none" value={block.url || ''} onChange={e => onUpdate({ ...block, url: e.target.value })} placeholder="Link URL..." />
            <input className="text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none" value={block.text || ''} onChange={e => onUpdate({ ...block, text: e.target.value })} placeholder="Link title..." />
            <input className="text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none" value={block.description || ''} onChange={e => onUpdate({ ...block, description: e.target.value })} placeholder="Short description..." />
          </div>
        )}
      </div>
    )
  }

  if (block.type === 'document') {
    return (
      <div className="relative group">
        {isAdmin && <BlockControls onDelete={onDelete} onMove={onMove} totalBlocks={totalBlocks} blockIndex={blockIndex} />}
        {block.url ? (
          <div className="rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:border-stone-700">
            <div className={`flex items-center gap-3 px-4 py-3 ${isPro ? 'bg-slate-50' : 'bg-stone-900'}`}>
              <FileText className={`w-5 h-5 ${isPro ? 'text-red-500' : 'text-red-400'}`} />
              <span className={`font-bold text-sm flex-1 ${isPro ? 'text-slate-700' : 'text-stone-200'}`}>{block.title || 'Document'}</span>
              <a href={block.url} target="_blank" rel="noreferrer" className={`text-xs font-bold px-3 py-1 rounded-full transition-colors ${isPro ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' : 'bg-stone-700 text-stone-200 hover:bg-stone-600'}`}>
                Open ↗
              </a>
            </div>
            <iframe 
              src={block.url.includes('drive.google.com') ? block.url.replace('/view', '/preview') : block.url}
              className="w-full border-0"
              style={{ height: block.height || '600px' }}
              title={block.title || 'Embedded Document'}
              allow="autoplay"
            />
          </div>
        ) : null}
        {isAdmin && (
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex gap-2 items-center">
              <input className="flex-1 text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none" value={block.url || ''} onChange={e => onUpdate({ ...block, url: e.target.value })} placeholder="Document URL or upload →" />
              <FileUploadButton accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx" label="Upload Doc" onUpload={(url) => onUpdate({ ...block, url })} className="bg-red-100 text-red-700 hover:bg-red-200" />
            </div>
            <div className="flex gap-2">
              <input className="flex-1 text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none" value={block.title || ''} onChange={e => onUpdate({ ...block, title: e.target.value })} placeholder="Document title..." />
              <input className="w-24 text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none" value={block.height || '600px'} onChange={e => onUpdate({ ...block, height: e.target.value })} placeholder="Height" />
            </div>
          </div>
        )}
      </div>
    )
  }

  if (block.type === 'embed') {
    return (
      <div className="relative group">
        {isAdmin && <BlockControls onDelete={onDelete} onMove={onMove} totalBlocks={totalBlocks} blockIndex={blockIndex} />}
        {block.url ? (
          <div className="rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:border-stone-700">
            {block.title && (
              <div className={`flex items-center gap-3 px-4 py-3 ${isPro ? 'bg-slate-50' : 'bg-stone-900'}`}>
                <Code className={`w-5 h-5 ${isPro ? 'text-purple-500' : 'text-purple-400'}`} />
                <span className={`font-bold text-sm ${isPro ? 'text-slate-700' : 'text-stone-200'}`}>{block.title}</span>
              </div>
            )}
            <iframe 
              src={block.url}
              className="w-full border-0"
              style={{ height: block.height || '400px' }}
              title={block.title || 'Embedded Content'}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : null}
        {isAdmin && (
          <div className="flex flex-col gap-2 mt-2">
            <input className="text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none" value={block.url || ''} onChange={e => onUpdate({ ...block, url: e.target.value })} placeholder="Embed URL (YouTube, Figma, CodePen, etc.)..." />
            <div className="flex gap-2">
              <input className="flex-1 text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none" value={block.title || ''} onChange={e => onUpdate({ ...block, title: e.target.value })} placeholder="Title (optional)..." />
              <input className="w-24 text-sm p-2 rounded border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-slate-900 dark:text-white outline-none" value={block.height || '400px'} onChange={e => onUpdate({ ...block, height: e.target.value })} placeholder="Height" />
            </div>
          </div>
        )}
      </div>
    )
  }

  return null
}

function BlockControls({ onDelete, onMove, totalBlocks, blockIndex }) {
  return (
    <div className="flex flex-col gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
      {blockIndex > 0 && <button onClick={() => onMove(-1)} className="p-1 text-slate-400 hover:text-blue-500 bg-slate-100 dark:bg-stone-800 rounded"><ArrowUp className="w-3 h-3" /></button>}
      {blockIndex < totalBlocks - 1 && <button onClick={() => onMove(1)} className="p-1 text-slate-400 hover:text-blue-500 bg-slate-100 dark:bg-stone-800 rounded"><ArrowDown className="w-3 h-3" /></button>}
      <button onClick={onDelete} className="p-1 text-slate-400 hover:text-red-500 bg-slate-100 dark:bg-stone-800 rounded"><Trash2 className="w-3 h-3" /></button>
    </div>
  )
}


export default function DetailPage() {
  const { type, id } = useParams()
  const navigate = useNavigate()
  const store = useStore()
  const { isAdmin, updateField, mode, fetchSupabaseData, saveSupabaseData, isSaving, saveSuccess, saveError } = store
  const isPro = mode === 'professional'
  const isBlog = type === 'blog'
  const [showAddBlock, setShowAddBlock] = useState(false)

  useEffect(() => {
    fetchSupabaseData()
  }, [])

  const resolved = resolveItem(type, id, store)
  if (!resolved) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f0f2f5] dark:bg-[#070708]">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-900 dark:text-stone-100 mb-4">Page Not Found</h1>
          <Link to="/" className="text-blue-600 hover:underline font-bold">← Back to Portfolio</Link>
        </div>
      </div>
    )
  }

  const { storeField, data, index, item } = resolved
  const blocks = item.detailBlocks || []

  const updateBlocks = (newBlocks) => {
    const updated = [...data]
    updated[index] = { ...updated[index], detailBlocks: newBlocks }
    updateField(storeField, updated)
  }

  const addBlock = (blockType) => {
    const newBlock = { id: Date.now().toString(), type: blockType, content: '' }
    if (blockType === 'image') { newBlock.url = ''; newBlock.caption = '' }
    if (blockType === 'link') { newBlock.url = ''; newBlock.text = ''; newBlock.description = '' }
    if (blockType === 'document') { newBlock.url = ''; newBlock.title = ''; newBlock.height = '600px' }
    if (blockType === 'embed') { newBlock.url = ''; newBlock.title = ''; newBlock.height = '400px' }
    updateBlocks([...blocks, newBlock])
    setShowAddBlock(false)
  }

  const updateBlock = (blockIdx, updatedBlock) => {
    const nb = [...blocks]
    nb[blockIdx] = updatedBlock
    updateBlocks(nb)
  }

  const deleteBlock = (blockIdx) => {
    updateBlocks(blocks.filter((_, i) => i !== blockIdx))
  }

  const moveBlock = (blockIdx, direction) => {
    const nb = [...blocks]
    const temp = nb[blockIdx]
    nb[blockIdx] = nb[blockIdx + direction]
    nb[blockIdx + direction] = temp
    updateBlocks(nb)
  }

  // Derive display fields
  const displayTitle = item.title?.[mode] || item.title?.professional || item.degree || 'Untitled'
  const subtitle = item.company || item.organization || item.institution || ''
  const dateStr = item.period || item.date || item.year || ''
  const descText = item.description?.[mode] || item.excerpt?.[mode] || (typeof item.description === 'string' ? item.description : '')

  // Format type label
  const typeLabels = { experience: 'Experience', education: 'Education', 'academic-project': 'Academic Project', 'personal-project': 'Personal Project', extracurricular: 'Extracurricular', blog: 'Blog Post' }

  const blocksSection = (
    <div className="space-y-6 sm:space-y-8">
      {/* CONTENT BLOCKS */}
      {blocks.map((block, bIdx) => (
        <motion.div
          key={block.id}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: Math.min(bIdx * 0.04, 0.25) }}
        >
          <RenderBlock
            block={block}
            isAdmin={isAdmin}
            onUpdate={(updated) => updateBlock(bIdx, updated)}
            onDelete={() => deleteBlock(bIdx)}
            onMove={(dir) => moveBlock(bIdx, dir)}
            totalBlocks={blocks.length}
            blockIndex={bIdx}
          />
        </motion.div>
      ))}

      {/* ADD BLOCK BUTTON */}
      {isAdmin && (
        <div className="mt-8 border-t border-dashed border-slate-300 dark:border-stone-700 pt-8">
          {!showAddBlock ? (
            <button
              onClick={() => setShowAddBlock(true)}
              className="w-full flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-stone-700 text-slate-400 dark:text-stone-500 hover:border-blue-400 hover:text-blue-500 transition-colors font-bold text-sm"
            >
              <Plus className="w-5 h-5" /> Add Content Block
            </button>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {BLOCK_TYPES.map((bt) => (
                <button
                  key={bt.type}
                  onClick={() => addBlock(bt.type)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all hover:scale-105 ${
                    isPro
                      ? 'border-slate-200 hover:border-blue-400 bg-white hover:shadow-md'
                      : 'border-stone-700 hover:border-stone-500 bg-stone-900'
                  }`}
                >
                  <bt.icon className={`w-6 h-6 ${isPro ? 'text-blue-600' : 'text-stone-300'}`} />
                  <span className={`text-xs font-bold ${isPro ? 'text-slate-700' : 'text-stone-300'}`}>{bt.label}</span>
                </button>
              ))}
              <button
                onClick={() => setShowAddBlock(false)}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-stone-700 text-slate-400 dark:text-stone-500 hover:bg-red-50 dark:hover:bg-red-900/10 hover:text-red-500 hover:border-red-300 transition-colors"
              >
                <span className="text-xs font-bold">Cancel</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* EMPTY STATE */}
      {blocks.length === 0 && !isAdmin && (
        <div
          className={`text-center py-16 rounded-2xl border-2 border-dashed ${
            isPro ? 'border-slate-200 text-slate-400' : 'border-stone-800 text-stone-600'
          }`}
        >
          <p className="text-lg font-medium">No detailed content yet.</p>
          <p className="text-sm mt-1">Check back later for more details.</p>
        </div>
      )}
    </div>
  )

  return (
    <div className="bg-transparent dark:bg-transparent transition-colors duration-300 ease-in-out relative min-h-[100dvh] w-full flex justify-center">
      {/* GPU-COMPOSITED LIQUID SILK BACKGROUND */}
      <LiquidBackground darkOpacity={isPro ? 0 : 1} />

      {isBlog ? (
        /* EDITORIAL TOP-DOWN BLOG LAYOUT */
        <article className="w-full max-w-3xl px-5 sm:px-8 md:px-10 py-8 sm:py-14 font-sans relative z-10">
          <button
            onClick={() => navigate('/')}
            className={`inline-flex items-center gap-2 font-bold text-sm mb-8 transition-colors ${
              isPro ? 'text-slate-500 hover:text-slate-900' : 'text-stone-500 hover:text-white'
            }`}
          >
            <ArrowLeft className="w-4 h-4" /> Back to Portfolio
          </button>

          <header className="pb-8 mb-8 border-b border-slate-200/80 dark:border-stone-800">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span
                className={`inline-block text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${
                  isPro ? 'bg-blue-100 text-blue-700' : 'bg-stone-800 text-stone-400'
                }`}
              >
                {typeLabels[type] || type}
              </span>
              {dateStr && (
                <span className={`text-xs font-semibold ${isPro ? 'text-slate-500' : 'text-stone-500'}`}>
                  {dateStr}
                </span>
              )}
              {isAdmin && (
                <span className="text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-100 px-3 py-1 rounded-full">
                  Editing Mode
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-slate-900 dark:text-stone-100">
              {displayTitle}
            </h1>

            {descText && (
              <p className="mt-4 leading-relaxed text-slate-600 dark:text-stone-400 text-base sm:text-lg whitespace-pre-line">
                {descText}
              </p>
            )}

            {item.tags && item.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-5">
                {item.tags.map((tag, i) => (
                  <span
                    key={i}
                    className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${
                      isPro ? 'bg-slate-100 text-slate-600' : 'bg-stone-800/70 text-stone-400 border border-stone-700/50'
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {item.coverImage && (
              <div className="mt-6 rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:border-stone-800">
                <img src={item.coverImage} alt={displayTitle} className="w-full max-h-[420px] object-cover" />
              </div>
            )}
          </header>

          <main className="pb-20">{blocksSection}</main>
        </article>
      ) : (
        /* DETAIL PAGE LAYOUT FOR PROJECTS / EXPERIENCE / EDUCATION / EXTRACURRICULAR */
        <div className="w-full max-w-screen-xl px-5 sm:px-8 font-sans md:px-12 lg:px-16 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-start lg:gap-14 py-8 sm:py-12 lg:py-16">
            {/* LEFT SIDE - STICKY ITEM SUMMARY */}
            <header className="lg:sticky lg:top-16 lg:w-5/12 flex flex-col gap-2 pb-8 lg:pb-0 border-b border-slate-200/80 dark:border-stone-800 lg:border-b-0 shrink-0">
              <button
                onClick={() => navigate('/')}
                className={`inline-flex items-center gap-2 font-bold text-sm mb-5 w-max transition-colors ${
                  isPro ? 'text-slate-500 hover:text-slate-900' : 'text-stone-500 hover:text-white'
                }`}
              >
                <ArrowLeft className="w-4 h-4" /> Back to Portfolio
              </button>

              <span
                className={`inline-block w-max text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-2 ${
                  isPro ? 'bg-blue-100 text-blue-700' : 'bg-stone-800 text-stone-400'
                }`}
              >
                {typeLabels[type] || type}
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-slate-900 dark:text-stone-100">
                {displayTitle}
              </h1>

              {subtitle && (
                <h2 className={`mt-1 text-base sm:text-lg font-medium tracking-tight ${isPro ? 'text-blue-600' : 'text-stone-400'}`}>
                  {subtitle}
                </h2>
              )}

              {dateStr && (
                <p className={`text-sm mt-1 ${isPro ? 'text-slate-500' : 'text-stone-500'}`}>
                  {dateStr}
                </p>
              )}

              {descText && (
                <p className="mt-4 leading-relaxed text-slate-600 dark:text-stone-400 text-sm sm:text-base whitespace-pre-line">
                  {descText}
                </p>
              )}

              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {item.tags.map((tag, i) => (
                    <span
                      key={i}
                      className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${
                        isPro ? 'bg-slate-100 text-slate-600' : 'bg-stone-800/50 text-stone-400 border border-stone-700/50'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {isAdmin && (
                <span className="inline-block w-max text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-100 px-3 py-1 rounded-full mt-4">
                  Editing Mode
                </span>
              )}
            </header>

            {/* RIGHT SIDE - TOP-ALIGNED DETAIL CONTENT */}
            <main className="lg:w-7/12 pt-8 lg:pt-0 pb-20 relative z-20">
              {blocksSection}
            </main>
          </div>
        </div>
      )}

      {/* FLOATING ADMIN SAVE PANEL */}
      {isAdmin && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
          {saveSuccess && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-emerald-500 text-white px-4 py-2 rounded shadow text-sm font-bold">
              Successfully Saved to VPS
            </motion.div>
          )}
          {saveError && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-600 text-white px-4 py-2 rounded shadow text-sm font-bold max-w-sm">
              {saveError}
            </motion.div>
          )}
          <button 
            onClick={saveSupabaseData}
            disabled={isSaving}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full shadow-xl font-bold tracking-wider transition hover:scale-105 disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Save to Cloud"}
          </button>
        </div>
      )}
    </div>
  )
}
