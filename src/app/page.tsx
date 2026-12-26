'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound, Lock, Mail } from 'lucide-react';
import { AuthShell } from '@/components/layout/AuthShell';
import { Button, Field } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { api } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';

type Mode = 'password' | 'otp';

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, signedIn } = useAuth();
  const { run, pending } = useAction();
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [loading, user, router]);

  const loginWithPassword = () =>
    run(async () => signedIn(await api.auth.login(email.trim(), password)), { success: 'Signed in', failure: 'Sign-in failed' });

  const sendCode = async () => {
    if (await run(() => api.auth.sendOtp(email.trim()), { success: 'Code sent', successDetail: 'Check your email.', failure: 'Could not send code' })) {
      setCodeSent(true);
    }
  };

  const verifyCode = () =>
    run(async () => signedIn(await api.auth.verifyOtp(email.trim(), code.trim())), { success: 'Signed in', failure: 'Verification failed' });

  return (
    <AuthShell subtitle="Sign in to continue">
      {(settings) => (
        <>
          {settings.otpAvailable && (
            <div className="segmented">
              {(['password', 'otp'] as const).map((m) => (
                <button key={m} type="button" className={`tab-btn ${mode === m ? 'tab-btn-active' : ''}`} onClick={() => setMode(m)}>
                  {m === 'password' ? 'Password' : 'Email code'}
                </button>
              ))}
            </div>
          )}

          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              if (mode === 'password') void loginWithPassword();
              else if (!codeSent) void sendCode();
              else void verifyCode();
            }}
          >
            <Field label="Email" required>
              <span className="input-icon-wrap">
                <Mail size={16} />
                <input className="input" type="email" autoComplete="username" required value={email} disabled={codeSent}
                  onChange={(e) => setEmail(e.target.value)} />
              </span>
            </Field>

            {mode === 'password' && (
              <Field label="Password" required>
                <span className="input-icon-wrap">
                  <Lock size={16} />
                  <input className="input" type="password" autoComplete="current-password" required value={password}
                    onChange={(e) => setPassword(e.target.value)} />
                </span>
              </Field>
            )}

            {mode === 'otp' && codeSent && (
              <Field label="Verification code" required hint={`Sent to ${email}`}>
                <span className="input-icon-wrap">
                  <KeyRound size={16} />
                  <input className="input input-code" inputMode="numeric" autoComplete="one-time-code" required value={code}
                    onChange={(e) => setCode(e.target.value)} />
                </span>
              </Field>
            )}

            {settings.otpAvailable && mode === 'password' && (
              <div className="row-between small">
                <span />
                <Link href="/forgot-password">Forgot password?</Link>
              </div>
            )}

            <div className="form-actions">
              {mode === 'otp' && codeSent && (
                <Button variant="outline" onClick={() => { setCodeSent(false); setCode(''); }}>Change email</Button>
              )}
              <Button type="submit" size="lg" loading={pending} icon={<ArrowRight size={18} />}>
                {mode === 'password' ? 'Sign in' : codeSent ? 'Verify & sign in' : 'Send code'}
              </Button>
            </div>
          </form>
        </>
      )}
    </AuthShell>
  );
}
