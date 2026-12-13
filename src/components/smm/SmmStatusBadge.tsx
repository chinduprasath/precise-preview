import React from 'react';
import { Badge } from '@/components/ui/badge';
import { SMM_STATUS_META, type SmmRequestStatus } from '@/types/smm';
import { cn } from '@/lib/utils';

interface SmmStatusBadgeProps {
  status: SmmRequestStatus;
  className?: string;
}

export const SmmStatusBadge: React.FC<SmmStatusBadgeProps> = ({ status, className }) => {
  const meta = SMM_STATUS_META[status] || SMM_STATUS_META.submitted;
  return (
    <Badge variant="outline" className={cn('text-[11px] font-semibold px-2.5 py-0.5', meta.badgeClass, className)}>
      {meta.label}
    </Badge>
  );
};

export default SmmStatusBadge;
