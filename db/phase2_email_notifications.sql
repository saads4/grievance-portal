-- ============================================================================
-- Phase 2: Email Notifications Audit & Deduplication Schema
-- Dwarkadas J. Sanghvi College of Engineering - Grievance Portal
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID REFERENCES public.grievances(id) ON DELETE CASCADE,
    event_type VARCHAR(60) NOT NULL, -- 'submission_applicant', 'submission_admin', 'submission_department', 'status_change'
    recipient_email VARCHAR(320) NOT NULL,
    dedup_key VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'sent', -- 'sent', 'failed', 'skipped'
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for instant deduplication lookup and case audit history
CREATE INDEX IF NOT EXISTS idx_notification_logs_dedup ON public.notification_logs(dedup_key);
CREATE INDEX IF NOT EXISTS idx_notification_logs_grievance ON public.notification_logs(grievance_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_created ON public.notification_logs(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- Staff members can inspect notification logs
CREATE POLICY "Staff can view notification logs"
ON public.notification_logs FOR SELECT
TO authenticated
USING (public.is_staff(auth.uid()));

-- Only server / service role can insert notification logs
CREATE POLICY "Service role can manage notification logs"
ON public.notification_logs FOR ALL
TO service_role
USING (true)
WITH CHECK (true);
