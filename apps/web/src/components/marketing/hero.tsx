'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Play, Users, TrendingUp, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';

const stats = [
  { label: '10,000+ sessions', icon: Users },
  { label: '95% improvement rate', icon: TrendingUp },
  { label: '4.9 rating', icon: Star },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-slate-50">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-indigo-200/30 rounded-full blur-3xl" />
        <div className="absolute top-40 right-20 w-96 h-96 bg-violet-200/20 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-1/3 w-80 h-80 bg-sky-200/20 rounded-full blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-20 pb-24 sm:pt-28 sm:pb-32">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-1.5 text-sm font-medium text-indigo-700 border border-indigo-100 mb-6">
              <span className="flex h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
              AI-Powered Group Discussion Practice
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900"
          >
            Master Group Discussions{' '}
            <span className="text-gradient">with AI</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed"
          >
            Practice with intelligent AI participants that challenge, support,
            and evaluate your discussion skills. Get detailed analytics and
            climb the leaderboard.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link href="/register">
              <Button size="lg" rightIcon={<ArrowRight className="h-5 w-5" />}>
                Start Practicing Free
              </Button>
            </Link>
            <Button
              variant="outline"
              size="lg"
              leftIcon={<Play className="h-5 w-5" />}
            >
              Watch Demo
            </Button>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-20 relative mx-auto max-w-4xl"
        >
          <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-1 shadow-2xl shadow-indigo-500/25">
            <div className="rounded-xl bg-slate-900 p-6 sm:p-8">
              <div className="flex items-center gap-2 mb-4">
                <div className="h-3 w-3 rounded-full bg-red-400" />
                <div className="h-3 w-3 rounded-full bg-amber-400" />
                <div className="h-3 w-3 rounded-full bg-emerald-400" />
                <span className="ml-3 text-xs text-slate-500">
                  ArenaGD Discussion Room
                </span>
              </div>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="h-8 w-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-400 shrink-0">
                    AT
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-indigo-400">
                        Arjun the Analyst
                      </span>
                      <span className="text-[10px] rounded bg-violet-500/20 text-violet-400 px-1.5 py-0.5">
                        AI
                      </span>
                    </div>
                    <p className="text-sm text-slate-300">
                      Let&apos;s look at this systematically. The data suggests that AI will create more
                      jobs than it eliminates. Can you substantiate your claim otherwise?
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="h-8 w-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-xs font-bold text-emerald-400 shrink-0">
                    You
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-emerald-400">
                        You
                      </span>
                    </div>
                    <p className="text-sm text-slate-300">
                      Good point, Arjun. However, the World Economic Forum report also highlights
                      that 85 million jobs may be displaced by 2025...
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-bounce" />
                    <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-bounce [animation-delay:0.1s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-bounce [animation-delay:0.2s]" />
                  </div>
                  <span>Priya the Challenger is typing...</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.7 }}
          className="mt-16 flex flex-wrap items-center justify-center gap-8 sm:gap-12"
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-2 text-slate-500"
            >
              <stat.icon className="h-5 w-5 text-indigo-500" />
              <span className="text-sm font-medium">{stat.label}</span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
