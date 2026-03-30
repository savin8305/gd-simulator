'use client';

import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/button';

interface PricingPlan {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  highlighted: boolean;
  cta: string;
  href: string;
}

const plans: PricingPlan[] = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    description: 'Get started and see the difference AI practice makes.',
    features: [
      '5 sessions per month',
      'Basic analytics',
      '2 AI participants',
      'Standard topics library',
      'Community leaderboard',
    ],
    highlighted: false,
    cta: 'Start Free',
    href: '/register',
  },
  {
    name: 'Pro',
    price: '$19',
    period: '/month',
    description: 'For serious candidates preparing for competitive rounds.',
    features: [
      'Unlimited sessions',
      'Advanced analytics & radar charts',
      'All 5+ AI personas',
      'Session recording & playback',
      'Custom topics',
      'Priority AI models',
      'Export reports as PDF',
    ],
    highlighted: true,
    cta: 'Go Pro',
    href: '/register?plan=pro',
  },
  {
    name: 'Team',
    price: '$49',
    period: '/month',
    description: 'For coaching institutes and placement cells.',
    features: [
      'Everything in Pro',
      'Team management dashboard',
      'Custom AI personas',
      'API access',
      'Bulk session scheduling',
      'Analytics aggregation',
      'Priority support',
    ],
    highlighted: false,
    cta: 'Start Team Trial',
    href: '/register?plan=team',
  },
];

export function Pricing() {
  return (
    <section className="py-24 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Start free and upgrade as you grow. No hidden fees, cancel anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {plans.map((plan, idx) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className={clsx(
                'relative rounded-2xl p-8 flex flex-col',
                plan.highlighted
                  ? 'bg-white shadow-xl border-2 border-indigo-600 scale-[1.02]'
                  : 'bg-white border border-slate-200/60 shadow-sm',
              )}
            >
              {plan.highlighted && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center rounded-full gradient-brand px-4 py-1 text-xs font-semibold text-white shadow-md">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-lg font-semibold text-slate-900">
                  {plan.name}
                </h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-slate-900">
                    {plan.price}
                  </span>
                  <span className="text-sm text-slate-500">{plan.period}</span>
                </div>
                <p className="mt-3 text-sm text-slate-600">
                  {plan.description}
                </p>
              </div>

              <ul className="space-y-3 flex-1 mb-8">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 text-sm text-slate-700"
                  >
                    <Check className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Link href={plan.href}>
                <Button
                  variant={plan.highlighted ? 'primary' : 'outline'}
                  className="w-full"
                >
                  {plan.cta}
                </Button>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
