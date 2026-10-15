'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/ui/navbar';
import { createClient } from '@/lib/supabase/client';
import { getUserProfileAndPermissions } from '@/lib/permissions';

export default function ApplicantLayout({ children }) {
  const router = useRouter();
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    async function loadUser() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.push('/login');
          return;
        }

        const profile = await getUserProfileAndPermissions(supabase, user.id);
        setUserProfile(profile || { id: user.id, email: user.email, role: 'Admission Applicant' });
      } catch (err) {
        console.error('Error loading applicant session:', err);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, [router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3F5F8] flex items-center justify-center text-xs text-[#073B78]">
        Loading session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F5F8] flex flex-col">
      <Navbar userProfile={userProfile} onSignOut={handleSignOut} />
      {userProfile?.isStaff && (
        <div className="bg-[#073B78] text-white text-xs py-2 px-4 text-center flex items-center justify-center space-x-2">
          <span>You are logged in with staff privileges ({userProfile.role}).</span>
          <a
            href="/staff"
            className="underline font-semibold hover:text-[#DCE7F3] ml-1 inline-flex items-center"
          >
            Open Staff Portal &rarr;
          </a>
        </div>
      )}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
    </div>
  );
}
