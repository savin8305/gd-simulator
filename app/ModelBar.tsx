'use client';

import { useAppState } from '@/lib/context/AppContext';

export default function ModelBar() {
  const { modelLoaded, modelProgress } = useAppState();

  if (modelLoaded || modelProgress <= 0 || modelProgress >= 100) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[300] bg-white border-t border-gray-200 shadow-lg">
      <div className="max-w-xl mx-auto px-6 py-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium text-gray-600"><i className="fa-solid fa-microchip mr-1.5 text-blue-500" />Loading local AI...</span>
          <span className="text-xs text-gray-400">{modelProgress}%</span>
        </div>
        <div className="xp-bar"><div className="xp-bar-fill" style={{ width: `${modelProgress}%` }} /></div>
      </div>
    </div>
  );
}
