import React from 'react';
import { Badge } from '@/components/ui/badge';
import { formatINR } from '@/types/marketplace';
import type { LiveStreamSummarySnapshot } from './LiveStreamOrderTab';

interface LiveStreamOrderSummaryProps {
  summary: LiveStreamSummarySnapshot;
}

const LiveStreamOrderSummary: React.FC<LiveStreamOrderSummaryProps> = ({ summary }) => {
  const { pricing } = summary;

  return (
    <div className="space-y-4 text-xs">
      {/* Core Order Configuration */}
      <div className="space-y-2 pb-3 border-b border-border">
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Selected Influencer</span>
          <span className="font-semibold text-foreground text-right">{summary.influencerName}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Live Service</span>
          <span className="font-semibold text-foreground text-right">{summary.service.serviceName}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Streaming Platform</span>
          <span className="font-medium text-foreground text-right">{summary.streamingPlatform}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Live Format</span>
          <span className="font-medium text-foreground text-right">{summary.streamingFormat}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Session Duration</span>
          <span className="font-medium text-foreground text-right">{summary.durationMinutes} Minutes</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Preferred Date &amp; Time</span>
          <span className="font-medium text-foreground text-right">
            {summary.preferredDate || 'Not set'} {summary.preferredStartTime ? `• ${summary.preferredStartTime}` : ''}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Participants</span>
          <span className="font-medium text-foreground">{summary.participantCount}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Products to Promote</span>
          <span className="font-medium text-foreground">{summary.productCount}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Advertisements</span>
          <span className="font-medium text-foreground text-right max-w-[190px] truncate">{summary.adSummary}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Interactive Features</span>
          <span className="font-medium text-foreground">{summary.interactiveCount} selected</span>
        </div>
      </div>

      {/* Included vs. Additional Charges Breakdown */}
      <div className="space-y-2 pb-3 border-b border-border">
        <p className="font-semibold text-foreground">Price Breakdown (Included vs. Additional)</p>
        {pricing.lineItems.map((item, idx) => (
          <div key={idx} className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-foreground">{item.label}</span>
                {item.included ? (
                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-emerald-50 text-emerald-700 border-emerald-200">
                    Included
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-amber-50 text-amber-700 border-amber-200">
                    Additional
                  </Badge>
                )}
              </div>
              {item.note && <p className="text-[10px] text-muted-foreground">{item.note}</p>}
            </div>
            <span className="font-semibold text-foreground shrink-0 tabular-nums">
              {item.amount > 0 ? formatINR(item.amount) : '₹0'}
            </span>
          </div>
        ))}
      </div>

      {/* Totals */}
      <div className="space-y-1.5">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Influencer Service Price</span>
          <span className="font-medium tabular-nums">{formatINR(pricing.baseServicePrice)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Additional Charges</span>
          <span className="font-medium tabular-nums">{formatINR(pricing.additionalChargesTotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Platform Fee</span>
          <span className="font-medium tabular-nums">{formatINR(pricing.platformFee)}</span>
        </div>
        {pricing.couponDiscount > 0 && (
          <div className="flex justify-between text-emerald-600">
            <span>Coupon Discount</span>
            <span className="font-semibold tabular-nums">-{formatINR(pricing.couponDiscount)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-muted-foreground">GST (18%)</span>
          <span className="font-medium tabular-nums">{formatINR(pricing.gst)}</span>
        </div>
        <div className="flex justify-between items-center pt-2.5 mt-2 border-t border-border text-sm font-bold text-foreground">
          <span>Total Order Amount</span>
          <span className="text-primary text-base tabular-nums">{formatINR(pricing.totalAmount)}</span>
        </div>
      </div>

      <p className="text-[10px] text-muted-foreground leading-relaxed pt-1">
        Status on submission: <strong>Pending Influencer Acceptance</strong>. Influencer shares the official Live Stream URL after accepting.
      </p>
    </div>
  );
};

export default LiveStreamOrderSummary;
