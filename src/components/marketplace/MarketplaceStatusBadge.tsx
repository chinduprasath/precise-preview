import React from 'react';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Clock, PauseCircle, Archive, XCircle, FileEdit, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export const VerifiedBrandBadge: React.FC<{ verified?: boolean; className?: string }> = ({
  verified,
  className,
}) => {
  if (!verified) return null;
  return (
    <Badge
      variant="secondary"
      className={cn(
        'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 gap-1 font-medium text-[11px]',
        className
      )}
    >
      <CheckCircle2 className="h-3 w-3" />
      Verified
    </Badge>
  );
};

export const CampaignStatusBadge: React.FC<{ status: string; className?: string }> = ({
  status,
  className,
}) => {
  const map: Record<string, { label: string; style: string; icon: React.ReactNode }> = {
    draft: {
      label: 'Draft',
      style: 'bg-muted text-muted-foreground border-border',
      icon: <FileEdit className="h-3 w-3" />,
    },
    pending_approval: {
      label: 'Pending Approval',
      style: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300',
      icon: <Clock className="h-3 w-3" />,
    },
    active: {
      label: 'Active',
      style: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
    paused: {
      label: 'Paused',
      style: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300',
      icon: <PauseCircle className="h-3 w-3" />,
    },
    completed: {
      label: 'Completed',
      style: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300',
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
    rejected: {
      label: 'Rejected',
      style: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300',
      icon: <XCircle className="h-3 w-3" />,
    },
    archived: {
      label: 'Archived',
      style: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-400',
      icon: <Archive className="h-3 w-3" />,
    },
  };

  const info = map[status] || {
    label: status.replace(/_/g, ' '),
    style: 'bg-muted text-muted-foreground border-border',
    icon: null,
  };

  return (
    <Badge variant="outline" className={cn('gap-1 font-medium capitalize text-xs', info.style, className)}>
      {info.icon}
      {info.label}
    </Badge>
  );
};

export const ApplicationStatusBadge: React.FC<{ status: string; className?: string }> = ({
  status,
  className,
}) => {
  const map: Record<string, { label: string; style: string }> = {
    applied: {
      label: 'Applied',
      style: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300',
    },
    under_review: {
      label: 'Under Review',
      style: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300',
    },
    shortlisted: {
      label: 'Shortlisted',
      style: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300',
    },
    accepted: {
      label: 'Accepted',
      style: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
    },
    rejected: {
      label: 'Rejected',
      style: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300',
    },
    withdrawn: {
      label: 'Withdrawn',
      style: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-400',
    },
  };

  const info = map[status] || { label: status, style: 'bg-muted text-muted-foreground' };

  return (
    <Badge variant="outline" className={cn('font-medium capitalize text-xs', info.style, className)}>
      {info.label}
    </Badge>
  );
};

export const MatchScoreBadge: React.FC<{ score?: number; enabled?: boolean }> = ({ score, enabled }) => {
  if (!enabled || !score || score <= 0) return null;
  return (
    <Badge
      variant="secondary"
      className="bg-primary/10 text-primary border border-primary/20 gap-1 text-[11px] font-semibold"
    >
      <Sparkles className="h-3 w-3" />
      {score}% Match
    </Badge>
  );
};
