'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/input';
import { STATUS_LABELS, PRIORITY_LABELS } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';
import { getUserProfileAndPermissions } from '@/lib/permissions';
import {
  Search,
  Filter,
  ArrowRight,
  Inbox,
  AlertCircle,
  Clock,
  CheckCircle2,
  FileSpreadsheet,
} from 'lucide-react';

export default function StaffQueuePage() {
  const [grievances, setGrievances] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [types, setTypes] = useState([]);
  const [userProfile, setUserProfile] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const supabase = createClient();

  useEffect(() => {
    async function loadInitialData() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          const profile = await getUserProfileAndPermissions(supabase, user.id);
          setUserProfile(profile);

          // Default filters according to staff role
          if (profile?.role === 'Software Team') {
            setTypeFilter('Personal Detail Correction');
          } else if (profile?.role === 'Accountant') {
            setTypeFilter('Payment-Related Issue');
          }
        }

        // Fetch departments and types
        const { data: deptData } = await supabase.from('departments').select('id, name');
        setDepartments(deptData || []);

        const { data: typeData } = await supabase.from('grievance_types').select('id, name');
        setTypes(typeData || []);
      } catch (err) {
        console.error('Error initializing queue:', err);
      }
    }

    loadInitialData();
  }, []);

  useEffect(() => {
    async function fetchQueue() {
      setLoading(true);
      setErrorMsg('');

      try {
        let query = supabase
          .from('grievances')
          .select(`
            id,
            reference_number,
            subject,
            status,
            priority,
            submitted_at,
            resolved_at,
            current_department_id,
            current_assignee_id,
            users:raised_by (name, email),
            grievance_types:type_id (name),
            departments:current_department_id (name),
            assignee:current_assignee_id (name)
          `)
          .order('submitted_at', { ascending: false });

        if (statusFilter !== 'all') {
          query = query.eq('status', statusFilter);
        }

        if (deptFilter !== 'all') {
          query = query.eq('current_department_id', deptFilter);
        }

        if (typeFilter !== 'all') {
          // Find type ID by name
          const matchedType = types.find((t) => t.name === typeFilter);
          if (matchedType) {
            query = query.eq('type_id', matchedType.id);
          }
        }

        if (priorityFilter !== 'all') {
          query = query.eq('priority', priorityFilter);
        }

        if (assigneeFilter === 'me' && userProfile?.id) {
          query = query.eq('current_assignee_id', userProfile.id);
        } else if (assigneeFilter === 'unassigned') {
          query = query.is('current_assignee_id', null);
        }

        const { data, error } = await query;

        if (error) {
          setErrorMsg(error.message);
        } else {
          let filtered = data || [];
          if (searchQuery.trim()) {
            const q = searchQuery.trim().toLowerCase();
            filtered = filtered.filter(
              (item) =>
                item.reference_number?.toLowerCase().includes(q) ||
                item.subject?.toLowerCase().includes(q) ||
                item.users?.name?.toLowerCase().includes(q) ||
                item.users?.email?.toLowerCase().includes(q)
            );
          }
          setGrievances(filtered);
        }
      } catch (err) {
        setErrorMsg('Failed to load grievance queue.');
      } finally {
        setLoading(false);
      }
    }

    fetchQueue();
  }, [statusFilter, deptFilter, typeFilter, priorityFilter, assigneeFilter, searchQuery, types, userProfile]);

  // Metric counts
  const totalInQueue = grievances.length;
  const pendingTriage = grievances.filter((g) => g.status === 'submitted').length;
  const inProgressCount = grievances.filter((g) => ['under_review', 'in_progress'].includes(g.status)).length;
  const resolvedCount = grievances.filter((g) => g.status === 'resolved').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#343A40] tracking-tight">
            Staff Grievance Queue
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational triage, verification, and resolution queue across admission departments
          </p>
        </div>

        {userProfile && (
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-500">Logged in as:</span>
            <span className="font-semibold text-[#343A40]">{userProfile.name}</span>
            <Badge variant="primary">{userProfile.role}</Badge>
          </div>
        )}
      </div>

      {/* Workload Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Matching Queue
              </p>
              <p className="text-2xl font-bold text-[#343A40] mt-0.5">{totalInQueue}</p>
            </div>
            <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-600">
              <Inbox className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Pending Triage
              </p>
              <p className="text-2xl font-bold text-[#073B78] mt-0.5">{pendingTriage}</p>
            </div>
            <div className="w-8 h-8 rounded bg-[#DCE7F3] flex items-center justify-center text-[#073B78]">
              <Clock className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Active Processing
              </p>
              <p className="text-2xl font-bold text-amber-600 mt-0.5">{inProgressCount}</p>
            </div>
            <div className="w-8 h-8 rounded bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Resolved
              </p>
              <p className="text-2xl font-bold text-emerald-600 mt-0.5">{resolvedCount}</p>
            </div>
            <div className="w-8 h-8 rounded bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
            {/* Search */}
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Search Case / Applicant
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Reference No, Subject, or Name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-md border border-[#b8cfea] text-xs text-[#343A40] placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <Select
                label="Status"
                id="statusFilter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="submitted">Submitted (Needs Triage)</option>
                <option value="under_review">Under Review</option>
                <option value="in_progress">In Progress</option>
                <option value="awaiting_information">Awaiting Information</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
                <option value="closed">Closed</option>
              </Select>
            </div>

            {/* Type Filter */}
            <div>
              <Select
                label="Grievance Category"
                id="typeFilter"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Categories</option>
                <option value="Personal Detail Correction">Personal Detail Correction</option>
                <option value="Payment-Related Issue">Payment-Related Issue</option>
              </Select>
            </div>

            {/* Priority Filter */}
            <div>
              <Select
                label="Priority"
                id="priorityFilter"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </div>

            {/* Assignee Filter */}
            <div>
              <Select
                label="Assignment"
                id="assigneeFilter"
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
              >
                <option value="all">All Assignments</option>
                <option value="me">Assigned to Me</option>
                <option value="unassigned">Unassigned</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Queue Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm">Assigned & Pending Grievances</CardTitle>
          <span className="text-xs text-slate-500">{grievances.length} cases found</span>
        </CardHeader>

        <CardContent className="p-0">
          {errorMsg && (
            <div className="p-4 text-xs text-rose-600 bg-rose-50 flex items-center">
              <AlertCircle className="w-4 h-4 mr-2" />
              {errorMsg}
            </div>
          )}

          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading cases...</div>
          ) : grievances.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500 space-y-2">
              <Inbox className="w-8 h-8 mx-auto text-slate-400" />
              <p className="font-semibold text-slate-700">No matching grievances found</p>
              <p>Adjust your filters or search term to see records.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F3F5F8] text-slate-600 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Reference No.</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Subject & Applicant</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Assignee</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[#343A40]">
                  {grievances.map((item) => {
                    const statusMeta = STATUS_LABELS[item.status] || {
                      label: item.status,
                      color: 'bg-slate-100 text-slate-700',
                    };
                    const priorityMeta = PRIORITY_LABELS[item.priority] || {
                      label: item.priority,
                      color: 'bg-[#F3F5F8] text-slate-600',
                    };

                    return (
                      <tr key={item.id} className="hover:bg-[#F3F5F8] transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#343A40]">
                          {item.reference_number}
                        </td>
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {item.grievance_types?.name}
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <p className="font-semibold text-[#343A40] truncate">{item.subject}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {item.users?.name} &bull; {item.users?.email}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {item.departments?.name || (
                            <span className="text-amber-600 italic">Unassigned Dept</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {item.assignee?.name ? (
                            <span className="inline-flex items-center space-x-1.5">
                              <span className="font-medium text-[#343A40]">{item.assignee.name}</span>
                              {userProfile?.id && item.current_assignee_id === userProfile.id && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#DCE7F3] text-[#073B78]">
                                  You
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase border ${priorityMeta.color}`}
                          >
                            {priorityMeta.label}
                          </span>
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
                          <Link href={`/staff/${item.id}`}>
                            <Button variant="primary" size="sm">
                              Process <ArrowRight className="w-3 h-3 ml-1" />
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

