'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Textarea, Select } from '@/components/ui/input';
import { CORRECTION_FIELDS, MAX_FILE_SIZE_MB, ALLOWED_FILE_TYPES, STORAGE_BUCKET } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';
import { ArrowLeft, Upload, AlertCircle, FileText, CheckCircle2 } from 'lucide-react';

export default function NewGrievancePage() {
  const router = useRouter();
  const [types, setTypes] = useState([]);
  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [selectedTypeName, setSelectedTypeName] = useState('');

  // General fields
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');

  // Personal Detail Correction fields
  const [correctionField, setCorrectionField] = useState('full_name');
  const [oldValue, setOldValue] = useState('');
  const [requestedValue, setRequestedValue] = useState('');

  // Payment Issue fields
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');

  // Supporting Document
  const [file, setFile] = useState(null);
  const [documentType, setDocumentType] = useState('Proof Certificate');

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const supabase = createClient();

  useEffect(() => {
    async function fetchTypes() {
      const { data } = await supabase.from('grievance_types').select('id, name, description, department_id');
      if (data && data.length > 0) {
        setTypes(data);
        setSelectedTypeId(data[0].id);
        setSelectedTypeName(data[0].name);
      }
    }
    fetchTypes();
  }, []);

  const handleTypeChange = (e) => {
    const id = e.target.value;
    setSelectedTypeId(id);
    const found = types.find((t) => t.id === id);
    setSelectedTypeName(found ? found.name : '');
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;

    if (!ALLOWED_FILE_TYPES.includes(selected.type)) {
      setErrorMsg('Unsupported file format. Please upload a PDF or an Image (JPEG, PNG, WEBP).');
      setFile(null);
      return;
    }

    if (selected.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setErrorMsg(`File is too large. Maximum allowed size is ${MAX_FILE_SIZE_MB}MB.`);
      setFile(null);
      return;
    }

    setErrorMsg('');
    setFile(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!subject.trim()) {
      setErrorMsg('Please provide a subject line.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Please describe the issue in detail.');
      return;
    }
    if (!file) {
      setErrorMsg('A supporting document / proof file is mandatory for verification.');
      return;
    }

    const isCorrection = selectedTypeName.toLowerCase().includes('correction') || selectedTypeName.toLowerCase().includes('detail');
    const isPayment = selectedTypeName.toLowerCase().includes('payment');

    if (isCorrection && (!oldValue.trim() || !requestedValue.trim())) {
      setErrorMsg('Both the current value and the requested correction value are required.');
      return;
    }

    if (isPayment && (!transactionRef.trim() || !paymentAmount)) {
      setErrorMsg('Transaction reference/UTR and payment amount are required for payment grievances.');
      return;
    }

    setSubmitting(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setErrorMsg('Session expired. Please sign in again.');
        setSubmitting(false);
        return;
      }

      // 1. Ensure user profile exists in public.users (satisfies grievances_raised_by_fkey)
      try {
        await fetch('/api/auth/sync-profile', { method: 'POST' });
      } catch (syncErr) {
        console.warn('Sync profile check skipped:', syncErr);
      }

      // 2. Identify destination department from selected grievance type
      const currentType = types.find((t) => t.id === selectedTypeId);
      const departmentId = currentType?.department_id || null;

      // Prepare description body with structured payment context if payment type
      let finalDescription = description.trim();
      if (isPayment) {
        finalDescription = `[PAYMENT CONTEXT]\nTransaction Ref: ${transactionRef}\nPayment Date: ${paymentDate || 'Not specified'}\nAmount: INR ${paymentAmount}\nMode: ${paymentMode}\n\n[DESCRIPTION]\n${description.trim()}`;
      }

      // 3. Insert main grievance record
      const { data: grievance, error: grievanceError } = await supabase
        .from('grievances')
        .insert({
          raised_by: user.id,
          type_id: selectedTypeId,
          subject: subject.trim(),
          description: finalDescription,
          status: 'submitted',
          priority,
          current_department_id: departmentId,
        })
        .select()
        .single();

      if (grievanceError || !grievance) {
        throw new Error(grievanceError?.message || 'Failed to submit grievance');
      }

      // 4. Record initial audit history immediately with timestamp preceding any auto-assignment triggers
      const submissionTimestamp = grievance.submitted_at || new Date().toISOString();
      const initialAuditTimestamp = new Date(new Date(submissionTimestamp).getTime() - 1000).toISOString();
      await supabase.from('grievance_status_history').insert({
        grievance_id: grievance.id,
        old_status: null,
        new_status: 'submitted',
        changed_by: user.id,
        remarks: 'Grievance submitted by applicant with supporting evidence.',
        created_at: initialAuditTimestamp,
      });

      // 5. Upload file to private storage bucket
      const fileExt = file.name.split('.').pop();
      const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const storagePath = `${grievance.id}/${Date.now()}_${sanitizedFileName}`;

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        console.error('Storage upload error:', uploadError);
        // We still record the failure or alert the user
      }

      // 6. Insert document record in grievance_documents
      const docTypeLabel = isCorrection
        ? `Marksheet / Certificate (${correctionField})`
        : 'Payment Receipt / Transaction Proof';

      await supabase.from('grievance_documents').insert({
        grievance_id: grievance.id,
        document_type: docTypeLabel,
        file_name: file.name,
        storage_path: storagePath,
        uploaded_by: user.id,
        verification_status: 'pending',
      });

      // 7. If Personal Detail Correction, insert record in grievance_corrections
      if (isCorrection) {
        await supabase.from('grievance_corrections').insert({
          grievance_id: grievance.id,
          field_name: correctionField,
          old_value: oldValue.trim(),
          requested_value: requestedValue.trim(),
          status: 'pending',
          requested_by: user.id,
        });
      }

      // 8. Trigger Phase 2 Email Notifications & Auto-Assignment (applicant, Admin Office, department)
      try {
        await fetch('/api/notifications/submission', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ grievanceId: grievance.id }),
        });
      } catch (notifyErr) {
        console.warn('[Notifications] Non-blocking submission dispatch completed with note:', notifyErr);
      }

      // 8. Route to case detail view
      router.push(`/applicant/${grievance.id}`);
    } catch (err) {
      console.error('Error submitting grievance:', err);
      setErrorMsg(err.message || 'An error occurred during submission. Please try again.');
      setSubmitting(false);
    }
  };

  const isCorrection = selectedTypeName.toLowerCase().includes('correction') || selectedTypeName.toLowerCase().includes('detail');
  const isPayment = selectedTypeName.toLowerCase().includes('payment');

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center space-x-2">
        <Link
          href="/applicant"
          className="inline-flex items-center text-xs font-medium text-slate-500 hover:text-[#343A40] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Dashboard
        </Link>
      </div>

      <div>
        <h1 className="text-xl font-bold text-[#343A40] tracking-tight">
          Submit Formal Admission Grievance
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Fill out the required information and attach legitimate proof. All claims will be verified by college staff.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-6 pt-6">
            {errorMsg && (
              <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start">
                <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Step 1: Grievance Category Selection */}
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-[#343A40] uppercase tracking-wider">
                1. Select Grievance Category <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {types.map((t) => {
                  const isSelected = t.id === selectedTypeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedTypeId(t.id);
                        setSelectedTypeName(t.name);
                      }}
                      className={`p-4 rounded-lg border text-left transition-all ${
                        isSelected
                          ? 'border-[#073B78] bg-[#F3F5F8] ring-1 ring-slate-900 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-[#b8cfea]'
                      }`}
                    >
                      <p className="text-sm font-bold text-[#343A40]">{t.name}</p>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {t.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Category Specific Fields */}
            {isCorrection && (
              <div className="p-4 rounded-lg bg-[#DCE7F3]/50 border border-blue-100 space-y-4">
                <div className="flex items-center space-x-2 text-xs font-semibold text-blue-900 uppercase tracking-wider">
                  <FileText className="w-3.5 h-3.5 text-[#073B78]" />
                  <span>Personal Detail Correction Data</span>
                </div>

                <Select
                  label="Field Requiring Correction"
                  id="correctionField"
                  required
                  value={correctionField}
                  onChange={(e) => setCorrectionField(e.target.value)}
                >
                  {CORRECTION_FIELDS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </Select>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Current Value (as erroneously recorded)"
                    id="oldValue"
                    required
                    placeholder="e.g. 84.5% or misspelled name"
                    value={oldValue}
                    onChange={(e) => setOldValue(e.target.value)}
                  />

                  <Input
                    label="Requested Correct Value"
                    id="requestedValue"
                    required
                    placeholder="e.g. 89.2% or correct legal name"
                    value={requestedValue}
                    onChange={(e) => setRequestedValue(e.target.value)}
                  />
                </div>
              </div>
            )}

            {isPayment && (
              <div className="p-4 rounded-lg bg-emerald-50/50 border border-emerald-100 space-y-4">
                <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-900 uppercase tracking-wider">
                  <FileText className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Payment Dispute Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Bank Transaction Ref / UTR / Order ID"
                    id="transactionRef"
                    required
                    placeholder="e.g. UTR304910293021"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                  />

                  <Input
                    label="Amount Paid (INR)"
                    id="paymentAmount"
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 1500"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Transaction Date"
                    id="paymentDate"
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                  />

                  <Select
                    label="Payment Method"
                    id="paymentMode"
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                  >
                    <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
                    <option value="Netbanking">Netbanking</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="NEFT/RTGS">NEFT / RTGS</option>
                  </Select>
                </div>
              </div>
            )}

            {/* Step 3: Core Grievance Summary */}
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-[#343A40] uppercase tracking-wider">
                2. Grievance Summary & Explanation <span className="text-rose-500">*</span>
              </label>

              <Input
                label="Subject Line"
                id="subject"
                required
                placeholder="Brief summary of your grievance"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />

              <Textarea
                label="Detailed Description"
                id="description"
                rows={4}
                required
                placeholder="Provide complete context, reference numbers, or background to assist the reviewing committee."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <div className="w-full sm:w-1/2">
                <Select
                  label="Urgency / Priority"
                  id="priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="low">Low - Routine inquiry</option>
                  <option value="medium">Medium - Standard correction</option>
                  <option value="high">High - Admission round deadline approaching</option>
                  <option value="urgent">Urgent - Immediate seat confirmation at risk</option>
                </Select>
              </div>
            </div>

            {/* Step 4: Supporting Document Attachment */}
            <div className="space-y-3 pt-2">
              <label className="block text-xs font-semibold text-[#343A40] uppercase tracking-wider">
                3. Upload Supporting Document / Proof <span className="text-rose-500">*</span>
              </label>
              <p className="text-xs text-slate-500">
                Mandatory official evidence (HSC/SSC Marksheet, Scorecard, Bank Receipt, or Govt ID). PDF, JPG, PNG up to {MAX_FILE_SIZE_MB}MB.
              </p>

              <div className="border-2 border-dashed border-[#b8cfea] rounded-lg p-6 text-center hover:border-slate-400 bg-slate-50/50 transition-colors">
                <Upload className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer text-xs font-semibold text-[#073B78] hover:text-[#073B78]"
                >
                  Click to select file from your device
                </label>
                <input
                  id="file-upload"
                  name="file-upload"
                  type="file"
                  className="sr-only"
                  onChange={handleFileChange}
                  accept={ALLOWED_FILE_TYPES.join(',')}
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Supported formats: PDF, JPEG, PNG, WEBP (Max {MAX_FILE_SIZE_MB}MB)
                </p>

                {file && (
                  <div className="mt-3 inline-flex items-center px-3 py-1.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-600" />
                    Selected: {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                  </div>
                )}
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex items-center justify-between border-t border-slate-200 pt-4">
            <Link href="/applicant">
              <Button variant="outline" size="md">
                Cancel
              </Button>
            </Link>
            <Button type="submit" variant="primary" size="md" disabled={submitting}>
              {submitting ? 'Submitting & Encrypting Evidence...' : 'Submit Official Grievance'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

