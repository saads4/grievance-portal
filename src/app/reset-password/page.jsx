'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [sessionReady, setSessionReady] = useState(false);

  // Supabase sends the user back with a token_hash fragment; the client SDK
  // automatically exchanges it and establishes a session via onAuthStateChange.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setSessionReady(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setSuccessMsg('Password updated successfully! Redirecting to sign in…');
        setTimeout(() => router.push('/login'), 2500);
      }
    } catch (err) {
      setErrorMsg('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F5F8] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-2">
          <img
            src="/logo.jpeg"
            alt="Dwarkadas J. Sanghvi College of Engineering"
            className="w-16 h-16 object-contain rounded-lg border border-[#DCE7F3] bg-white p-1 shadow-sm"
          />
        </div>
        <h1 className="text-sm font-bold text-[#073B78]">
          Dwarkadas J. Sanghvi College of Engineering
        </h1>
        <h2 className="mt-1 text-center text-lg font-bold tracking-tight text-[#343A40]">
          Set New Password
        </h2>
        <p className="mt-0.5 text-center text-xs text-slate-500">
          Enter and confirm your new password below
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <Card>
          {!sessionReady ? (
            <CardContent className="pt-6">
              <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-xs flex items-start">
                <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                <span>
                  Validating your reset link… If this takes too long,{' '}
                  <Link href="/login" className="font-semibold underline">
                    request a new link
                  </Link>
                  .
                </span>
              </div>
            </CardContent>
          ) : (
            <form onSubmit={handleReset}>
              <CardContent className="space-y-4 pt-6">
                {errorMsg && (
                  <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start">
                    <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                {successMsg && (
                  <div className="p-3 rounded-md bg-[#DCE7F3] border border-[#b8cfea] text-[#073B78] text-xs flex items-start">
                    <CheckCircle2 className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <PasswordInput
                  label="New Password (min 6 characters)"
                  id="newPassword"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <PasswordInput
                  label="Confirm New Password"
                  id="confirmNewPassword"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </CardContent>

              <CardFooter className="flex flex-col space-y-3">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="w-full"
                  disabled={loading || !!successMsg}
                >
                  <Lock className="w-3.5 h-3.5 mr-1.5" />
                  {loading ? 'Updating…' : 'Update Password'}
                </Button>
                <div className="text-center">
                  <Link
                    href="/login"
                    className="text-xs text-slate-500 hover:text-[#073B78] transition-colors"
                  >
                    Back to Sign In
                  </Link>
                </div>
              </CardFooter>
            </form>
          )}
        </Card>

        <div className="mt-6 text-center text-[11px] text-slate-400">
          Protected institutional system. Unauthorized access attempts are monitored and recorded.
        </div>
      </div>
    </div>
  );
}
