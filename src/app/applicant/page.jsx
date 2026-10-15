'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { STATUS_LABELS } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';
import {
  PlusCircle,
  FileText,
  Clock,
  ArrowRight,
  Inbox,
  AlertCircle,
} from 'lucide-react';

export default function ApplicantDashboard() {
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const supabase = createClient();

  useEffect(() => {
    async function fetchMyGrievances() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) return;

        // Background profile sync if user was created before SQL trigger
        fetch('/api/auth/sync-profile', { method: 'POST' }).catch(() => {});

        const { data, error } = await supabase
          .from('grievances')
          .select(`
            id,
            reference_number,
            subject,
            status,
            priority,
            submitted_at,
            resolved_at,
            updated_at,
            grievance_types:type_id (name),
            departments:current_department_id (name)
          `)
          .eq('raised_by', user.id)
          .order('submitted_at', { ascending: false });

        if (error) {
          setErrorMsg(error.message);
        } else {
          setGrievances(data || []);
        }
      } catch (err) {
        setErrorMsg('Failed to load grievances.');
      } finally {
        setLoading(false);
      }
    }

    fetchMyGrievances();
  }, []);

  const totalSubmitted = grievances.length;
  const activeCases = grievances.filter(
    (g) => !['resolved', 'rejected', 'closed'].includes(g.status)
  ).length;
  const resolvedCases = grievances.filter((g) => g.status === 'resolved').length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#343A40] tracking-tight">
            Applicant Grievance Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track and manage your admission-related grievances and document submissions
          </p>
        </div>

        <Link href="/applicant/new">
          <Button variant="primary" size="md">
            <PlusCircle className="w-4 h-4 mr-1.5" /> Submit New Grievance
          </Button>
        </Link>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Total Grievances
              </p>
              <p className="text-2xl font-bold text-[#343A40] mt-1">{totalSubmitted}</p>
            </div>
            <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-600">
              <FileText className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                In Progress / Review
              </p>
              <p className="text-2xl font-bold text-[#073B78] mt-1">{activeCases}</p>
            </div>
            <div className="w-8 h-8 rounded bg-[#DCE7F3] flex items-center justify-center text-[#073B78]">
              <Clock className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Resolved
              </p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{resolvedCases}</p>
            </div>
            <div className="w-8 h-8 rounded bg-emerald-50 flex items-center justify-center text-emerald-600">
              <FileText className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Grievance Table / List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>My Submitted Grievances</CardTitle>
          <span className="text-xs text-slate-500">{grievances.length} record(s)</span>
        </CardHeader>

        <CardContent className="p-0">
          {errorMsg && (
            <div className="p-4 text-xs text-rose-600 bg-rose-50 flex items-center">
              <AlertCircle className="w-4 h-4 mr-2" />
              {errorMsg}
            </div>
          )}

          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Loading grievances...
            </div>
          ) : grievances.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <Inbox className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-[#343A40]">No grievances submitted yet</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                If you have an issue with your admission marks, CET/JEE percentile, personal data, or payment fee, submit a formal grievance.
              </p>
              <Link href="/applicant/new">
                <Button variant="primary" size="sm" className="mt-2">
                  <PlusCircle className="w-4 h-4 mr-1.5" /> Submit First Grievance
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F3F5F8] text-slate-600 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Reference No.</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Current Department</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted Date</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[#343A40]">
                  {grievances.map((item) => {
                    const statusMeta = STATUS_LABELS[item.status] || {
                      label: item.status,
                      color: 'bg-slate-100 text-slate-700',
                    };

                    return (
                      <tr key={item.id} className="hover:bg-[#F3F5F8] transition-colors">
                        <td className="py-3 px-4 font-mono font-semibold text-[#343A40]">
                          {item.reference_number}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {item.grievance_types?.name}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#343A40] max-w-xs truncate">
                          {item.subject}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {item.departments?.name || 'Triage in Progress'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${statusMeta.color}`}
                          >
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {new Date(item.submitted_at).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link href={`/applicant/${item.id}`}>
                            <Button variant="outline" size="sm">
                              View Case <ArrowRight className="w-3 h-3 ml-1" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

