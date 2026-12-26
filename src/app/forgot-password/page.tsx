'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AuthShell } from '@/components/layout/AuthShell';
import { Button, TextField } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { api } from '@/lib/api';
import { useToast } from '@/providers/ToastProvider';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const toast = useToast();
  const { run, pending } = useAction();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  return (
    <AuthShell subtitle={step === 'request' ? 'Get a reset code by email' : `Enter the code sent to ${email}`}>
      {(settings) =>
        !settings.otpAvailable ? (
          <p className="muted">Password reset by email is not available. Contact your administrator.</p>
        ) : (
          <form
            className="form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (step === 'request') {
                if (await run(() => api.auth.forgotPassword(email.trim()), { success: 'Code sent', successDetail: 'Check your email.', failure: 'Request failed' })) setStep('reset');
                return;
              }
              if (password !== confirm) {
                toast.error('Passwords do not match');
                return;
              }
              if (await run(() => api.auth.resetPassword(email.trim(), code.trim(), password), { success: 'Password reset', successDetail: 'Sign in with your new password.', failure: 'Reset failed' })) {
                router.push('/');
              }
            }}
          >
            <TextField label="Email" type="email" required value={email} disabled={step === 'reset'} onChange={setEmail} />
            {step === 'reset' && (
              <>
                <TextField label="Verification code" required className="input-code" value={code} onChange={setCode} />
                <TextField label="New password" type="password" autoComplete="new-password" required minLength={settings.passwordMinLength}
                  hint={`At least ${settings.passwordMinLength} characters`} value={password} onChange={setPassword} />
                <TextField label="Confirm new password" type="password" autoComplete="new-password" required value={confirm} onChange={setConfirm} />
              </>
            )}
            <Button type="submit" size="lg" block loading={pending}>{step === 'request' ? 'Send reset code' : 'Reset password'}</Button>
            <Link href="/" className="row small justify-center mt-sm">
              <ArrowLeft size={14} /> Back to sign in
            </Link>
          </form>
        )
      }
    </AuthShell>
  );
}
