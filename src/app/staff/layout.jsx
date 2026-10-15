'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Navbar } from '@/components/ui/navbar';
import { createClient } from '@/lib/supabase/client';
import { getUserProfileAndPermissions } from '@/lib/permissions';
import { ListFilter, History, Users, ShieldAlert } from 'lucide-react';

export default function StaffLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    async function loadStaffProfile() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.push('/login');
          return;
        }

        const profile = await getUserProfileAndPermissions(supabase, user.id);

        if (!profile || !profile.isStaff) {
          // Non-staff attempted access, route to applicant dashboard
          router.push('/applicant');
          return;
        }

        setUserProfile(profile);
      } catch (err) {
        console.error('Error loading staff session:', err);
      } finally {
        setLoading(false);
      }
    }

    loadStaffProfile();
  }, [router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3F5F8] flex items-center justify-center text-xs text-[#073B78]">
        Verifying staff authorization...
      </div>
    );
  }

  const canManageStaff =
    userProfile?.permissions?.includes('staff:manage') || userProfile?.role === 'Admin Office';
  const canViewAuditLogs =
    userProfile?.permissions?.includes('grievances:view_audit_logs') || userProfile?.role === 'Admin Office';

  return (
    <div className="min-h-screen bg-[#F3F5F8] flex flex-col">
      <Navbar userProfile={userProfile} onSignOut={handleSignOut} />

      {/* Staff Secondary Nav */}
      <div className="bg-white border-b border-[#DCE7F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-6 text-xs font-semibold overflow-x-auto">
            <Link
              href="/staff"
              className={`py-3.5 inline-flex items-center border-b-2 transition-colors whitespace-nowrap ${
                pathname === '/staff'
                  ? 'border-[#073B78] text-[#073B78]'
                  : 'border-transparent text-slate-500 hover:text-[#073B78]'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5 mr-1.5" /> Grievance Queue
            </Link>

            {canViewAuditLogs && (
              <Link
                href="/staff/audit-logs"
                className={`py-3.5 inline-flex items-center border-b-2 transition-colors whitespace-nowrap ${
                  pathname === '/staff/audit-logs'
                    ? 'border-[#073B78] text-[#073B78]'
                    : 'border-transparent text-slate-500 hover:text-[#073B78]'
                }`}
              >
                <History className="w-3.5 h-3.5 mr-1.5" /> Institutional Audit Trail
              </Link>
            )}

            {canManageStaff && (
              <Link
                href="/staff/team"
                className={`py-3.5 inline-flex items-center border-b-2 transition-colors whitespace-nowrap ${
                  pathname === '/staff/team'
                    ? 'border-[#073B78] text-[#073B78]'
                    : 'border-transparent text-slate-500 hover:text-[#073B78]'
                }`}
              >
                <Users className="w-3.5 h-3.5 mr-1.5" /> Staff Accounts (4 Quota)
              </Link>
            )}
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
    </div>
  );
}
