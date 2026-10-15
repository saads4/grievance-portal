'use client';

import React from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  FileText,
  CreditCard,
  ArrowRight,
  CheckCircle2,
  Info,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F3F5F8]">

      {/* Institutional Header */}
      <header className="bg-[#073B78] border-b border-[#063270] sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-3">
            <img
              src="/logo.jpeg"
              alt="Dwarkadas J. Sanghvi College of Engineering"
              className="w-12 h-12 object-contain rounded border border-white/20 bg-white"
            />
            <div>
              <h1 className="text-sm sm:text-base font-bold text-white leading-tight">
                Dwarkadas J. Sanghvi College of Engineering
              </h1>
              <p className="text-xs text-[#DCE7F3]/80 font-medium">
                Admission Grievance Redressal Portal
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Link href="/login">
              <Button size="sm" variant="outline-light">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" variant="white">
                Register
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-10">

        {/* Hero */}
        <div className="bg-[#073B78] text-white rounded-xl p-6 sm:p-10 shadow-md relative overflow-hidden">
          {/* subtle decorative stripe */}
          <div className="absolute inset-y-0 right-0 w-1.5 bg-white/10 rounded-r-xl" />
          <div className="max-w-3xl space-y-5 relative z-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug">
              Admission Grievance &amp; Correction Portal
            </h2>

            <p className="text-sm text-[#DCE7F3]/90 leading-relaxed">
              Welcome to the official grievance portal for prospective admission candidates of Dwarkadas J.&nbsp;Sanghvi College of Engineering. If you have discrepancies in your academic marks, entrance examination scores, personal information, or fee transactions, submit a formal request with valid documentation.
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link href="/login">
                <Button size="md" variant="white">
                  Sign In to Track Grievance <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
              <Link href="/register">
                <Button size="md" variant="outline-light">
                  New Applicant Registration
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* How to Use */}
        <div className="space-y-4">
          <div className="text-center max-w-2xl mx-auto space-y-1">
            <h3 className="text-xl font-bold text-[#073B78] tracking-tight">
              How to Use This Portal
            </h3>
            <p className="text-xs text-slate-500">
              Follow these simple steps to submit and track your admission grievance securely.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 pt-2">
            {[
              {
                n: 1,
                title: 'Register / Sign In',
                desc: 'Sign up with your personal email and mobile number used in your DJSCE admission form.',
              },
              {
                n: 2,
                title: 'Select Category',
                desc: 'Choose between Personal Detail Correction or Payment-Related Issue.',
              },
              {
                n: 3,
                title: 'Attach Valid Proof',
                desc: 'Upload a clear PDF or photo of your official marksheet, scorecard, or bank receipt (Max 10 MB).',
              },
              {
                n: 4,
                title: 'Get Reference ID',
                desc: 'Receive a unique Reference Number (e.g. GRV-202610-0001) upon submission.',
              },
              {
                n: 5,
                title: 'Log In to Track',
                desc: 'Sign in to your dashboard anytime to track live status, committee remarks, and upload additional documents.',
                last: true,
              },
            ].map(({ n, title, desc, last }) => (
              <Card key={n} className="border-[#DCE7F3] hover:border-[#073B78]/30 transition-colors">
                <CardContent className="p-4 space-y-2">
                  <div className={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center ${last ? 'bg-[#073B78] text-white' : 'bg-[#DCE7F3] text-[#073B78]'}`}>
                    {n}
                  </div>
                  <h4 className="text-xs font-bold text-[#343A40]">{title}</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">{desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Grievance Categories */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Personal Detail */}
          <Card className="border-[#DCE7F3]">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg bg-[#DCE7F3] text-[#073B78] flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#073B78]">
                    Personal &amp; Academic Detail Corrections
                  </h3>
                  <p className="text-xs text-slate-500">
                    For correcting errors recorded during form filling or document verification
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-[#343A40]">
                <p className="font-semibold">Supported Correction Fields:</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {[
                    'Full Legal Name Spelling',
                    '10th (SSC) Marks / Percentage',
                    '12th (HSC) Marks / Percentage',
                    'MHT-CET Percentile',
                    'JEE Main Score / Percentile',
                    'Admission Category (OBC/EWS/SC/ST)',
                  ].map((f) => (
                    <li key={f} className="flex items-center">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#073B78] mr-1.5 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3 bg-[#F3F5F8] rounded-md border border-[#DCE7F3] text-xs text-[#343A40]">
                <span className="font-semibold block mb-1">Mandatory Proof:</span>
                Submit scanned copy of original Marksheet, Scorecard, or Government Gazetted Certificate.
              </div>

              <div className="pt-2 flex items-center space-x-3">
                <Link href="/login" className="flex-1">
                  <Button variant="primary" size="sm" className="w-full">
                    Sign In to Apply / Track <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="secondary" size="sm">Register</Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Payment */}
          <Card className="border-[#DCE7F3]">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg bg-[#DCE7F3] text-[#073B78] flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#073B78]">
                    Payment &amp; Fee Dispute Redressal
                  </h3>
                  <p className="text-xs text-slate-500">
                    For transaction failures, duplicate deductions, or unverified fee receipts
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-[#343A40]">
                <p className="font-semibold">Common Payment Discrepancies:</p>
                <ul className="space-y-1.5">
                  {[
                    'Amount debited from bank but admission receipt not generated',
                    'Duplicate fee deduction for a single application number',
                    'Transaction reconciliation with bank reference / UTR number',
                  ].map((f) => (
                    <li key={f} className="flex items-center">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#073B78] mr-1.5 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3 bg-[#F3F5F8] rounded-md border border-[#DCE7F3] text-xs text-[#343A40]">
                <span className="font-semibold block mb-1">Mandatory Proof:</span>
                Submit official bank transaction statement, UPI payment receipt, or debit advice showing UTR / Ref ID.
              </div>

              <div className="pt-2 flex items-center space-x-3">
                <Link href="/login" className="flex-1">
                  <Button variant="primary" size="sm" className="w-full">
                    Sign In to Apply / Track <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="secondary" size="sm">Register</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Guidelines */}
        <div className="border border-[#DCE7F3] rounded-lg p-6 bg-white space-y-3">
          <div className="flex items-center space-x-2 text-sm font-bold text-[#073B78]">
            <Info className="w-4 h-4" />
            <span>Important Guidelines for Admission Applicants</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#343A40]">
            {[
              {
                title: 'Authentic Documents Only',
                body: 'All certificates and receipts are subject to official verification. Forged documents will lead to immediate cancellation of admission and disciplinary action.',
              },
              {
                title: 'File Constraints',
                body: 'Uploaded evidence must be in PDF, JPG, or PNG format with a maximum size of 10 MB. Ensure the document is legible and uncropped.',
              },
              {
                title: 'Track with Reference ID',
                body: 'Do not raise duplicate requests for the same issue. Use your issued Reference Number (e.g. GRV-...) within your portal dashboard to follow up.',
              },
            ].map(({ title, body }) => (
              <div key={title} className="p-3 bg-[#F3F5F8] rounded border border-[#DCE7F3]">
                <span className="font-bold text-[#073B78] block mb-1">{title}</span>
                {body}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
