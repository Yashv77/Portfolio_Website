import { motion } from 'framer-motion';

/**
 * Pure GPU-composited ambient liquid background.
 * - Replaces 120px-140px CSS Gaussian blur + animated border-radius + mix-blend-mode
 *   with pre-feathered radial gradients that fade to alpha=0 at 70% radius.
 * - Only `transform: translate3d(...) scale(...)` and `opacity` are animated,
 *   eliminating tile clipping flashes, CPU mask re-rasterization, and mobile GPU lag.
 */
// eslint-disable-next-line react/prop-types
export default function LiquidBackground({ darkOpacity }) {
  const isMotionValue = darkOpacity && typeof darkOpacity === 'object' && 'get' in darkOpacity;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[-1] pointer-events-none overflow-hidden select-none"
      style={{ contain: 'strict' }}
    >
      {/* 1. Professional (Light) Base + Soft Radial Silk Orbs */}
      <div className="absolute inset-0 bg-[#f0f2f5]">
        <div
          className="absolute -top-[25%] -left-[20%] w-[85vw] h-[85vw] min-w-[420px] min-h-[420px] animate-silk-a"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(148, 163, 184, 0.36) 0%, rgba(203, 213, 225, 0.18) 38%, rgba(240, 242, 245, 0) 70%)',
          }}
        />
        <div
          className="absolute -bottom-[28%] -right-[20%] w-[90vw] h-[90vw] min-w-[440px] min-h-[440px] animate-silk-b"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(168, 162, 158, 0.28) 0%, rgba(214, 211, 209, 0.14) 40%, rgba(240, 242, 245, 0) 70%)',
          }}
        />
        <div
          className="absolute top-[12%] left-[22%] w-[70vw] h-[70vw] min-w-[360px] min-h-[360px] animate-silk-c"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(156, 163, 175, 0.24) 0%, rgba(209, 213, 219, 0.1) 40%, rgba(240, 242, 245, 0) 70%)',
          }}
        />
      </div>

      {/* 2. Creative (Dark) Crossfade Layer — Compositor-Only Opacity Transition */}
      <motion.div
        style={isMotionValue ? { opacity: darkOpacity } : undefined}
        animate={!isMotionValue ? { opacity: Number(darkOpacity || 0) } : undefined}
        transition={!isMotionValue ? { duration: 0.35, ease: 'easeOut' } : undefined}
        className="absolute inset-0 bg-[#070708] will-change-[opacity]"
      >
        <div
          className="absolute -top-[25%] -left-[20%] w-[85vw] h-[85vw] min-w-[420px] min-h-[420px] animate-silk-a"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(63, 63, 70, 0.42) 0%, rgba(39, 39, 42, 0.2) 38%, rgba(7, 7, 8, 0) 70%)',
          }}
        />
        <div
          className="absolute -bottom-[28%] -right-[20%] w-[90vw] h-[90vw] min-w-[440px] min-h-[440px] animate-silk-b"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(68, 64, 60, 0.4) 0%, rgba(41, 37, 36, 0.18) 40%, rgba(7, 7, 8, 0) 70%)',
          }}
        />
        <div
          className="absolute top-[12%] left-[22%] w-[70vw] h-[70vw] min-w-[360px] min-h-[360px] animate-silk-c"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(52, 52, 56, 0.32) 0%, rgba(24, 24, 27, 0.14) 40%, rgba(7, 7, 8, 0) 70%)',
          }}
        />
      </motion.div>
    </div>
  );
}
