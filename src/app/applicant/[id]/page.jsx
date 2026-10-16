'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/input';
import { STATUS_LABELS, PRIORITY_LABELS, CORRECTION_FIELDS, sortStatusHistory } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';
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
} from 'lucide-react';

export default function ApplicantGrievanceDetailPage() {
  const { id } = useParams();
  const [grievance, setGrievance] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const supabase = createClient();

  const loadData = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      // 1. Fetch Grievance details (RLS ensures applicant can only see their own)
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
          updated_at,
          grievance_types:type_id (name, description),
          departments:current_department_id (name)
        `)
        .eq('id', id)
        .single();

      if (grvError || !grv) {
        setErrorMsg('Grievance not found or you do not have permission to view it.');
        setLoading(false);
        return;
      }

      setGrievance(grv);

      // 2. Fetch Documents
      const { data: docs } = await supabase
        .from('grievance_documents')
        .select('*')
        .eq('grievance_id', id)
        .order('created_at', { ascending: true });
      setDocuments(docs || []);

      // 3. Fetch Corrections if applicable
      const { data: corrs } = await supabase
        .from('grievance_corrections')
        .select('*')
        .eq('grievance_id', id);
      setCorrections(corrs || []);

      // 4. Fetch Public Comments (RLS policy ensures is_internal = FALSE)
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
        .eq('is_internal', false)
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
    } catch (err) {
      console.error('Error fetching detail:', err);
      setErrorMsg('Failed to load grievance details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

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
      alert('Network error requesting secure document access');
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmittingComment(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { error } = await supabase.from('grievance_comments').insert({
        grievance_id: id,
        user_id: user.id,
        comment: newComment.trim(),
        is_internal: false, // Applicants can only create public comments
      });

      if (error) {
        alert('Failed to send comment: ' + error.message);
      } else {
        setNewComment('');
        await loadData();
      }
    } catch (err) {
      alert('Error posting reply');
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-slate-500">Loading grievance case...</div>;
  }

  if (errorMsg || !grievance) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs inline-flex items-center">
          <AlertCircle className="w-4 h-4 mr-2" />
          {errorMsg || 'Case not accessible.'}
        </div>
        <div>
          <Link href="/applicant">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Return to Dashboard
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

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/applicant"
          className="inline-flex items-center text-xs font-medium text-slate-500 hover:text-[#343A40] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Dashboard
        </Link>
        <span className="text-xs text-slate-400 font-mono">ID: {grievance.id}</span>
      </div>

      {/* Case Header Card */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-base font-bold text-[#343A40] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  {grievance.reference_number}
                </span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${statusMeta.color}`}>
                  {statusMeta.label}
                </span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${priorityMeta.color}`}>
                  {priorityMeta.label} Priority
                </span>
              </div>
              <h1 className="text-lg font-bold text-[#343A40] mt-2">{grievance.subject}</h1>
            </div>

            <div className="text-right text-xs text-slate-500 space-y-1">
              <div>
                <span className="font-medium text-slate-700">Submitted:</span>{' '}
                {new Date(grievance.submitted_at).toLocaleString()}
              </div>
              <div>
                <span className="font-medium text-slate-700">Category:</span>{' '}
                {grievance.grievance_types?.name}
              </div>
              <div>
                <span className="font-medium text-slate-700">Handling Dept:</span>{' '}
                {grievance.departments?.name || 'Central Office'}
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Case Description & Context
            </h3>
            <div className="p-3.5 rounded bg-slate-50 border border-slate-200 text-xs text-[#343A40] whitespace-pre-wrap leading-relaxed">
              {grievance.description}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Personal Detail Correction Overview (if present) */}
      {corrections.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center">
              <FileText className="w-4 h-4 mr-2 text-[#073B78]" />
              Requested Personal Detail Corrections
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider">
                    <th className="py-2.5 px-4">Field Name</th>
                    <th className="py-2.5 px-4">Current Recorded Value</th>
                    <th className="py-2.5 px-4">Requested Value</th>
                    <th className="py-2.5 px-4">Approval Status</th>
                    <th className="py-2.5 px-4">Approved Value</th>
                    <th className="py-2.5 px-4">Implementation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[#343A40]">
                  {corrections.map((c) => {
                    const fieldLabel =
                      CORRECTION_FIELDS.find((f) => f.id === c.field_name)?.label ||
                      c.field_name;

                    return (
                      <tr key={c.id}>
                        <td className="py-2.5 px-4 font-semibold text-[#343A40]">{fieldLabel}</td>
                        <td className="py-2.5 px-4 text-slate-600">{c.old_value || '—'}</td>
                        <td className="py-2.5 px-4 font-medium text-[#073B78]">{c.requested_value}</td>
                        <td className="py-2.5 px-4">
                          <Badge
                            variant={
                              c.status === 'approved'
                                ? 'success'
                                : c.status === 'rejected'
                                ? 'danger'
                                : 'default'
                            }
                          >
                            {c.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{c.approved_value || '—'}</td>
                        <td className="py-2.5 px-4">
                          {c.implemented_at ? (
                            <span className="text-emerald-700 font-medium inline-flex items-center">
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Implemented
                            </span>
                          ) : (
                            <span className="text-slate-400">Pending</span>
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

      {/* Uploaded Evidence Documents Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center">
            <ShieldCheck className="w-4 h-4 mr-2 text-slate-700" />
            Submitted Documents & Verification Status
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {documents.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">No documents attached.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider">
                    <th className="py-2.5 px-4">Document Type</th>
                    <th className="py-2.5 px-4">File Name</th>
                    <th className="py-2.5 px-4">Verification Status</th>
                    <th className="py-2.5 px-4">Notes from Staff</th>
                    <th className="py-2.5 px-4 text-right">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[#343A40]">
                  {documents.map((doc) => (
                    <tr key={doc.id}>
                      <td className="py-2.5 px-4 font-semibold text-[#343A40]">{doc.document_type}</td>
                      <td className="py-2.5 px-4 text-slate-600 truncate max-w-xs">{doc.file_name}</td>
                      <td className="py-2.5 px-4">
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
                      <td className="py-2.5 px-4 text-slate-600">{doc.verification_notes || '—'}</td>
                      <td className="py-2.5 px-4 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleViewDocument(doc.id)}
                          className="inline-flex items-center"
                        >
                          <ExternalLink className="w-3 h-3 mr-1" /> View Securely
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status History Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center">
            <Clock className="w-4 h-4 mr-2 text-slate-700" />
            Case Status & Audit History
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">No status changes recorded yet.</p>
          ) : (
            <div className="space-y-3 relative before:absolute before:inset-0 before:left-2.5 before:w-0.5 before:bg-slate-200">
              {history.map((h) => (
                <div key={h.id} className="relative flex items-start space-x-3 pl-6 text-xs">
                  <div className="absolute left-1.5 top-1.5 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-slate-900 ring-4 ring-white" />
                  <div className="flex-1 bg-slate-50 p-3 rounded border border-slate-200">
                    <div className="flex items-center justify-between text-slate-700 font-medium">
                      <span>
                        Status: <strong className="text-[#343A40]">{h.new_status}</strong>
                        {h.old_status && <span className="text-slate-400"> (from {h.old_status})</span>}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(h.created_at).toLocaleString()}
                      </span>
                    </div>
                    {h.remarks && <p className="text-slate-600 mt-1">{h.remarks}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Applicant Communication & Comments Thread */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center">
            <MessageSquare className="w-4 h-4 mr-2 text-slate-700" />
            Communication & Clarifications
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {comments.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                No messages yet. If staff require additional evidence, requests will appear here.
              </p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="p-3.5 rounded-md bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#343A40]">
                      {c.users?.name || 'College Staff'}
                      {c.users?.roles?.name && c.users?.roles?.name !== 'Admission Applicant' && (
                        <span className="ml-1.5 text-[10px] text-[#073B78] font-medium">
                          ({c.users.roles.name})
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(c.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{c.comment}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handlePostComment} className="pt-2 border-t border-slate-200 space-y-2">
            <Textarea
              id="newComment"
              rows={2}
              placeholder="Type a response or add clarification regarding your grievance..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            />
            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="sm" disabled={submittingComment}>
                <Send className="w-3.5 h-3.5 mr-1.5" />
                {submittingComment ? 'Sending...' : 'Send Message'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
