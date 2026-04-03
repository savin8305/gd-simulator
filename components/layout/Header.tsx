'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { GDStage } from '@/types';
import { getBestProvider } from '@/services/aiService';
import { getRankFromXP } from '@/constants';
import { useAppState } from '@/lib/context/AppContext';

const steps = [
  { route: '/lobby', label: 'Config', icon: 'fa-sliders' },
  { route: '/topics', label: 'Mission', icon: 'fa-crosshairs' },
  { route: '/discussion', label: 'Battle', icon: 'fa-microphone' },
  { route: '/feedback', label: 'Report', icon: 'fa-chart-pie' },
];

export default function Header() {
  const pathname = usePathname();
  const { userProfile, playerProfile, modelLoaded, navigateTo } = useAppState();

  const isSimActive = ['/lobby', '/topics', '/discussion', '/feedback'].includes(pathname);
  const currentStepIdx = steps.findIndex(s => s.route === pathname);

  return (
    <header className="h-14 bg-white/95 backdrop-blur border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-[100]">
      <button onClick={() => navigateTo(GDStage.LANDING)} className="flex items-center gap-2.5 group">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-sm">
          <i className="fa-solid fa-bolt-lightning text-white text-xs" />
        </div>
        <span className="text-base font-bold text-gray-900">Arena<span className="text-blue-600">GD</span></span>
      </button>

      {isSimActive && (
        <div className="hidden md:flex items-center gap-1">
          {steps.map((step, idx) => (
            <div key={step.route} className="flex items-center">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all ${
                idx === currentStepIdx ? 'bg-blue-50 text-blue-600' : idx < currentStepIdx ? 'text-blue-400' : 'text-gray-300'
              }`}>
                <i className={`fa-solid ${step.icon} text-xs`} />
                <span className="text-xs font-medium">{step.label}</span>
              </div>
              {idx < steps.length - 1 && <i className="fa-solid fa-chevron-right text-[8px] text-gray-300 mx-1" />}
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <nav className="hidden md:flex items-center gap-1">
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-50 border border-gray-200 mr-1">
            <div className={`w-1.5 h-1.5 rounded-full ${modelLoaded ? 'bg-green-500' : getBestProvider() ? 'bg-blue-500' : 'bg-yellow-500'} animate-pulse`} />
            <span className="text-[10px] font-medium text-gray-500">
              {getBestProvider()?.toUpperCase() || (modelLoaded ? 'LOCAL AI' : 'LOADING...')}
            </span>
          </div>
          {userProfile && (
            <button onClick={() => navigateTo(GDStage.MULTIPLAYER_LOBBY)}
              className="px-3 py-1.5 text-xs font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-lg transition-all border border-purple-100">
              <i className="fa-solid fa-users mr-1.5 text-[10px]" />Multiplayer
            </button>
          )}
          <button onClick={() => navigateTo(GDStage.SESSION_HISTORY)}
            className="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
            <i className="fa-solid fa-clock-rotate-left mr-1.5 text-[10px]" />History
          </button>
          <button onClick={() => navigateTo(GDStage.KEY_MANAGEMENT)}
            className="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
            <i className="fa-solid fa-key mr-1.5 text-[10px]" />API Keys
          </button>
          <button onClick={() => navigateTo(GDStage.ABOUT)}
            className="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
            About
          </button>
        </nav>
        {userProfile ? (
          <div className="flex items-center gap-2.5 pl-3 border-l border-gray-200">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-gray-900 leading-none">{userProfile.name}</p>
              {playerProfile && <p className="text-[10px] text-blue-500 font-medium">{getRankFromXP(playerProfile.xp).label}</p>}
            </div>
            <img src={userProfile.avatar} crossOrigin="anonymous" className="w-7 h-7 rounded-full border border-gray-200" alt="" />
          </div>
        ) : (
          <button onClick={() => navigateTo(GDStage.LOGIN)} className="btn-primary px-4 py-2 text-xs">Sign In</button>
        )}
      </div>
    </header>
  );
}
