'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';
import { AlertCircle, Lock, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Forgot-password mode
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const supabase = createClient();

  const handleSignIn = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data?.user) {
        const { data: userRecord } = await supabase
          .from('users')
          .select('roles:role_id (name)')
          .eq('id', data.user.id)
          .maybeSingle();

        const roleName = userRecord?.roles?.name;

        if (roleName && roleName !== 'Admission Applicant') {
          router.push('/staff');
        } else {
          router.push('/applicant');
        }
      }
    } catch (err) {
      setErrorMsg('An unexpected error occurred. Please verify your Supabase configuration.');
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setErrorMsg('');

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setResetSuccess(true);
      }
    } catch (err) {
      setErrorMsg('Failed to send reset email. Please try again.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F5F8] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link
          href="/"
          className="inline-flex items-center text-xs font-medium text-[#073B78] hover:text-[#174F8A] mb-4 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Main Portal
        </Link>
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
          {forgotMode ? 'Reset Your Password' : 'Admission Grievance Portal Login'}
        </h2>
        <p className="mt-0.5 text-center text-xs text-slate-500">
          {forgotMode
            ? 'Enter your registered email to receive a password reset link'
            : 'Sign in to track your grievances or respond to verification notices'}
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <Card>
          {forgotMode ? (
            /* ── Forgot Password Panel ── */
            <form onSubmit={handleForgotPassword}>
              <CardContent className="space-y-4 pt-6">
                {errorMsg && (
                  <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start">
                    <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                {resetSuccess ? (
                  <div className="p-3 rounded-md bg-[#DCE7F3] border border-[#b8cfea] text-[#073B78] text-xs flex items-start">
                    <CheckCircle2 className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                    <span>
                      Password reset link sent! Check your email inbox (and spam folder) for a link to reset your password.
                    </span>
                  </div>
                ) : (
                  <Input
                    label="Registered Email Address"
                    id="resetEmail"
                    type="email"
                    required
                    placeholder="your@email.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                  />
                )}
              </CardContent>
              <CardFooter className="flex flex-col space-y-3">
                {!resetSuccess && (
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="w-full"
                    disabled={resetLoading}
                  >
                    {resetLoading ? 'Sending...' : 'Send Reset Link'}
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setResetSuccess(false);
                    setErrorMsg('');
                  }}
                  className="text-xs text-[#073B78] hover:text-[#174F8A] font-medium underline underline-offset-2 transition-colors"
                >
                  ← Back to Sign In
                </button>
              </CardFooter>
            </form>
          ) : (
            /* ── Sign In Panel ── */
            <form onSubmit={handleSignIn}>
              <CardContent className="space-y-4 pt-6">
                {errorMsg && (
                  <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start">
                    <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                {infoMsg && (
                  <div className="p-3 rounded-md bg-[#DCE7F3] border border-[#b8cfea] text-[#073B78] text-xs flex items-start">
                    <CheckCircle2 className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                    <span>{infoMsg}</span>
                  </div>
                )}

                <Input
                  label="Registered Email Address"
                  id="email"
                  type="email"
                  required
                  placeholder="applicant@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                <div>
                  <PasswordInput
                    label="Password"
                    id="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <div className="text-right mt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotMode(true);
                        setResetEmail(email);
                        setErrorMsg('');
                      }}
                      className="text-[11px] text-[#073B78] hover:text-[#174F8A] font-medium underline underline-offset-2 transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="flex flex-col space-y-3">
                <Button type="submit" variant="primary" size="md" className="w-full" disabled={loading}>
                  <Lock className="w-3.5 h-3.5 mr-1.5" />
                  {loading ? 'Authenticating...' : 'Sign In'}
                </Button>

                <div className="text-center pt-2 border-t border-[#DCE7F3] w-full">
                  <p className="text-xs text-slate-500">
                    New admission applicant?{' '}
                    <Link href="/register" className="font-semibold text-[#073B78] hover:text-[#174F8A]">
                      Register here
                    </Link>
                  </p>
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
