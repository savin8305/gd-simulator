'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Plus, Users, Globe, Lock, Sparkles } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardBody } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { useSessionStore } from '@/stores/session.store';
import { SimulationContext, type CreateSessionRequest } from '@arenagd/shared';

const SIMULATION_CONTEXTS = [
  { value: SimulationContext.UG_PLACEMENT, label: 'Undergraduate Placement GD' },
  { value: SimulationContext.MBA_ADMISSION, label: 'MBA Admission GD' },
  { value: SimulationContext.CORPORATE_HIRE, label: 'Corporate Hiring GD' },
  { value: SimulationContext.GOVT_SERVICES, label: 'Government Services GD' },
  { value: SimulationContext.DEBATE, label: 'Open Debate' },
  { value: SimulationContext.CASE_STUDY, label: 'Case Study Discussion' },
  { value: SimulationContext.INTERVIEW, label: 'Panel Interview' },
];

const PREDEFINED_TOPICS = [
  'Is artificial intelligence a threat to human employment?',
  'Should higher education be free for everyone?',
  'Work from home vs. work from office: which is better?',
  'Is social media doing more harm than good?',
  'Startups vs. corporates: where should freshers go?',
  'Climate change: individual responsibility vs. government policy',
];

const AI_PERSONAS = [
  { id: 'arjun', name: 'Arjun the Analyst', role: 'Analytical Thinker' },
  { id: 'priya', name: 'Priya the Challenger', role: 'Aggressive Debater' },
  { id: 'meera', name: 'Meera the Empath', role: 'Empathetic Communicator' },
  { id: 'vikram', name: 'Vikram the Moderator', role: 'Discussion Moderator' },
  { id: 'riya', name: 'Riya the Contrarian', role: "Devil's Advocate" },
];

export function CreateSessionForm() {
  const router = useRouter();
  const { createSession } = useSessionStore();

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const [simulationContext, setSimulationContext] = useState<SimulationContext>(
    SimulationContext.UG_PLACEMENT,
  );
  const [selectedPersonas, setSelectedPersonas] = useState<string[]>(['arjun', 'priya']);
  const [maxParticipants, setMaxParticipants] = useState(6);
  const [isPublic, setIsPublic] = useState(true);
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const togglePersona = (id: string) => {
    setSelectedPersonas((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const finalTopic = topic === 'custom' ? customTopic : topic;
    if (!title.trim() || !finalTopic.trim()) {
      setError('Please provide a title and topic.');
      return;
    }

    if (selectedPersonas.length === 0) {
      setError('Select at least one AI persona.');
      return;
    }

    setSubmitting(true);
    try {
      const data: CreateSessionRequest = {
        title: title.trim(),
        topic: finalTopic.trim(),
        simulationContext,
        maxParticipants,
        isPublic,
        aiPersonaIds: selectedPersonas,
      };
      const session = await createSession(data);
      router.push(`/session/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create session');
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl mx-auto">
      <Card>
        <CardHeader
          title="Session Details"
          description="Set up the basic information for your discussion."
        />
        <CardBody className="space-y-4">
          <Input
            label="Session Title"
            placeholder="e.g., AI Ethics Discussion Round 3"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Simulation Context
            </label>
            <select
              value={simulationContext}
              onChange={(e) =>
                setSimulationContext(e.target.value as SimulationContext)
              }
              className="input-base"
            >
              {SIMULATION_CONTEXTS.map((ctx) => (
                <option key={ctx.value} value={ctx.value}>
                  {ctx.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Topic
            </label>
            <div className="space-y-2">
              {PREDEFINED_TOPICS.map((t) => (
                <label
                  key={t}
                  className={clsx(
                    'flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-all text-sm',
                    topic === t
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700',
                  )}
                >
                  <input
                    type="radio"
                    name="topic"
                    value={t}
                    checked={topic === t}
                    onChange={(e) => setTopic(e.target.value)}
                    className="accent-indigo-600"
                  />
                  {t}
                </label>
              ))}
              <label
                className={clsx(
                  'flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-all text-sm',
                  topic === 'custom'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700',
                )}
              >
                <input
                  type="radio"
                  name="topic"
                  value="custom"
                  checked={topic === 'custom'}
                  onChange={(e) => setTopic(e.target.value)}
                  className="accent-indigo-600"
                />
                Custom topic
              </label>
              {topic === 'custom' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="ml-7"
                >
                  <Input
                    placeholder="Enter your custom topic..."
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                  />
                </motion.div>
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="AI Personas"
          description="Choose which AI participants will join the discussion."
        />
        <CardBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {AI_PERSONAS.map((persona) => {
              const selected = selectedPersonas.includes(persona.id);
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => togglePersona(persona.id)}
                  className={clsx(
                    'flex items-center gap-3 rounded-xl border p-3 text-left transition-all',
                    selected
                      ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500'
                      : 'border-slate-200 hover:border-slate-300',
                  )}
                >
                  <Avatar name={persona.name} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {persona.name}
                    </p>
                    <p className="text-xs text-slate-500">{persona.role}</p>
                  </div>
                  <div
                    className={clsx(
                      'ml-auto h-5 w-5 rounded-md border-2 flex items-center justify-center transition-colors',
                      selected
                        ? 'border-indigo-600 bg-indigo-600'
                        : 'border-slate-300',
                    )}
                  >
                    {selected && (
                      <svg
                        viewBox="0 0 12 12"
                        className="h-3 w-3 text-white"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M2 6l3 3 5-5" />
                      </svg>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Session Settings"
          description="Configure participation and visibility."
        />
        <CardBody className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Max Participants: {maxParticipants}
            </label>
            <input
              type="range"
              min={2}
              max={8}
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>2</span>
              <span>8</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isPublic ? (
                <Globe className="h-5 w-5 text-indigo-600" />
              ) : (
                <Lock className="h-5 w-5 text-slate-500" />
              )}
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {isPublic ? 'Public Session' : 'Private Session'}
                </p>
                <p className="text-xs text-slate-500">
                  {isPublic
                    ? 'Anyone can find and join'
                    : 'Only invited users can join'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsPublic(!isPublic)}
              className={clsx(
                'relative h-6 w-11 rounded-full transition-colors',
                isPublic ? 'bg-indigo-600' : 'bg-slate-300',
              )}
            >
              <span
                className={clsx(
                  'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                  isPublic && 'translate-x-5',
                )}
              />
            </button>
          </div>
        </CardBody>
      </Card>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Button
        type="submit"
        size="lg"
        className="w-full"
        isLoading={isSubmitting}
        leftIcon={isSubmitting ? undefined : <Sparkles className="h-5 w-5" />}
      >
        Create Session
      </Button>
    </form>
  );
}
