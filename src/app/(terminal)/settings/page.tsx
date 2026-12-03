'use client';

import { AlertTriangle, Bell, FileText, Link2, Lock, Scale, Shield } from 'lucide-react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const settingsSections = [
  {
    value: 'exchanges',
    title: 'Exchange connections',
    description: 'Connection state and credential management require an authorized exchange service.',
    icon: Link2,
  },
  {
    value: 'risk',
    title: 'Risk preferences',
    description: 'Risk limits and execution constraints are not configured or evaluated in this preview.',
    icon: AlertTriangle,
  },
  {
    value: 'notifications',
    title: 'Notifications',
    description: 'Delivery channels, read state, acknowledgement, and retention are not connected.',
    icon: Bell,
  },
  {
    value: 'security',
    title: 'Security',
    description: 'MFA, sessions, and credential operations require the approved identity service.',
    icon: Shield,
  },
  {
    value: 'audit',
    title: 'Audit history',
    description: 'No authoritative account or operational audit events are loaded.',
    icon: FileText,
  },
  {
    value: 'privacy',
    title: 'Privacy',
    description: 'Consent and data-management requests require approved versioned records and server workflows.',
    icon: Lock,
  },
  {
    value: 'compliance',
    title: 'Compliance',
    description: 'Jurisdiction and regulatory status have not been verified for this account.',
    icon: Scale,
  },
];

export default function SettingsPage() {
  return (
    <div className="p-6 md:p-8 space-y-8 pb-24 max-w-6xl mx-auto animate-page">
      <header className="space-y-1">
        <h1 className="text-3xl font-black tracking-tight uppercase leading-none">Settings</h1>
        <p className="text-text-secondary text-sm">Preview of account settings. No connected account configuration is loaded.</p>
      </header>

      <DemoDataNotice />

      <Tabs defaultValue="exchanges" className="space-y-6">
        <div className="scrollbar-hide overflow-x-auto pb-2 border-b border-border-subtle">
          <TabsList className="bg-transparent p-0 h-auto border-none inline-flex w-max gap-6">
            {settingsSections.map(({ value, title, icon: Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="gap-2 px-0 pb-3 font-bold uppercase text-[10px] border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent text-text-muted data-[state=active]:text-primary rounded-none transition-all"
              >
                <Icon size={16} aria-hidden="true" /> {title}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {settingsSections.map(({ value, title, description, icon: Icon }) => (
          <TabsContent key={value} value={value} className="animate-in fade-in duration-300">
            <section className="rounded-2xl border border-border-subtle bg-elevated/20 p-6 md:p-8 space-y-4">
              <div className="flex items-start gap-3">
                <Icon className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="space-y-2">
                  <h2 className="text-lg font-black uppercase text-text-primary">{title}</h2>
                  <p className="text-sm text-text-secondary">{description}</p>
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-100" role="status">
                Status unavailable — no authoritative settings were retrieved.
              </div>
              <Button type="button" disabled variant="outline" className="font-bold uppercase">
                Unavailable in preview
              </Button>
            </section>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
