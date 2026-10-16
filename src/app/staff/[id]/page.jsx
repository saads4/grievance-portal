'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea, Select } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { STATUS_LABELS, PRIORITY_LABELS, CORRECTION_FIELDS, sortStatusHistory } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';
import { getUserProfileAndPermissions } from '@/lib/permissions';
import {
  ArrowLeft,
  FileText,
  Clock,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ExternalLink,
  MessageSquare,
  AlertCircle,
  Send,
  UserCheck,
  Building,
  Lock,
  Layers,
} from 'lucide-react';

export default function StaffGrievanceDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [userProfile, setUserProfile] = useState(null);
  const [grievance, setGrievance] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [departments, setDepartments] = useState([]);

  // Modals & Action States
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedAssigneeId, setSelectedAssigneeId] = useState('');
  const [assignmentRemarks, setAssignmentRemarks] = useState('');

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [statusRemarks, setStatusRemarks] = useState('');

  // Comment Tab & State
  const [commentTab, setCommentTab] = useState('internal'); // 'internal' | 'public'
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Document Verification State
  const [verifyingDocId, setVerifyingDocId] = useState(null);
  const [verificationDecision, setVerificationDecision] = useState('verified');
  const [verificationNotes, setVerificationNotes] = useState('');
  const [docModalOpen, setDocModalOpen] = useState(false);

  // Correction Approval State
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [targetCorrectionId, setTargetCorrectionId] = useState(null);
  const [approvedValueInput, setApprovedValueInput] = useState('');
  const [correctionDecision, setCorrectionDecision] = useState('approved');
  const [correctionRemarks, setCorrectionRemarks] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const supabase = createClient();

  const loadCaseData = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      const profile = await getUserProfileAndPermissions(supabase, user.id);
      setUserProfile(profile);

      // 1. Fetch Grievance
      const { data: grv, error: grvError } = await supabase
        .from('grievances')
        .select(`
          id,
          reference_number,
          subject,
          description,
          status,
          priority,
          submitted_at,
          resolved_at,
          current_department_id,
          current_assignee_id,
          users:raised_by (id, name, email, phone),
          grievance_types:type_id (id, name, description),
          departments:current_department_id (id, name),
          assignee:current_assignee_id (id, name, email)
        `)
        .eq('id', id)
        .single();

      if (grvError || !grv) {
        setErrorMsg('Grievance record not accessible.');
        setLoading(false);
        return;
      }

      setGrievance(grv);
      setSelectedDeptId(grv.current_department_id || '');
      setSelectedAssigneeId(grv.current_assignee_id || '');
      setNewStatus(grv.status);

      // 2. Fetch Documents
      const { data: docs } = await supabase
        .from('grievance_documents')
        .select(`
          *,
          verifier:verified_by (name)
        `)
        .eq('grievance_id', id)
        .order('created_at', { ascending: true });
      setDocuments(docs || []);

      // 3. Fetch Corrections
      const { data: corrs } = await supabase
        .from('grievance_corrections')
        .select(`
          *,
          approver:approved_by (name),
          implementer:implemented_by (name)
        `)
        .eq('grievance_id', id);
      setCorrections(corrs || []);

      // 4. Fetch Comments (Staff can read both internal and public)
      const { data: cmts } = await supabase
        .from('grievance_comments')
        .select(`
          id,
          comment,
          is_internal,
          created_at,
          users:user_id (name, roles:role_id (name))
        `)
        .eq('grievance_id', id)
        .order('created_at', { ascending: true });
      setComments(cmts || []);

      // 5. Fetch Status History
      const { data: hist } = await supabase
        .from('grievance_status_history')
        .select(`
          id,
          old_status,
          new_status,
          remarks,
          created_at,
          users:changed_by (name, roles:role_id (name))
        `)
        .eq('grievance_id', id)
        .order('created_at', { ascending: true });
      setHistory(sortStatusHistory(hist || []));

      // 6. Fetch Departments & Staff for assignment
      const { data: deptList } = await supabase.from('departments').select('id, name');
      setDepartments(deptList || []);

      const { data: staffList } = await supabase
        .from('users')
        .select('id, name, email, department_id, roles:role_id (name)')
        .neq('roles.name', 'Admission Applicant');
      setStaffMembers(staffList || []);
    } catch (err) {
      console.error('Error loading case detail:', err);
      setErrorMsg('Failed to load case data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      loadCaseData();
    }
  }, [id]);

  // Secure document viewing via signed URL API
  const handleViewDocument = async (docId) => {
    try {
      const res = await fetch(`/api/documents/signed-url?docId=${docId}`);
      const data = await res.json();
      if (data.signedUrl) {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
      } else {
        alert(data.error || 'Failed to retrieve signed URL');
      }
    } catch (err) {
      alert('Error fetching secure URL');
    }
  };

  // Perform Document Verification
  const handleSaveDocVerification = async () => {
    if (!verifyingDocId || !canVerify) return;

    try {
      const { error } = await supabase
        .from('grievance_documents')
        .update({
          verification_status: verificationDecision,
          verified_by: userProfile.id,
          verified_at: new Date().toISOString(),
          verification_notes: verificationNotes.trim() || null,
        })
        .eq('id', verifyingDocId);

      if (error) {
        alert('Verification update failed: ' + error.message);
      } else {
        setDocModalOpen(false);
        setVerifyingDocId(null);
        setVerificationNotes('');
        await loadCaseData();
      }
    } catch (err) {
      alert('Error recording verification');
    }
  };

  // Save Correction Approval
  const handleSaveCorrectionApproval = async () => {
    if (!targetCorrectionId) return;

    try {
      const { error } = await supabase
        .from('grievance_corrections')
        .update({
          status: correctionDecision,
          approved_value: correctionDecision === 'approved' ? approvedValueInput.trim() : null,
          approved_by: userProfile.id,
          approved_at: new Date().toISOString(),
          remarks: correctionRemarks.trim() || null,
        })
        .eq('id', targetCorrectionId);

      if (error) {
        alert('Failed to update approval: ' + error.message);
      } else {
        setCorrectionModalOpen(false);
        setTargetCorrectionId(null);
        await loadCaseData();
      }
    } catch (err) {
      alert('Error recording decision');
    }
  };

  // Mark Correction as Implemented in College Admission Database
  const handleImplementCorrection = async (corrId) => {
    if (!confirm('Confirm: You have applied this approved value in the admission database?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('grievance_corrections')
        .update({
          status: 'implemented',
          implemented_by: userProfile.id,
          implemented_at: new Date().toISOString(),
        })
        .eq('id', corrId);

      if (error) {
        alert('Failed to mark implemented: ' + error.message);
      } else {
        await loadCaseData();
      }
    } catch (err) {
      alert('Error implementing correction');
    }
  };

  // Save Assignment / Department Route
  const handleSaveAssignment = async () => {
    try {
      // 1. Update Grievance current department and assignee
      const { error: grvError } = await supabase
        .from('grievances')
        .update({
          current_department_id: selectedDeptId || null,
          current_assignee_id: selectedAssigneeId || null,
          status: grievance.status === 'submitted' ? 'under_review' : grievance.status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (grvError) throw grvError;

      // 2. Insert into grievance_assignments history if assigned to someone
      if (selectedAssigneeId) {
        await supabase.from('grievance_assignments').insert({
          grievance_id: id,
          assigned_to: selectedAssigneeId,
          assigned_by: userProfile.id,
          remarks: assignmentRemarks.trim() || 'Assigned via staff portal',
        });
      }

      // 3. Record status transition if changed from submitted -> under_review
      if (grievance.status === 'submitted') {
        const triageRemarks = assignmentRemarks.trim() || 'Triage completed; routed to department';
        await supabase.from('grievance_status_history').insert({
          grievance_id: id,
          old_status: 'submitted',
          new_status: 'under_review',
          changed_by: userProfile.id,
          remarks: triageRemarks,
        });

        // Trigger Phase 2 status update email notification to applicant (non-blocking)
        try {
          fetch('/api/notifications/status-change', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              grievanceId: id,
              oldStatus: 'submitted',
              newStatus: 'under_review',
              remarks: triageRemarks,
            }),
          }).catch((notifyErr) => {
            console.warn('[Notifications] Non-blocking status notification failed:', notifyErr);
          });
        } catch (notifyErr) {
          console.warn('[Notifications] Exception initiating status notification:', notifyErr);
        }
      }

      setAssignModalOpen(false);
      setAssignmentRemarks('');
      await loadCaseData();
    } catch (err) {
      alert('Error updating assignment: ' + err.message);
    }
  };

  // Save Status Transition
  const handleSaveStatusChange = async () => {
    if (newStatus === grievance.status) {
      setStatusModalOpen(false);
      return;
    }

    try {
      const isResolved = newStatus === 'resolved';
      const appliedRemarks = statusRemarks.trim() || `Status updated to ${newStatus}`;

      const { error } = await supabase
        .from('grievances')
        .update({
          status: newStatus,
          resolved_at: isResolved ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;

      // Record in status history
      await supabase.from('grievance_status_history').insert({
        grievance_id: id,
        old_status: grievance.status,
        new_status: newStatus,
        changed_by: userProfile.id,
        remarks: appliedRemarks,
      });

      // Trigger Phase 2 status update email notification to applicant (non-blocking)
      try {
        fetch('/api/notifications/status-change', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            grievanceId: id,
            oldStatus: grievance.status,
            newStatus: newStatus,
            remarks: appliedRemarks,
          }),
        }).catch((notifyErr) => {
          console.warn('[Notifications] Non-blocking status notification failed:', notifyErr);
        });
      } catch (notifyErr) {
        console.warn('[Notifications] Exception initiating status notification:', notifyErr);
      }

      setStatusModalOpen(false);
      setStatusRemarks('');
      await loadCaseData();
    } catch (err) {
      alert('Error updating status: ' + err.message);
    }
  };

  // Post Comment (Internal vs Public)
  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setSubmittingComment(true);
    try {
      const isInternal = commentTab === 'internal';

      const { error } = await supabase.from('grievance_comments').insert({
        grievance_id: id,
        user_id: userProfile.id,
        comment: commentText.trim(),
        is_internal: isInternal,
      });

      if (error) {
        alert('Failed to post note: ' + error.message);
      } else {
        setCommentText('');
        await loadCaseData();
      }
    } catch (err) {
      alert('Error adding comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-slate-500">Loading case file...</div>;
  }

  if (errorMsg || !grievance) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs inline-flex items-center">
          <AlertCircle className="w-4 h-4 mr-2" />
          {errorMsg || 'Case not accessible.'}
        </div>
        <div>
          <Link href="/staff">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Return to Queue
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const statusMeta = STATUS_LABELS[grievance.status] || {
    label: grievance.status,
    color: 'bg-slate-100 text-slate-700',
  };

  const priorityMeta = PRIORITY_LABELS[grievance.priority] || {
    label: grievance.priority,
    color: 'bg-slate-50 text-slate-600',
  };

  const isAdmin = userProfile?.role === 'Admin Office' || userProfile?.role?.toLowerCase().includes('admin');
  const canAssign = userProfile?.permissions?.includes('grievances:assign') || isAdmin;
  const canVerify = !isAdmin && (userProfile?.permissions?.includes('grievances:verify_docs') || userProfile?.role === 'Software Team' || userProfile?.role === 'Accountant');
  const canApprove = userProfile?.permissions?.includes('grievances:approve_correction') || userProfile?.role === 'Software Team';
  const canImplement = userProfile?.permissions?.includes('grievances:implement_correction') || userProfile?.role === 'Software Team';
  const canReviewPayment = userProfile?.permissions?.includes('grievances:review_payment') || userProfile?.role === 'Accountant';
  const canChangeStatus = userProfile?.permissions?.includes('grievances:change_status');

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Breadcrumb & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Link
          href="/staff"
          className="inline-flex items-center text-xs font-medium text-slate-500 hover:text-[#343A40] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Grievance Queue
        </Link>

        {/* Workflow Action Buttons */}
        <div className="flex items-center space-x-2">
          {canAssign && (
            <Button variant="secondary" size="sm" onClick={() => setAssignModalOpen(true)}>
              <Building className="w-3.5 h-3.5 mr-1.5" /> Route / Assign
            </Button>
          )}

          {canChangeStatus && (
            <Button variant="primary" size="sm" onClick={() => setStatusModalOpen(true)}>
              <Layers className="w-3.5 h-3.5 mr-1.5" /> Update Status
            </Button>
          )}
        </div>
      </div>

      {/* Case Header Card */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <span className="font-mono text-base font-bold text-[#343A40] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  {grievance.reference_number}
                </span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${statusMeta.color}`}>
                  {statusMeta.label}
                </span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${priorityMeta.color}`}>
                  {priorityMeta.label} Priority
                </span>
                <Badge variant="purple">{grievance.grievance_types?.name}</Badge>
              </div>
              <h1 className="text-lg font-bold text-[#343A40] mt-2">{grievance.subject}</h1>
            </div>

            {/* Case Routing Meta */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <span className="block text-[10px] uppercase font-semibold text-slate-400">Department</span>
                <span className="font-semibold text-[#343A40]">
                  {grievance.departments?.name || 'Unassigned Dept'}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase font-semibold text-slate-400">Current Assignee</span>
                <span className="font-semibold text-[#343A40]">
                  {grievance.assignee?.name || 'Unassigned Staff'}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase font-semibold text-slate-400">Applicant</span>
                <span className="font-semibold text-[#343A40]">{grievance.users?.name}</span>
                <span className="block text-[11px] text-slate-400">{grievance.users?.email}</span>
              </div>
            </div>
          </div>

          {/* Grievance Description Body */}
          <div>
            <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Case Description & Stated Issue
            </h3>
            <div className="p-4 rounded-md bg-slate-50 border border-slate-200 text-xs text-[#343A40] whitespace-pre-wrap leading-relaxed font-mono">
              {grievance.description}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Software Team Workstation: Personal Detail Corrections Panel */}
      {corrections.length > 0 && (
        <Card className="border-blue-200">
          <CardHeader className="bg-[#DCE7F3]/50 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm text-blue-950 flex items-center">
                <FileText className="w-4 h-4 mr-2 text-[#073B78]" />
                Personal Detail Correction Processing
              </CardTitle>
              <p className="text-xs text-[#073B78] mt-0.5">
                Backend / Software Team: verify proof, approve valid correction, then mark as implemented in the admission database.
              </p>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider">
                    <th className="py-2.5 px-4">Field</th>
                    <th className="py-2.5 px-4">Current Value</th>
                    <th className="py-2.5 px-4">Requested Value</th>
                    <th className="py-2.5 px-4">Decision Status</th>
                    <th className="py-2.5 px-4">Approved Value</th>
                    <th className="py-2.5 px-4">Implementation</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[#343A40]">
                  {corrections.map((c) => {
                    const fieldLabel =
                      CORRECTION_FIELDS.find((f) => f.id === c.field_name)?.label ||
                      c.field_name;

                    return (
                      <tr key={c.id}>
                        <td className="py-3 px-4 font-bold text-[#343A40]">{fieldLabel}</td>
                        <td className="py-3 px-4 text-slate-600">{c.old_value || '—'}</td>
                        <td className="py-3 px-4 font-semibold text-[#073B78]">{c.requested_value}</td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              c.status === 'approved' || c.status === 'implemented'
                                ? 'success'
                                : c.status === 'rejected'
                                ? 'danger'
                                : 'default'
                            }
                          >
                            {c.status}
                          </Badge>
                          {c.approver && (
                            <span className="block text-[10px] text-slate-400">
                              by {c.approver.name}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#343A40]">
                          {c.approved_value || '—'}
                        </td>
                        <td className="py-3 px-4">
                          {c.implemented_at ? (
                            <span className="text-emerald-700 font-semibold inline-flex items-center">
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Implemented
                              <span className="text-[10px] font-normal text-slate-400 block ml-1">
                                ({new Date(c.implemented_at).toLocaleDateString()})
                              </span>
                            </span>
                          ) : (
                            <span className="text-amber-600 font-medium">Pending Update</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          {canApprove && c.status === 'pending' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setTargetCorrectionId(c.id);
                                setApprovedValueInput(c.requested_value);
                                setCorrectionDecision('approved');
                                setCorrectionModalOpen(true);
                              }}
                            >
                              Review & Decide
                            </Button>
                          )}

                          {canImplement && c.status === 'approved' && !c.implemented_at && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleImplementCorrection(c.id)}
                            >
                              Mark Implemented
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Document Verification Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm flex items-center">
            <ShieldCheck className="w-4 h-4 mr-2 text-slate-700" />
            Attached Official Proofs & Evidence Verification
          </CardTitle>
          <span className="text-xs text-slate-500">{documents.length} document(s)</span>
        </CardHeader>
        <CardContent className="p-0">
          {documents.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">No documents attached to this case.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider">
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Filename</th>
                    <th className="py-2.5 px-4">Verification Status</th>
                    <th className="py-2.5 px-4">Verifier & Notes</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[#343A40]">
                  {documents.map((doc) => (
                    <tr key={doc.id}>
                      <td className="py-3 px-4 font-semibold text-[#343A40]">{doc.document_type}</td>
                      <td className="py-3 px-4 text-slate-600 truncate max-w-xs">{doc.file_name}</td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            doc.verification_status === 'verified'
                              ? 'success'
                              : doc.verification_status === 'rejected'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {doc.verification_status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {doc.verification_notes ? (
                          <span>
                            {doc.verification_notes}
                            {doc.verifier && (
                              <span className="block text-[10px] text-slate-400">
                                by {doc.verifier.name}
                              </span>
                            )}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewDocument(doc.id)}
                          className="inline-flex items-center"
                        >
                          <ExternalLink className="w-3 h-3 mr-1" /> View Securely
                        </Button>

                        {canVerify && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setVerifyingDocId(doc.id);
                              setVerificationDecision(doc.verification_status || 'verified');
                              setVerificationNotes(doc.verification_notes || '');
                              setDocModalOpen(true);
                            }}
                          >
                            Verify Document
                          </Button>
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

      {/* Split Section: Communication Threads & Status History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Comments & Communication */}
        <Card>
          <CardHeader className="p-4 pb-2 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs uppercase tracking-wider text-slate-700">
                Grievance Notes & Communication
              </CardTitle>
              {/* Tab Selector: Internal vs Public */}
              <div className="inline-flex rounded-md p-0.5 bg-slate-100 border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setCommentTab('internal')}
                  className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                    commentTab === 'internal'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#343A40]'
                  }`}
                >
                  <Lock className="w-3 h-3 inline mr-1" />
                  Staff Internal ({comments.filter((c) => c.is_internal).length})
                </button>
                <button
                  type="button"
                  onClick={() => setCommentTab('public')}
                  className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                    commentTab === 'public'
                      ? 'bg-[#073B78] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#343A40]'
                  }`}
                >
                  Applicant Visible ({comments.filter((c) => !c.is_internal).length})
                </button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-4 space-y-4">
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {comments.filter((c) => (commentTab === 'internal' ? c.is_internal : !c.is_internal))
                .length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  {commentTab === 'internal'
                    ? 'No internal staff notes yet. Staff can record internal audit findings here.'
                    : 'No applicant-visible messages yet. Use this channel to request clarifications.'}
                </p>
              ) : (
                comments
                  .filter((c) => (commentTab === 'internal' ? c.is_internal : !c.is_internal))
                  .map((c) => (
                    <div
                      key={c.id}
                      className={`p-3 rounded-md border text-xs space-y-1 ${
                        c.is_internal
                          ? 'bg-amber-50/50 border-amber-200 text-amber-950'
                          : 'bg-slate-50 border-slate-200 text-[#343A40]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#343A40]">
                          {c.users?.name || 'Staff Member'}
                          {c.users?.roles?.name && (
                            <span className="ml-1 text-[10px] text-slate-500">
                              ({c.users.roles.name})
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(c.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{c.comment}</p>
                    </div>
                  ))
              )}
            </div>

            <form onSubmit={handlePostComment} className="pt-2 border-t border-slate-200 space-y-2">
              <Textarea
                id="commentText"
                rows={2}
                placeholder={
                  commentTab === 'internal'
                    ? 'Write confidential staff findings, verification notes, or audit remarks...'
                    : 'Write a message or request for evidence to the applicant...'
                }
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  {commentTab === 'internal' ? (
                    <span className="text-amber-700 font-medium">
                      <Lock className="w-3 h-3 inline mr-1" />
                      Hidden from applicant
                    </span>
                  ) : (
                    <span className="text-[#073B78] font-medium">Applicant will see this message</span>
                  )}
                </span>
                <Button type="submit" variant="primary" size="sm" disabled={submittingComment}>
                  <Send className="w-3.5 h-3.5 mr-1" /> Post Note
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Status Transition History (PRD Audit Requirement) */}
        <Card>
          <CardHeader className="p-4 border-b border-slate-200">
            <CardTitle className="text-xs uppercase tracking-wider text-slate-700 flex items-center">
              <Clock className="w-3.5 h-3.5 mr-1.5" />
              Status Transitions & Audited Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3 max-h-96 overflow-y-auto">
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">No transitions recorded.</p>
            ) : (
              <div className="space-y-3 relative before:absolute before:inset-0 before:left-2.5 before:w-0.5 before:bg-slate-200">
                {history.map((h) => (
                  <div key={h.id} className="relative flex items-start space-x-3 pl-6 text-xs">
                    <div className="absolute left-1.5 top-1.5 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-slate-900 ring-4 ring-white" />
                    <div className="flex-1 bg-slate-50 p-2.5 rounded border border-slate-200">
                      <div className="flex items-center justify-between font-medium">
                        <span className="text-[#343A40]">
                          {h.new_status}
                          {h.old_status && <span className="text-slate-400"> &larr; {h.old_status}</span>}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(h.created_at).toLocaleString()}
                        </span>
                      </div>
                      {h.users && (
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Actor: <strong>{h.users.name}</strong> ({h.users.roles?.name})
                        </p>
                      )}
                      {h.remarks && <p className="text-slate-600 mt-1">{h.remarks}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Assignment Modal */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Route Grievance & Assign Responsible Staff"
      >
        <div className="space-y-4 text-xs">
          <Select
            label="Department"
            id="deptSelect"
            value={selectedDeptId}
            onChange={(e) => setSelectedDeptId(e.target.value)}
          >
            <option value="">-- Select Department --</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>

          <Select
            label="Assign Responsible Staff Member"
            id="assigneeSelect"
            value={selectedAssigneeId}
            onChange={(e) => setSelectedAssigneeId(e.target.value)}
          >
            <option value="">-- Unassigned Staff --</option>
            {staffMembers
              .filter((s) => !selectedDeptId || s.department_id === selectedDeptId || !s.department_id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.roles?.name})
                </option>
              ))}
          </Select>

          <Textarea
            label="Assignment Remarks / Routing Notes"
            id="assignRemarks"
            rows={3}
            placeholder="Reason for routing or special instructions for the assigned reviewer..."
            value={assignmentRemarks}
            onChange={(e) => setAssignmentRemarks(e.target.value)}
          />

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={() => setAssignModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveAssignment}>
              Confirm Routing & Assignment
            </Button>
          </div>
        </div>
      </Modal>

      {/* Status Transition Modal */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title="Update Case Lifecycle Status"
      >
        <div className="space-y-4 text-xs">
          <Select
            label="New Lifecycle Status"
            id="newStatusSelect"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
          >
            <option value="submitted">Submitted (Under Triage)</option>
            <option value="under_review">Under Review</option>
            <option value="resolved">Resolved (Work Complete)</option>
            <option value="rejected">Rejected (With Stated Reason)</option>
            <option value="closed">Closed (Administratively Archived)</option>
          </Select>

          <Textarea
            label="Transition Remarks / Audit Reason"
            id="statusRemarksInput"
            rows={3}
            required
            placeholder="Explain why the status is changing (mandatory for institutional audit)..."
            value={statusRemarks}
            onChange={(e) => setStatusRemarks(e.target.value)}
          />

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={() => setStatusModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveStatusChange}>
              Apply Status Update
            </Button>
          </div>
        </div>
      </Modal>

      {/* Document Verification Modal */}
      <Modal
        isOpen={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        title="Verify Supporting Document Evidence"
      >
        <div className="space-y-4 text-xs">
          <Select
            label="Verification Outcome"
            id="docDecision"
            value={verificationDecision}
            onChange={(e) => setVerificationDecision(e.target.value)}
          >
            <option value="verified">Verified (Official & Legitimate Proof)</option>
            <option value="rejected">Rejected (Forged, Illegible, or Incomplete)</option>
            <option value="pending">Pending Further Inquiry</option>
          </Select>

          <Textarea
            label="Verification Notes & Verifier Remarks"
            id="verificationNotes"
            rows={3}
            placeholder="Note findings (e.g., Marksheet verified against official HSC/SSC database, seal intact)..."
            value={verificationNotes}
            onChange={(e) => setVerificationNotes(e.target.value)}
          />

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={() => setDocModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveDocVerification}>
              Record Document Result
            </Button>
          </div>
        </div>
      </Modal>

      {/* Correction Approval Modal */}
      <Modal
        isOpen={correctionModalOpen}
        onClose={() => setCorrectionModalOpen(false)}
        title="Approve / Reject Personal Detail Correction"
      >
        <div className="space-y-4 text-xs">
          <Select
            label="Approval Decision"
            id="corrDecision"
            value={correctionDecision}
            onChange={(e) => setCorrectionDecision(e.target.value)}
          >
            <option value="approved">Approved (Authorizes Database Update)</option>
            <option value="rejected">Rejected</option>
          </Select>

          {correctionDecision === 'approved' && (
            <Input
              label="Authoritative Approved Value"
              id="approvedVal"
              required
              value={approvedValueInput}
              onChange={(e) => setApprovedValueInput(e.target.value)}
              helperText="The exact approved value to be entered into the college admission database."
            />
          )}

          <Textarea
            label="Approver Remarks"
            id="corrRemarks"
            rows={3}
            placeholder="Record justification and verification references..."
            value={correctionRemarks}
            onChange={(e) => setCorrectionRemarks(e.target.value)}
          />

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={() => setCorrectionModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveCorrectionApproval}>
              Save Decision
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
