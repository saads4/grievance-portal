'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const supabase = createClient();

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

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
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            name: name.trim(),
            phone: phone.trim(),
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data?.session) {
        router.push('/applicant');
      } else {
        setSuccessMsg(
          'Registration successful! Please check your email inbox to confirm your account, or sign in.'
        );
        setLoading(false);
      }
    } catch (err) {
      setErrorMsg('Registration failed. Please check network connection and Supabase settings.');
      setLoading(false);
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
          New Admission Applicant Registration
        </h2>
        <p className="mt-0.5 text-center text-xs text-slate-500">
          Register to raise admission grievances and submit verification documents
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <Card>
          <form onSubmit={handleRegister}>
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

              <Input
                label="Full Name (as per Admission Application)"
                id="name"
                required
                placeholder="Candidate Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                label="Email Address"
                id="email"
                type="email"
                required
                placeholder="candidate@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Mobile Phone Number"
                id="phone"
                type="tel"
                placeholder="+91 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <PasswordInput
                label="Create Password (min 6 characters)"
                id="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <PasswordInput
                label="Confirm Password"
                id="confirmPassword"
                required
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </CardContent>

            <CardFooter className="flex flex-col space-y-3">
              <Button type="submit" variant="primary" size="md" className="w-full" disabled={loading}>
                {loading ? 'Creating Account...' : 'Complete Applicant Registration'}
              </Button>

              <div className="text-center pt-2 border-t border-[#DCE7F3] w-full">
                <p className="text-xs text-slate-500">
                  Already registered?{' '}
                  <Link href="/login" className="font-semibold text-[#073B78] hover:text-[#174F8A]">
                    Sign in here
                  </Link>
                </p>
              </div>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
