'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useAppState } from '@/lib/context/AppContext';

export default function LoadingOverlay() {
  const { isEvaluating, retryStatus, error, setError } = useAppState();

  return (
    <>
      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-[200] max-w-xl p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
            <i className="fa-solid fa-circle-exclamation text-red-400 shrink-0" />
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600"><i className="fa-solid fa-xmark" /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(isEvaluating || retryStatus) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center p-8 text-center bg-white/90 backdrop-blur-sm">
            <div className="w-12 h-12 border-[3px] border-gray-200 border-t-blue-600 rounded-full animate-spin mb-6" />
            {retryStatus ? (
              <>
                <h2 className="text-lg font-bold text-gray-900 mb-2">Rate Limited</h2>
                <p className="text-sm text-gray-500">Retrying in {Math.round(retryStatus.delay / 1000)}s (attempt {retryStatus.attempt})...</p>
              </>
            ) : (
              <>
                <h2 className="text-lg font-bold text-gray-900 mb-2">Generating Report</h2>
                <p className="text-sm text-gray-500">Analyzing your discussion performance...</p>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
