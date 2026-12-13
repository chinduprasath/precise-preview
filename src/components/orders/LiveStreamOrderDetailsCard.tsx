import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Radio,
  Calendar,
  Clock,
  Users,
  Package,
  Megaphone,
  Sparkles,
  FileText,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  Video,
  ShieldCheck,
  ChevronDown,
  MapPin,
  Link2,
  AlertCircle,
  IndianRupee,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LiveStreamOrderDetails } from '@/types/liveStream';
import { syncLiveStreamOrderAndRequest } from '@/services/liveStreamService';
import { useToast } from '@/hooks/use-toast';

interface LiveStreamOrderDetailsCardProps {
  orderId: string;
  liveDetails: LiveStreamOrderDetails;
  mode: 'influencer' | 'business';
  isAccepted: boolean;
  isCompleted: boolean;
  onUpdated: (
    updated: LiveStreamOrderDetails,
    extra?: { requestStatus?: 'completed'; orderStatus?: 'completed' }
  ) => void;
}

const STREAMING_PROVIDERS = [
  'Native Platform Live',
  'StreamYard',
  'Restream',
  'OBS / Custom RTMP',
  'Zoom / Webinar',
  'Other',
];

const WORKFLOW_STATUS_LABELS: Record<
  LiveStreamOrderDetails['workflowStatus'],
  { label: string; className: string }
