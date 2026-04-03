'use client';

import React from 'react';

// React 19 class component workaround
const _React = React as any;

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundaryInner extends (_React.Component as any) {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: any) {
    console.error('ArenaGD Error:', error, info);
  }

  render() {
    const self = this as any;
    if (self.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-8" style={{ background: '#0a0e1a' }}>
          <div className="max-w-md w-full glass-card rounded-2xl p-8 text-center">
            <div className="w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center"
              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <i className="fa-solid fa-triangle-exclamation text-2xl text-red-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-3 font-gaming">System Error</h2>
            <p className="text-sm text-slate-400 mb-2 font-body">Something went wrong in the arena.</p>
            <p className="text-xs text-red-400/60 font-mono mb-6 p-3 rounded-lg bg-red-500/5 border border-red-500/10 text-left overflow-auto max-h-32">
              {self.state.error?.message || 'Unknown error'}
            </p>
            <button
              onClick={() => { self.setState({ hasError: false, error: null }); window.location.reload(); }}
              className="btn-gaming-solid px-6 py-3 rounded-xl text-xs tracking-wider">
              <i className="fa-solid fa-arrow-rotate-left mr-2" />Restart
            </button>
          </div>
        </div>
      );
    }
    return self.props.children;
  }
}

const ErrorBoundary = ErrorBoundaryInner as unknown as React.ComponentType<Props>;
export default ErrorBoundary;
