'use client';

import { motion } from 'framer-motion';
import {
  MessageSquare,
  Cpu,
  BarChart3,
  Video,
  TrendingUp,
  Users,
} from 'lucide-react';

const features = [
  {
    icon: MessageSquare,
    title: 'Real-time AI Discussions',
    description:
      'Engage in dynamic group discussions with AI participants that respond in real-time, adapting to the flow of conversation.',
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    icon: Cpu,
    title: 'Multi-Provider AI Support',
    description:
      'Powered by Groq, OpenAI, and Gemini. Automatic failover ensures uninterrupted sessions with the best available model.',
    color: 'bg-violet-50 text-violet-600',
  },
  {
    icon: BarChart3,
    title: 'Post-Session Analytics',
    description:
      'Get detailed evaluation reports scoring your content logic, communication, confidence, listening, and leadership skills.',
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    icon: Video,
    title: 'Session Recording & Playback',
    description:
      'Record your discussion sessions and replay them to review your performance and identify areas for improvement.',
    color: 'bg-sky-50 text-sky-600',
  },
  {
    icon: TrendingUp,
    title: 'Progress Tracking & Leaderboard',
    description:
      'Track your improvement over time with trend analysis. Compete with others on the global leaderboard.',
    color: 'bg-amber-50 text-amber-600',
  },
  {
    icon: Users,
    title: 'Role-Based Simulations',
    description:
      'Practice for MBA admissions, campus placements, corporate hiring, and more with context-specific AI personas.',
    color: 'bg-rose-50 text-rose-600',
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: 'easeOut' },
  },
};

export function Features() {
  return (
    <section className="py-24 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">
            Everything you need to{' '}
            <span className="text-gradient">excel</span>
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            ArenaGD gives you the tools, AI opponents, and analytics to
            transform your group discussion skills.
          </p>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {features.map((feature) => (
            <motion.div
              key={feature.title}
              variants={itemVariants}
              className="group relative rounded-xl border border-slate-200/60 bg-white p-6 transition-all hover:shadow-lg hover:border-slate-300/60"
            >
              <div
                className={`inline-flex items-center justify-center h-12 w-12 rounded-xl ${feature.color} mb-4`}
              >
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