> = {
  pending_influencer_acceptance: {
    label: 'Pending Influencer Acceptance',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  accepted: {
    label: 'Accepted — Awaiting Stream URL',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  schedule_proposed: {
    label: 'Schedule Change Proposed',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  stream_ready: {
    label: 'Live Stream URL Submitted',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  completed: {
    label: 'Session Completed',
    className: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export const LiveStreamOrderDetailsCard: React.FC<LiveStreamOrderDetailsCardProps> = ({
  orderId,
  liveDetails,
  mode,
  isAccepted,
  isCompleted,
  onUpdated,
}) => {
  const { toast } = useToast();

  // Influencer workflow form states
  const [liveStreamUrl, setLiveStreamUrl] = useState(liveDetails.liveStreamUrl || '');
  const [streamingProvider, setStreamingProvider] = useState(
    liveDetails.streamingProvider || 'Native Platform Live'
  );
  const [proposedDate, setProposedDate] = useState(
    liveDetails.proposedDate || liveDetails.preferredDate || ''
  );
  const [proposedTime, setProposedTime] = useState(
    liveDetails.proposedTime || liveDetails.preferredStartTime || ''
  );
  const [scheduleChangeNote, setScheduleChangeNote] = useState(
    liveDetails.scheduleChangeNote || ''
  );
  const [recordingUrl, setRecordingUrl] = useState(liveDetails.recordingUrl || '');
  const [completionNotes, setCompletionNotes] = useState(
    liveDetails.completionEvidenceNotes || ''
  );
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [expanded, setExpanded] = useState({
    participants: true,
    products: true,
    ads: true,
    interactive: true,
    brief: true,
    pricing: false,
  });

  const toggleSection = (key: keyof typeof expanded) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const statusMeta =
    WORKFLOW_STATUS_LABELS[liveDetails.workflowStatus] ||
    WORKFLOW_STATUS_LABELS.pending_influencer_acceptance;

  const formatINR = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  const handleCopy = (value: string, label: string) => {
    navigator.clipboard.writeText(value);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
    toast({ title: `${label} Copied`, description: value });
  };

  const handleProposeSchedule = () => {
    if (!proposedDate || !proposedTime) {
      toast({
        title: 'Date & Time Required',
        description: 'Please select both a date and start time to confirm or propose.',
        variant: 'destructive',
      });
      return;
    }
    const patch: Partial<LiveStreamOrderDetails> = {
      proposedDate,
      proposedTime,
      scheduleChangeNote: scheduleChangeNote.trim() || undefined,
      workflowStatus: liveDetails.liveStreamUrl ? 'stream_ready' : 'schedule_proposed',
    };
    syncLiveStreamOrderAndRequest(orderId, patch);
    onUpdated({ ...liveDetails, ...patch });
    toast({
      title: 'Schedule Updated',
      description: `Live stream schedule updated to ${proposedDate} at ${proposedTime}.`,
    });
  };

  const handleSaveStreamUrl = () => {
    const trimmed = liveStreamUrl.trim();
    if (!trimmed) {
      toast({
        title: 'Live Stream URL Required',
        description: 'Enter the public live stream URL so the business can view and confirm.',
        variant: 'destructive',
      });
      return;
    }
    try {
      const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
      const normalizedUrl = parsed.toString();
      const patch: Partial<LiveStreamOrderDetails> = {
        liveStreamUrl: normalizedUrl,
        streamingProvider,
        workflowStatus: 'stream_ready',
      };
      syncLiveStreamOrderAndRequest(orderId, patch);
      setLiveStreamUrl(normalizedUrl);
      onUpdated({ ...liveDetails, ...patch });
      toast({
        title: 'Live Stream URL Saved',
        description: 'Business user can now view and confirm your streaming details.',
      });
    } catch {
      toast({
        title: 'Invalid URL',
        description: 'Please enter a valid streaming link (e.g., https://instagram.com/...).',
        variant: 'destructive',
      });
    }
  };

  const handleBusinessConfirmStream = () => {
    const patch: Partial<LiveStreamOrderDetails> = {
      businessConfirmedStream: true,
    };
    syncLiveStreamOrderAndRequest(orderId, patch);
    onUpdated({ ...liveDetails, ...patch });
    toast({
      title: 'Streaming Details Confirmed',
      description: 'You have confirmed the live streaming schedule and URL.',
    });
  };

  const handleCompleteLiveSession = () => {
    const patch: Partial<LiveStreamOrderDetails> = {
      recordingUrl: recordingUrl.trim() || undefined,
      completionEvidenceNotes:
        completionNotes.trim() || 'Live streaming session completed as per campaign brief.',
      completedAt: new Date().toISOString(),
      workflowStatus: 'completed',
    };
    syncLiveStreamOrderAndRequest(orderId, patch, {
      requestStatus: 'completed',
      orderStatus: 'completed',
    });
    onUpdated({ ...liveDetails, ...patch }, {
      requestStatus: 'completed',
      orderStatus: 'completed',
    });
    toast({
      title: 'Live Session Completed',
      description: 'Recording evidence saved and order marked as completed.',
    });
  };

  const p = liveDetails.participants;
  const ads = liveDetails.advertisements;
  const req = liveDetails.additionalRequirements;

  return (
    <Card className="border border-border/80 shadow-xs rounded-xl overflow-hidden">
      <CardHeader className="pb-3 pt-5 px-5 sm:px-6 border-b border-border/60 bg-gradient-to-r from-rose-50/60 via-background to-indigo-50/50 dark:from-rose-950/15 dark:to-indigo-950/15">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 shrink-0">
              <Radio className="w-4 h-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base font-bold text-foreground">
                  Live Streaming Order — {liveDetails.serviceName}
                </CardTitle>
                <Badge variant="outline" className="font-mono text-[11px] bg-background">
                  {liveDetails.liveOrderCode}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {liveDetails.streamingPlatform === 'Other' && liveDetails.otherPlatformName
                  ? liveDetails.otherPlatformName
                  : liveDetails.streamingPlatform}{' '}
                • {liveDetails.streamingFormat} • {liveDetails.durationMinutes} mins
              </p>
            </div>
          </div>

          <Badge variant="outline" className={cn('text-xs font-semibold px-2.5 py-1 w-fit', statusMeta.className)}>
            {statusMeta.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6 space-y-5">
        {/* Core Schedule & Objective Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg border border-border/70 bg-muted/20">
            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary" /> Preferred Schedule
            </div>
            <div className="text-sm font-semibold text-foreground mt-1">
              {liveDetails.preferredDate || 'TBD'} {liveDetails.preferredStartTime ? `at ${liveDetails.preferredStartTime}` : ''}
            </div>
            {liveDetails.alternativeDateTime && (
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Alt: {liveDetails.alternativeDateTime}
              </div>
            )}
          </div>

          <div className="p-3 rounded-lg border border-border/70 bg-muted/20">
            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary" /> Session Duration
            </div>
            <div className="text-sm font-semibold text-foreground mt-1">
              {liveDetails.durationMinutes} Minutes
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {liveDetails.participantCount} participant{liveDetails.participantCount === 1 ? '' : 's'}
            </div>
          </div>

          <div className="p-3 rounded-lg border border-border/70 bg-muted/20">
            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" /> Campaign Objective
            </div>
            <div className="text-sm font-semibold text-foreground mt-1">
              {liveDetails.campaignObjective === 'Other' && liveDetails.otherObjective
                ? liveDetails.otherObjective
                : liveDetails.campaignObjective}
            </div>
            {liveDetails.expectedAudienceSize && (
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Expected viewers: {liveDetails.expectedAudienceSize}
              </div>
            )}
          </div>

          <div className="p-3 rounded-lg border border-border/70 bg-muted/20">
            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-primary" /> Target Audience
            </div>
            <div className="text-sm font-semibold text-foreground mt-1 truncate" title={liveDetails.targetAudienceLocation}>
              {liveDetails.targetAudienceLocation || 'Pan-India / Broad'}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {liveDetails.products.length} product{liveDetails.products.length === 1 ? '' : 's'} •{' '}
              {liveDetails.interactiveFeatures.length} interactive
            </div>
          </div>
        </div>

        {/* Proposed Schedule Notice (if influencer proposed or updated schedule) */}
        {(liveDetails.proposedDate || liveDetails.proposedTime) && (
          <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 dark:border-blue-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <div className="text-xs">
                <div className="font-semibold text-blue-900 dark:text-blue-200">
                  Influencer Confirmed / Proposed Schedule: {liveDetails.proposedDate}{' '}
                  {liveDetails.proposedTime ? `at ${liveDetails.proposedTime}` : ''}
                </div>
                {liveDetails.scheduleChangeNote && (
                  <p className="text-blue-700 dark:text-blue-300 mt-0.5">
                    Note: {liveDetails.scheduleChangeNote}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Live Stream URL Banner (Visible once submitted by influencer) */}
        {liveDetails.liveStreamUrl && (
          <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/60 dark:bg-indigo-950/20 dark:border-indigo-900/50 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-indigo-600" />
                    Live Streaming URL
                  </span>
                  {liveDetails.streamingProvider && (
                    <Badge variant="secondary" className="text-[10px]">
                      {liveDetails.streamingProvider}
                    </Badge>
                  )}
                  {liveDetails.businessConfirmedStream && (
                    <Badge className="bg-emerald-600 text-white hover:bg-emerald-600 text-[10px] gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Business Confirmed
                    </Badge>
                  )}
                </div>
                <a
                  href={liveDetails.liveStreamUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs sm:text-sm font-medium text-primary hover:underline flex items-center gap-1 mt-1 break-all"
                >
                  {liveDetails.liveStreamUrl}
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs gap-1 bg-background"
                  onClick={() => handleCopy(liveDetails.liveStreamUrl!, 'Live Stream URL')}
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </Button>
                {mode === 'business' && !liveDetails.businessConfirmedStream && !isCompleted && (
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                    onClick={handleBusinessConfirmStream}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Confirm Streaming Details
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Business Waiting Notice if pending acceptance or URL not yet submitted */}
        {mode === 'business' && !liveDetails.liveStreamUrl && !isCompleted && (
          <div className="p-3.5 rounded-xl border border-border/70 bg-muted/20 flex items-start gap-2.5 text-xs text-muted-foreground">
            <AlertCircle className="w-4 h-4 text-primary mt-0.5 shrink-0" />
            <span>
              {liveDetails.workflowStatus === 'pending_influencer_acceptance'
                ? 'Your live streaming request has been sent to the influencer. Once they accept and submit the live stream link, you will be able to review and confirm streaming details here.'
                : 'The influencer has accepted your order and is preparing the live streaming link. It will appear here once submitted.'}
            </span>
          </div>
        )}

        {/* Completed Recording & Evidence Card */}
        {(liveDetails.recordingUrl || liveDetails.completionEvidenceNotes || isCompleted) && (
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 dark:bg-emerald-950/20 dark:border-emerald-900/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Live Session Recording & Completion Evidence
              </div>
              {liveDetails.completedAt && (
                <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
                  Completed {new Date(liveDetails.completedAt).toLocaleDateString()}
                </span>
              )}
            </div>
            {liveDetails.recordingUrl && (
              <a
                href={liveDetails.recordingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:underline flex items-center gap-1 break-all"
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                {liveDetails.recordingUrl}
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            )}
            {liveDetails.completionEvidenceNotes && (
              <p className="text-xs text-foreground/85 leading-relaxed">
                {liveDetails.completionEvidenceNotes}
              </p>
            )}
          </div>
        )}

        {/* INFLUENCER MANAGEMENT WORKSPACE (Shown after acceptance until completed) */}
        {mode === 'influencer' && isAccepted && !isCompleted && (
          <div className="rounded-xl border-2 border-primary/25 bg-primary/[0.02] p-4 sm:p-5 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Radio className="w-4 h-4 text-primary" />
                  Influencer Live Session Controls
                </h4>
                <p className="text-xs text-muted-foreground">
                  Confirm or propose schedule changes, share your external Live Stream URL, and submit recording evidence after going live.
                </p>
              </div>
            </div>

            {/* 1. Confirm / Propose Date & Time */}
            <div className="p-3.5 rounded-lg border border-border/70 bg-background space-y-3">
              <div className="text-xs font-semibold text-foreground">
                1. Confirm or Propose Date & Time
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px]">Date</Label>
                  <Input
                    type="date"
                    value={proposedDate}
                    onChange={(e) => setProposedDate(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Start Time</Label>
                  <Input
                    type="time"
                    value={proposedTime}
                    onChange={(e) => setProposedTime(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Schedule Note (Optional)</Label>
                  <Input
                    placeholder="e.g., Confirmed as requested"
                    value={scheduleChangeNote}
                    onChange={(e) => setScheduleChangeNote(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={handleProposeSchedule}>
                  Save / Propose Schedule
                </Button>
              </div>
            </div>

            {/* 2. Submit or Update Live Streaming URL */}
            <div className="p-3.5 rounded-lg border border-border/70 bg-background space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-1">
                <span className="text-xs font-semibold text-foreground">
                  2. Submit or Update Live Streaming URL
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Hosted on your own social account — never share passwords
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <Label className="text-[11px]">Public Live Stream URL</Label>
                  <Input
                    placeholder="https://instagram.com/yourhandle/live or https://youtube.com/live/..."
                    value={liveStreamUrl}
                    onChange={(e) => setLiveStreamUrl(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Streaming Provider</Label>
                  <Select value={streamingProvider} onValueChange={setStreamingProvider}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STREAMING_PROVIDERS.map((prov) => (
                        <SelectItem key={prov} value={prov}>
                          {prov}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="button" size="sm" className="h-8 text-xs" onClick={handleSaveStreamUrl}>
                  {liveDetails.liveStreamUrl ? 'Update Live Stream URL' : 'Submit Live Stream URL'}
                </Button>
              </div>
            </div>

            {/* 3. Complete Session & Submit Recording Evidence */}
            <div className="p-3.5 rounded-lg border border-emerald-200/80 bg-emerald-50/30 dark:bg-emerald-950/10 space-y-3">
              <div className="text-xs font-semibold text-foreground">
                3. Mark Session Completed & Submit Recording Evidence
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-[11px]">Live Recording / Replay URL (Optional)</Label>
                  <Input
                    placeholder="https://youtube.com/watch?v=... or Google Drive replay link"
                    value={recordingUrl}
                    onChange={(e) => setRecordingUrl(e.target.value)}
                    className="h-8 text-xs bg-background"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Completion Evidence / Summary Notes</Label>
                  <Textarea
                    rows={2}
                    placeholder="Peak concurrent viewers, products demonstrated, Q&A highlights, coupon mentions..."
                    value={completionNotes}
                    onChange={(e) => setCompletionNotes(e.target.value)}
                    className="text-xs bg-background"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                  onClick={handleCompleteLiveSession}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark Live Session Completed
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Section B – Participants (Conditional by Format) */}
        <Collapsible
          open={expanded.participants}
          onOpenChange={() => toggleSection('participants')}
          className="rounded-xl border border-border/70 overflow-hidden"
        >
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3.5 bg-muted/30 hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-primary" />
              <span className="font-semibold text-sm text-foreground">
                Participants ({liveDetails.streamingFormat})
              </span>
            </div>
            <ChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', expanded.participants && 'rotate-180')} />
          </CollapsibleTrigger>
          <CollapsibleContent className="p-4 border-t border-border/60 bg-background text-xs space-y-2.5">
            {liveDetails.streamingFormat === 'Influencer Profile Live' && (
              <>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Primary Host:</span>
                  <span className="font-medium text-foreground">Influencer Account</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Additional Guest Required:</span>
                  <span className="font-medium text-foreground">{p.additionalGuestRequired ? 'Yes' : 'No'}</span>
                </div>
                {p.additionalGuestRequired && p.guestDetails && (
                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50">
                    <span className="text-muted-foreground block mb-0.5">Guest Details:</span>
                    <span className="text-foreground">{p.guestDetails}</span>
                  </div>
                )}
              </>
            )}

            {liveDetails.streamingFormat === 'Business Profile Live' && (
              <>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Business Representative:</span>
                  <span className="font-medium text-foreground">{p.businessRepName || 'Not specified'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Business Rep Participating On-Screen:</span>
                  <span className="font-medium text-foreground">
                    {p.businessRepParticipationRequired ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Business Streaming Channel / Handle:</span>
                  <span className="font-medium text-foreground">{p.businessStreamingChannel || 'Not specified'}</span>
                </div>
              </>
            )}

            {liveDetails.streamingFormat === 'Collaborative Live (Both Accounts)' && (
              <>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Co-Host (Business Rep):</span>
                  <span className="font-medium text-foreground">{p.collabBusinessRepName || 'Business Representative'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Additional Guests:</span>
                  <span className="font-medium text-foreground">{p.additionalGuestCount || 0}</span>
                </div>
                {p.guests && p.guests.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {p.guests.map((g, idx) => (
                      <div key={g.id || idx} className="flex items-center justify-between p-2 rounded-lg bg-muted/25 border border-border/50">
                        <span className="font-medium text-foreground">{g.name || `Guest ${idx + 1}`}</span>
                        {g.profileLink && (
                          <a
                            href={g.profileLink.startsWith('http') ? g.profileLink : `https://${g.profileLink}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline flex items-center gap-1"
                          >
                            Profile <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {liveDetails.streamingFormat === 'Multi-Influencer Live' && (
              <>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Influencers Required:</span>
                  <span className="font-medium text-foreground">{p.influencersRequiredCount || 2}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Main Host:</span>
                  <span className="font-medium text-foreground">{p.mainHostSelection || 'Primary Influencer'}</span>
                </div>
                {p.selectedAdditionalInfluencers && p.selectedAdditionalInfluencers.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-muted-foreground block">Selected Co-Creators:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {p.selectedAdditionalInfluencers.map((inf) => (
                        <Badge key={inf.id} variant="secondary" className="text-[11px]">
                          {inf.name} ({inf.handle})
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {p.additionalInfluencerLinks && (
                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50">
                    <span className="text-muted-foreground block mb-0.5">Additional Creator Profile Links:</span>
                    <span className="text-foreground whitespace-pre-wrap">{p.additionalInfluencerLinks}</span>
                  </div>
                )}
                {p.participantRoles && (
                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50">
                    <span className="text-muted-foreground block mb-0.5">Participant Roles:</span>
                    <span className="text-foreground">{p.participantRoles}</span>
                  </div>
                )}
              </>
            )}

            {liveDetails.streamingFormat === 'Offline / Studio Live' && (
              <>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Event Location:</span>
                  <span className="font-medium text-foreground">{p.eventLocation || 'Not specified'}</span>
                </div>
                {p.venueAddress && (
                  <div className="flex justify-between py-1 border-b border-border/40 gap-4">
                    <span className="text-muted-foreground shrink-0">Venue Address:</span>
                    <span className="font-medium text-foreground text-right">{p.venueAddress}</span>
                  </div>
                )}
                {p.eventDateTime && (
                  <div className="flex justify-between py-1 border-b border-border/40">
                    <span className="text-muted-foreground">Event Date & Time:</span>
                    <span className="font-medium text-foreground">{p.eventDateTime}</span>
                  </div>
                )}
                {p.camerasOrPresentersCount && (
                  <div className="flex justify-between py-1 border-b border-border/40">
                    <span className="text-muted-foreground">Cameras / Presenters:</span>
                    <span className="font-medium text-foreground">{p.camerasOrPresentersCount}</span>
                  </div>
                )}
                {p.productionRequirements && (
                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50">
                    <span className="text-muted-foreground block mb-0.5">Production Requirements:</span>
                    <span className="text-foreground">{p.productionRequirements}</span>
                  </div>
                )}
                {p.travelAccommodationRequirements && (
                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50">
                    <span className="text-muted-foreground block mb-0.5">Travel & Accommodation:</span>
                    <span className="text-foreground">{p.travelAccommodationRequirements}</span>
                  </div>
                )}
              </>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Section C – Products to Promote */}
        <Collapsible
          open={expanded.products}
          onOpenChange={() => toggleSection('products')}
          className="rounded-xl border border-border/70 overflow-hidden"
        >
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3.5 bg-muted/30 hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2.5">
              <Package className="w-4 h-4 text-primary" />
              <span className="font-semibold text-sm text-foreground">
                Products to Promote ({liveDetails.products.length})
              </span>
            </div>
            <ChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', expanded.products && 'rotate-180')} />
          </CollapsibleTrigger>
          <CollapsibleContent className="p-4 border-t border-border/60 bg-background">
            {liveDetails.products.length === 0 ? (
              <p className="text-xs text-muted-foreground">No specific products attached.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {liveDetails.products.map((prod, idx) => (
                  <div key={prod.id || idx} className="p-3 rounded-lg border border-border/70 bg-muted/15 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {prod.imageUrl && (
                          <img
                            src={prod.imageUrl}
                            alt={prod.name}
                            className="w-11 h-11 rounded-md object-cover border border-border/60 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-foreground truncate">{prod.name}</div>
                          {prod.category && (
                            <span className="text-[11px] text-muted-foreground">{prod.category}</span>
                          )}
                        </div>
                      </div>
                      {prod.demoRequired && (
                        <Badge className="bg-indigo-100 text-indigo-700 hover:bg-indigo-100 border-0 text-[10px] shrink-0">
                          Live Demo
                        </Badge>
                      )}
                    </div>
                    {prod.description && <p className="text-muted-foreground leading-relaxed">{prod.description}</p>}
                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                      {prod.price && (
                        <span className="text-muted-foreground">
                          Price: <strong className="text-foreground">{prod.price}</strong>
                        </span>
                      )}
                      {prod.promoPrice && (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          Offer: <strong>{prod.promoPrice}</strong>
                        </span>
                      )}
                    </div>
                    {prod.sellingPoints && (
                      <div className="text-[11px] text-foreground/85 bg-background p-2 rounded border border-border/50">
                        <span className="font-medium text-muted-foreground">Key USPs: </span>
                        {prod.sellingPoints}
                      </div>
                    )}
                    {prod.purchaseUrl && (
                      <a
                        href={prod.purchaseUrl.startsWith('http') ? prod.purchaseUrl : `https://${prod.purchaseUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1 font-medium"
                      >
                        Product Link <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Section D – Advertisements & Promotions */}
        <Collapsible
          open={expanded.ads}
          onOpenChange={() => toggleSection('ads')}
          className="rounded-xl border border-border/70 overflow-hidden"
        >
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3.5 bg-muted/30 hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2.5">
              <Megaphone className="w-4 h-4 text-primary" />
              <span className="font-semibold text-sm text-foreground">Advertisements & Promotions</span>
            </div>
            <ChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', expanded.ads && 'rotate-180')} />
          </CollapsibleTrigger>
          <CollapsibleContent className="p-4 border-t border-border/60 bg-background text-xs space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex justify-between p-2 rounded-lg bg-muted/20 border border-border/50">
                <span className="text-muted-foreground">Promotional Banner Required:</span>
                <span className="font-semibold">{ads.promotionalBannerRequired ? 'Yes' : 'No'}</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-muted/20 border border-border/50">
                <span className="text-muted-foreground">Advertisement Display Required:</span>
                <span className="font-semibold">{ads.adDisplayRequired ? 'Yes' : 'No'}</span>
              </div>
            </div>
            {ads.adTypes.length > 0 && (
              <div className="space-y-1">
                <span className="text-muted-foreground">Advertisement Types:</span>
                <div className="flex flex-wrap gap-1.5">
                  {ads.adTypes.map((t) => (
                    <Badge key={t} variant="secondary" className="text-[11px]">{t}</Badge>
                  ))}
                </div>
              </div>
            )}
            {(ads.discountCode || ads.offerStartDate || ads.offerEndDate) && (
              <div className="flex flex-wrap gap-3 p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70">
                {ads.discountCode && (
                  <span>
                    Discount Code: <strong className="font-mono text-foreground">{ads.discountCode}</strong>
                  </span>
                )}
                {(ads.offerStartDate || ads.offerEndDate) && (
                  <span>
                    Offer Window: <strong>{ads.offerStartDate || 'Now'} → {ads.offerEndDate || 'Open'}</strong>
                  </span>
                )}
              </div>
            )}
            {(ads.displayFrequency || ads.preferredDisplayTiming) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-muted-foreground">
                {ads.displayFrequency && <div>Frequency: <strong className="text-foreground">{ads.displayFrequency}</strong></div>}
                {ads.preferredDisplayTiming && <div>Timing: <strong className="text-foreground">{ads.preferredDisplayTiming}</strong></div>}
              </div>
            )}
            {ads.creativeFiles.length > 0 && (
              <div className="space-y-1">
                <span className="text-muted-foreground">Uploaded Ad Creatives:</span>
                <div className="flex flex-wrap gap-1.5">
                  {ads.creativeFiles.map((f, idx) => (
                    <Badge key={idx} variant="outline" className="text-[11px]">
                      {f.name} ({f.size})
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {ads.specialPromotionalInstructions && (
              <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50">
                <span className="text-muted-foreground block mb-0.5">Promotional Instructions:</span>
                <span className="text-foreground">{ads.specialPromotionalInstructions}</span>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Section E – Live Shopping & Audience Interaction */}
        {liveDetails.interactiveFeatures.length > 0 && (
          <Collapsible
            open={expanded.interactive}
            onOpenChange={() => toggleSection('interactive')}
            className="rounded-xl border border-border/70 overflow-hidden"
          >
            <CollapsibleTrigger className="flex items-center justify-between w-full p-3.5 bg-muted/30 hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="font-semibold text-sm text-foreground">
                  Live Shopping & Audience Interaction ({liveDetails.interactiveFeatures.length})
                </span>
              </div>
              <ChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', expanded.interactive && 'rotate-180')} />
            </CollapsibleTrigger>
            <CollapsibleContent className="p-4 border-t border-border/60 bg-background">
              <div className="flex flex-wrap gap-2">
                {liveDetails.interactiveFeatures.map((feat) => (
                  <Badge key={feat} variant="outline" className="bg-primary/5 border-primary/25 text-primary text-xs py-1 px-2.5">
                    {feat}
                  </Badge>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Section F – Campaign Brief & Guidelines */}
        <Collapsible
          open={expanded.brief}
          onOpenChange={() => toggleSection('brief')}
          className="rounded-xl border border-border/70 overflow-hidden"
        >
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3.5 bg-muted/30 hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-primary" />
              <span className="font-semibold text-sm text-foreground">Campaign Brief, Guidelines & Attachments</span>
            </div>
            <ChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', expanded.brief && 'rotate-180')} />
          </CollapsibleTrigger>
          <CollapsibleContent className="p-4 border-t border-border/60 bg-background text-xs space-y-3">
            {req.campaignBrief && (
              <div>
                <span className="font-semibold text-muted-foreground block mb-1">Campaign Brief</span>
                <p className="p-3 rounded-lg bg-muted/25 border border-border/50 text-foreground whitespace-pre-wrap leading-relaxed">
                  {req.campaignBrief}
                </p>
              </div>
            )}
            {req.keyTalkingPoints && (
              <div>
                <span className="font-semibold text-muted-foreground block mb-1">Key Talking Points</span>
                <p className="p-3 rounded-lg bg-muted/25 border border-border/50 text-foreground whitespace-pre-wrap">
                  {req.keyTalkingPoints}
                </p>
              </div>
            )}
            {req.brandGuidelines && (
              <div>
                <span className="font-semibold text-muted-foreground block mb-1">Brand Guidelines</span>
                <p className="p-3 rounded-lg bg-muted/25 border border-border/50 text-foreground whitespace-pre-wrap">
                  {req.brandGuidelines}
                </p>
              </div>
            )}
            {req.referenceVideos && (
              <div>
                <span className="font-semibold text-muted-foreground block mb-1">Reference Videos</span>
                <p className="text-foreground whitespace-pre-wrap">{req.referenceVideos}</p>
              </div>
            )}
            {req.additionalInstructions && (
              <div>
                <span className="font-semibold text-muted-foreground block mb-1">Additional Instructions</span>
                <p className="text-foreground whitespace-pre-wrap">{req.additionalInstructions}</p>
              </div>
            )}
            {req.attachments.length > 0 && (
              <div>
                <span className="font-semibold text-muted-foreground block mb-1.5">Attachments</span>
                <div className="flex flex-wrap gap-1.5">
                  {req.attachments.map((att, idx) => (
                    <Badge key={idx} variant="outline" className="text-[11px]">
                      {att.name} ({att.size})
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Pricing Breakdown (Included vs Additional Charges) */}
        <Collapsible
          open={expanded.pricing}
          onOpenChange={() => toggleSection('pricing')}
          className="rounded-xl border border-border/70 overflow-hidden"
        >
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3.5 bg-muted/30 hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2.5">
              <IndianRupee className="w-4 h-4 text-primary" />
              <span className="font-semibold text-sm text-foreground">
                Live Stream Pricing Breakdown ({formatINR(liveDetails.pricing.totalAmount)})
              </span>
            </div>
            <ChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', expanded.pricing && 'rotate-180')} />
          </CollapsibleTrigger>
          <CollapsibleContent className="p-4 border-t border-border/60 bg-background text-xs space-y-2">
            {liveDetails.pricing.lineItems.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between py-1 border-b border-border/40 last:border-0 gap-2">
                <div>
                  <span className="font-medium text-foreground">{item.label}</span>
                  {item.note && <span className="text-[11px] text-muted-foreground block">{item.note}</span>}
                </div>
                {item.included ? (
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                    Included
                  </Badge>
                ) : (
                  <span className="font-semibold text-foreground shrink-0">{formatINR(item.amount)}</span>
                )}
              </div>
            ))}
            <div className="pt-2 border-t border-border flex justify-between font-bold text-sm">
              <span>Total (incl. Platform Fee & GST)</span>
              <span className="text-primary">{formatINR(liveDetails.pricing.totalAmount)}</span>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
};
