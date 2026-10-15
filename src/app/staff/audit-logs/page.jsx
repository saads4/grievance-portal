'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { createClient } from '@/lib/supabase/client';
import { Search, History, ArrowRight, Clock, ShieldCheck, Inbox } from 'lucide-react';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const supabase = createClient();

  useEffect(() => {
    async function fetchAuditTrail() {
      try {
        const { data, error } = await supabase
          .from('grievance_status_history')
          .select(`
            id,
            old_status,
            new_status,
            remarks,
            created_at,
            grievances:grievance_id (
              id,
              reference_number,
              subject
            ),
            users:changed_by (
              name,
              email,
              roles:role_id (name)
            )
          `)
          .order('created_at', { ascending: false })
          .limit(100);

        if (error) {
          setErrorMsg(error.message);
        } else {
          setLogs(data || []);
        }
      } catch (err) {
        setErrorMsg('Failed to load audit logs.');
      } finally {
        setLoading(false);
      }
    }

    fetchAuditTrail();
  }, []);

  const filteredLogs = logs.filter((log) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      log.grievances?.reference_number?.toLowerCase().includes(q) ||
      log.grievances?.subject?.toLowerCase().includes(q) ||
      log.users?.name?.toLowerCase().includes(q) ||
      log.new_status?.toLowerCase().includes(q) ||
      log.remarks?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#343A40] tracking-tight flex items-center">
            <History className="w-5 h-5 mr-2 text-[#343A40]" />
            Institutional Grievance Audit Trail
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Admin Office audit log: chronological transitions, verifications, and status changes across all cases
          </p>
        </div>

        {/* Search */}
        <div className="w-full sm:w-72">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search reference, actor, or remarks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-md border border-[#b8cfea] text-xs text-[#343A40] placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm">Audit Activity Stream</CardTitle>
          <span className="text-xs text-slate-500">{filteredLogs.length} audit entry/entries</span>
        </CardHeader>
        <CardContent className="p-0">
          {errorMsg && (
            <div className="p-4 text-xs text-rose-600 bg-rose-50">{errorMsg}</div>
          )}

          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading audit history...</div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500 space-y-2">
              <Inbox className="w-8 h-8 mx-auto text-slate-400" />
              <p className="font-semibold text-slate-700">No audit records found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F3F5F8] text-slate-600 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Reference No.</th>
                    <th className="py-3 px-4">Transition</th>
                    <th className="py-3 px-4">Responsible Actor</th>
                    <th className="py-3 px-4">Recorded Remarks / Justification</th>
                    <th className="py-3 px-4 text-right">Case Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[#343A40]">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F3F5F8] transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap text-slate-500 font-mono">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-[#343A40]">
                        {log.grievances?.reference_number || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-[#343A40]">{log.new_status}</span>
                        {log.old_status && (
                          <span className="text-slate-400 ml-1">(&larr; {log.old_status})</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#343A40]">{log.users?.name || 'System / Auto'}</p>
                        {log.users?.roles?.name && (
                          <p className="text-[10px] text-slate-500">{log.users.roles.name}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-sm text-slate-600">
                        {log.remarks || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {log.grievances?.id ? (
                          <Link href={`/staff/${log.grievances.id}`}>
                            <Button variant="outline" size="sm">
                              Inspect <ArrowRight className="w-3 h-3 ml-1" />
                            </Button>
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

