'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Terminal, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { initializeFirebase } from '@/firebase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const { auth } = initializeFirebase();
      await sendPasswordResetEmail(auth, email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background noise-surface">
      <div className="w-full max-w-md p-8 rounded-3xl border border-border/80 bg-surface/70 backdrop-blur-xl shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2 group mb-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-primary-foreground font-black shadow-lg shadow-primary/20">
              <Terminal size={18} />
            </div>
            <span className="font-black text-xl tracking-tight uppercase gradient-text">AlphaForge</span>
          </Link>
          <h2 className="text-2xl font-black uppercase tracking-tight text-foreground">Reset Password</h2>
          <p className="text-xs text-muted-foreground font-medium">
            Enter your account email to receive a password reset link.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red/10 border border-red/20 flex items-center gap-2.5 text-xs font-bold text-red">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {sent ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3 text-xs text-emerald-400">
            <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Reset link sent</p>
              <p className="text-muted-foreground">
                If an account exists for <span className="text-foreground font-mono">{email}</span>, a reset link has been dispatched.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-black uppercase tracking-wider text-muted-foreground">Account Email</Label>
              <Input
                type="email"
                placeholder="trader@hedgefund.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11 bg-background/50 border-border/80"
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 uppercase text-xs font-black tracking-wider bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
            >
              {isLoading ? 'Sending...' : 'Send Reset Link'}
            </Button>
          </form>
        )}

        <div className="text-center pt-2 border-t border-border/40 text-xs text-muted-foreground">
          <Link href="/login" className="inline-flex items-center gap-1.5 font-bold text-foreground hover:underline">
            <ArrowLeft size={13} /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
