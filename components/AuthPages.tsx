'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface AuthPagesProps { mode: 'login' | 'signin'; onAuthSuccess: () => void; onToggle: () => void; }

const AuthPages: React.FC<AuthPagesProps> = ({ mode, onAuthSuccess, onToggle }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-6 bg-gray-50">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm card p-8">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <i className={`fa-solid ${mode === 'login' ? 'fa-right-to-bracket' : 'fa-user-plus'} text-white text-sm`} />
          </div>
          <h2 className="text-xl font-bold text-gray-900">{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
          <p className="text-sm text-gray-500 mt-1">{mode === 'login' ? 'Sign in to continue' : 'Get started for free'}</p>
        </div>
        <form onSubmit={e => { e.preventDefault(); onAuthSuccess(); }} className="space-y-4">
          {mode === 'signin' && (
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Name</label><input type="text" placeholder="Jane Cooper" className="input-field" required /></div>
          )}
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="input-field" required /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="input-field" required /></div>
          <button type="submit" className="w-full btn-primary py-3 text-sm">{mode === 'login' ? 'Sign In' : 'Create Account'}</button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-500">
          {mode === 'login' ? "Don't have an account? " : "Already have one? "}
          <button onClick={onToggle} className="text-blue-600 font-semibold hover:underline">{mode === 'login' ? 'Sign Up' : 'Sign In'}</button>
        </p>
      </motion.div>
    </div>
  );
};

export default AuthPages;
