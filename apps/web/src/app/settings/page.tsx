'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { User, CreditCard, Cpu, Save, Crown, Check } from 'lucide-react';
import { clsx } from 'clsx';
import { Header } from '@/components/layout/header';
import { Card, CardHeader, CardBody, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { FullPageLoader } from '@/components/ui/loading';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/api';
import type { Subscription, UpdateProfileRequest } from '@arenagd/shared';

const tabs = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'subscription', label: 'Subscription', icon: CreditCard },
  { id: 'ai', label: 'AI Preferences', icon: Cpu },
] as const;

type TabId = (typeof tabs)[number]['id'];

export default function SettingsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('profile');

  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isSaving, setSaving] = useState(false);

  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [preferredProvider, setPreferredProvider] = useState('auto');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setAvatarUrl(user.avatarUrl || '');
    }
  }, [user]);

  useEffect(() => {
    async function fetchSubscription() {
      try {
        const sub = await api.get<Subscription>('/subscriptions/me');
        setSubscription(sub);
      } catch {
        // no subscription
      }
    }
    if (isAuthenticated) {
      fetchSubscription();
    }
  }, [isAuthenticated]);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const data: UpdateProfileRequest = { name };
      if (avatarUrl.trim()) {
        data.avatarUrl = avatarUrl.trim();
      }
      await api.patch('/auth/me', data);
      await refreshUser();
      toast.success('Profile updated successfully.');
    } catch {
      toast.error('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Settings</h1>
          <p className="text-sm text-slate-600 mb-8">
            Manage your account, subscription, and preferences.
          </p>
        </motion.div>

        {/* Tabs */}
        <div className="flex items-center gap-1 bg-white rounded-lg border border-slate-200 p-1 mb-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors flex-1 justify-center',
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50',
              )}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            <Card>
              <CardHeader
                title="Profile Settings"
                description="Update your personal information."
              />
              <CardBody className="space-y-6">
                <div className="flex items-center gap-4">
                  <Avatar
                    src={avatarUrl || user.avatarUrl}
                    name={name || user.name}
                    size="xl"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                    <Badge variant="primary" size="sm" className="mt-1">
                      {user.role}
                    </Badge>
                  </div>
                </div>

                <Input
                  label="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />

                <Input
                  label="Avatar URL"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://api.dicebear.com/7.x/avataaars/svg?seed=..."
                  hint="Leave blank to use default initials avatar."
                />
              </CardBody>
              <CardFooter>
                <Button
                  onClick={handleSaveProfile}
                  isLoading={isSaving}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Save Changes
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        )}

        {/* Subscription Tab */}
        {activeTab === 'subscription' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader
                title="Current Plan"
                description="Manage your subscription."
              />
              <CardBody>
                <div className="flex items-center gap-4 mb-6">
                  <div className="h-12 w-12 rounded-xl bg-amber-50 flex items-center justify-center">
                    <Crown className="h-6 w-6 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-slate-900">
                      {subscription?.plan || 'Free'} Plan
                    </p>
                    <Badge
                      variant={
                        subscription?.status === 'ACTIVE' ? 'success' : 'default'
                      }
                      size="sm"
                      dot
                    >
                      {subscription?.status || 'Active'}
                    </Badge>
                  </div>
                </div>

                {subscription && (
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="p-3 rounded-lg bg-slate-50">
                      <p className="text-slate-500">Sessions Used</p>
                      <p className="font-semibold text-slate-900">
                        {subscription.sessionsUsed} /{' '}
                        {subscription.sessionsLimit === -1
                          ? 'Unlimited'
                          : subscription.sessionsLimit}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50">
                      <p className="text-slate-500">Tokens Used</p>
                      <p className="font-semibold text-slate-900">
                        {(subscription.tokensUsed / 1000).toFixed(1)}k /{' '}
                        {subscription.tokensLimit === -1
                          ? 'Unlimited'
                          : `${(subscription.tokensLimit / 1000).toFixed(0)}k`}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50">
                      <p className="text-slate-500">Period Start</p>
                      <p className="font-semibold text-slate-900">
                        {new Date(subscription.currentPeriodStart).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50">
                      <p className="text-slate-500">Period End</p>
                      <p className="font-semibold text-slate-900">
                        {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                )}
              </CardBody>
            </Card>

            {/* Upgrade Options */}
            {(!subscription || subscription.plan === 'FREE') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    plan: 'Pro',
                    price: '$19/mo',
                    features: [
                      'Unlimited sessions',
                      'Advanced analytics',
                      'All AI personas',
                      'Session recording',
                    ],
                  },
                  {
                    plan: 'Team',
                    price: '$49/mo',
                    features: [
                      'Everything in Pro',
                      'Team management',
                      'Custom personas',
                      'API access',
                    ],
                  },
                ].map((option) => (
                  <Card key={option.plan} className="relative">
                    {option.plan === 'Pro' && (
                      <Badge
                        variant="primary"
                        size="sm"
                        className="absolute -top-2 right-4"
                      >
                        Recommended
                      </Badge>
                    )}
                    <CardHeader
                      title={`${option.plan} Plan`}
                      description={option.price}
                    />
                    <CardBody>
                      <ul className="space-y-2">
                        {option.features.map((f) => (
                          <li
                            key={f}
                            className="flex items-center gap-2 text-sm text-slate-700"
                          >
                            <Check className="h-4 w-4 text-indigo-600" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </CardBody>
                    <CardFooter>
                      <Button variant="outline" className="w-full">
                        Upgrade to {option.plan}
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* AI Preferences Tab */}
        {activeTab === 'ai' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            <Card>
              <CardHeader
                title="AI Provider Preferences"
                description="Choose your preferred AI provider for discussions."
              />
              <CardBody className="space-y-4">
                {[
                  {
                    id: 'auto',
                    name: 'Automatic',
                    desc: 'System selects the best available provider.',
                  },
                  {
                    id: 'groq',
                    name: 'Groq',
                    desc: 'Ultra-fast inference for real-time discussions.',
                  },
                  {
                    id: 'openai',
                    name: 'OpenAI',
                    desc: 'GPT models with broad capabilities.',
                  },
                  {
                    id: 'gemini',
                    name: 'Gemini',
                    desc: 'Google DeepMind models.',
                  },
                ].map((provider) => (
                  <label
                    key={provider.id}
                    className={clsx(
                      'flex items-center gap-4 rounded-xl border p-4 cursor-pointer transition-all',
                      preferredProvider === provider.id
                        ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500'
                        : 'border-slate-200 hover:border-slate-300',
                    )}
                  >
                    <input
                      type="radio"
                      name="provider"
                      value={provider.id}
                      checked={preferredProvider === provider.id}
                      onChange={(e) => setPreferredProvider(e.target.value)}
                      className="accent-indigo-600"
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {provider.name}
                      </p>
                      <p className="text-xs text-slate-500">{provider.desc}</p>
                    </div>
                  </label>
                ))}
              </CardBody>
              <CardFooter>
                <Button
                  leftIcon={<Save className="h-4 w-4" />}
                  onClick={() => toast.success('AI preferences saved.')}
                >
                  Save Preferences
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        )}
      </main>
    </div>
  );
}
