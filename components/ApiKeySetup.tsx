'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';

const ApiKeySetup: React.FC<{ onSuccess: () => void }> = ({ onSuccess }) => {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleOpenKeyPicker = async () => {
    setIsProcessing(true);
    try {
      if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
        await window.aistudio.openSelectKey();
        localStorage.setItem('arena_gd_auth_status', JSON.stringify({ authorized: true, timestamp: Date.now() }));
        onSuccess();
      } else { alert('Please go to API Keys to add your key manually.'); setIsProcessing(false); }
    } catch { setIsProcessing(false); }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-6 bg-gray-50">
      <div className="max-w-lg text-center">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <i className="fa-solid fa-key text-blue-600 text-xl" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Connect API Key</h1>
          <p className="text-gray-500 mb-8 max-w-sm mx-auto">One API key powers all AI features. Your key stays local and is never sent to our servers.</p>
          <button onClick={handleOpenKeyPicker} disabled={isProcessing} className="btn-primary px-8 py-3.5 text-sm disabled:opacity-50">
            {isProcessing ? 'Connecting...' : 'Initialize'}
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default ApiKeySetup;
