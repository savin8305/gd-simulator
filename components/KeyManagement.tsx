'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserApiKey, AIProvider } from '../types';
import { PROVIDER_INFO } from '../services/aiService';

const KEY_STORAGE = 'arena_user_keys';
const PROVIDERS: AIProvider[] = ['groq', 'gemini', 'openai', 'claude'];

const KeyManagement: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [keys, setKeys] = useState<UserApiKey[]>([]);
  const [newKey, setNewKey] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newProvider, setNewProvider] = useState<AIProvider>('groq');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => { try { const s = localStorage.getItem(KEY_STORAGE); if (s) setKeys(JSON.parse(s)); } catch {} }, []);

  const notify = (type: 'success' | 'error', msg: string) => { setToast({ type, msg }); setTimeout(() => setToast(null), 3000); };
  const saveKeys = (u: UserApiKey[]) => { setKeys(u); localStorage.setItem(KEY_STORAGE, JSON.stringify(u)); };
  const mask = (k: string) => k.length <= 8 ? '••••••••' : `${k.slice(0, 6)}••••${k.slice(-4)}`;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim()) return;
    if (keys.some(k => k.key === newKey.trim())) { notify('error', 'Key already exists.'); return; }
    const pKeys = keys.filter(k => k.provider === newProvider);
    saveKeys([...keys, { id: crypto.randomUUID(), key: newKey.trim(), label: newLabel.trim() || `${PROVIDER_INFO[newProvider].label} Key ${pKeys.length + 1}`, provider: newProvider, isActive: true, isDefault: pKeys.length === 0, addedAt: Date.now() }]);
    setNewKey(''); setNewLabel('');
    notify('success', `${PROVIDER_INFO[newProvider].label} key added.`);
  };

  const deleteKey = (id: string) => { const t = keys.find(k => k.id === id); const u = keys.filter(k => k.id !== id); if (t?.isDefault) { const sp = u.filter(k => k.provider === t.provider); if (sp.length > 0) sp[0].isDefault = true; } saveKeys(u); notify('success', 'Key removed.'); };
  const toggleStatus = (id: string) => saveKeys(keys.map(k => k.id === id ? { ...k, isActive: !k.isActive } : k));
  const setDefault = (id: string) => { const t = keys.find(k => k.id === id); if (!t) return; saveKeys(keys.map(k => ({ ...k, isDefault: k.provider === t.provider ? k.id === id : k.isDefault, isActive: k.id === id ? true : k.isActive }))); notify('success', 'Default updated.'); };

  const pColors: Record<AIProvider, string> = { groq: 'text-orange-600 bg-orange-50', openai: 'text-green-600 bg-green-50', gemini: 'text-blue-600 bg-blue-50', claude: 'text-purple-600 bg-purple-50' };
  const pIcons: Record<AIProvider, string> = { groq: 'fa-bolt', openai: 'fa-robot', gemini: 'fa-gem', claude: 'fa-brain' };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto px-6 py-10 pb-24">
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className={`fixed top-20 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-lg shadow-lg z-[1000] text-sm font-medium ${toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">API Keys</h1>
          <p className="text-sm text-gray-500">Add keys for AI providers. <a href="https://console.groq.com/keys" target="_blank" rel="noopener" className="text-blue-600 underline">Groq is free</a>.</p>
        </div>
        <button onClick={onBack} className="btn-secondary px-4 py-2 text-sm"><i className="fa-solid fa-arrow-left mr-1.5" />Back</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <div className="card p-6 sticky top-20">
            <form onSubmit={handleAdd} className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-900">Add API Key</h3>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Provider</label>
                <div className="grid grid-cols-3 gap-2">
                  {PROVIDERS.map(p => (
                    <button key={p} type="button" onClick={() => setNewProvider(p)}
                      className={`flex flex-col items-center gap-1 p-3 rounded-lg border-2 text-center transition-all ${newProvider === p ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                      <div className={`w-8 h-8 rounded-lg ${pColors[p]} flex items-center justify-center`}><i className={`fa-solid ${pIcons[p]} text-xs`} /></div>
                      <span className="text-xs font-semibold text-gray-700">{PROVIDER_INFO[p].label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Label</label><input type="text" value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="Optional label" className="input-field" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">API Key</label><input type="password" value={newKey} onChange={e => setNewKey(e.target.value)} placeholder={newProvider === 'groq' ? 'gsk_...' : newProvider === 'openai' ? 'sk-...' : 'AIzaSy...'} required className="input-field font-mono" /></div>
              <button type="submit" className="w-full btn-primary py-2.5 text-sm">Add Key</button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {PROVIDERS.map(provider => {
            const pk = keys.filter(k => k.provider === provider);
            return (
              <div key={provider}>
                <div className="flex items-center gap-2 mb-2 px-1">
                  <div className={`w-5 h-5 rounded ${pColors[provider]} flex items-center justify-center`}><i className={`fa-solid ${pIcons[provider]} text-[8px]`} /></div>
                  <span className="text-sm font-semibold text-gray-700">{PROVIDER_INFO[provider].label}</span>
                  <span className="text-xs text-gray-400 ml-auto">{pk.filter(k => k.isActive).length} active</span>
                </div>
                {pk.length === 0 ? (
                  <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center text-sm text-gray-400">No keys configured</div>
                ) : (
                  <div className="space-y-2">
                    {pk.map(k => (
                      <div key={k.id} className={`card p-4 flex items-center justify-between group ${!k.isActive ? 'opacity-40' : ''}`}>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${k.isDefault ? pColors[provider] : 'bg-gray-100 text-gray-400'}`}>
                            <i className={`fa-solid ${k.isDefault ? 'fa-star' : 'fa-key'} text-xs`} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2"><p className="text-sm font-semibold text-gray-900 truncate">{k.label}</p>{k.isDefault && <span className="text-[10px] font-semibold bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">Default</span>}</div>
                            <p className="text-xs text-gray-400 font-mono">{mask(k.key)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {!k.isDefault && <button onClick={() => setDefault(k.id)} className="w-7 h-7 rounded bg-gray-100 text-gray-400 flex items-center justify-center hover:text-blue-600"><i className="fa-solid fa-crown text-[10px]" /></button>}
                          <button onClick={() => toggleStatus(k.id)} className={`w-7 h-7 rounded flex items-center justify-center ${k.isActive ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}><i className={`fa-solid ${k.isActive ? 'fa-toggle-on' : 'fa-toggle-off'} text-xs`} /></button>
                          <button onClick={() => deleteKey(k.id)} className="w-7 h-7 rounded bg-gray-100 text-gray-300 flex items-center justify-center hover:text-red-500"><i className="fa-solid fa-trash text-[10px]" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};

export default KeyManagement;
