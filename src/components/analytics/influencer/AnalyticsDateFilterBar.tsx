import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar, RefreshCw } from 'lucide-react';
import type { AnalyticsDatePreset, AnalyticsDateRange } from '@/types/influencerAnalytics';

interface AnalyticsDateFilterBarProps {
  dateRange: AnalyticsDateRange;
  customFrom: string;
  customTo: string;
  onPresetChange: (preset: AnalyticsDatePreset) => void;
  onCustomFromChange: (val: string) => void;
  onCustomToChange: (val: string) => void;
  onRefresh: () => void;
  isFetching?: boolean;
}

const PRESET_OPTIONS: { value: AnalyticsDatePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'last_7_days', label: 'Last 7 Days' },
  { value: 'last_30_days', label: 'Last 30 Days' },
  { value: 'last_3_months', label: 'Last 3 Months' },
  { value: 'last_6_months', label: 'Last 6 Months' },
  { value: 'this_year', label: 'This Year' },
  { value: 'custom', label: 'Custom Date Range' },
];

const AnalyticsDateFilterBar: React.FC<AnalyticsDateFilterBarProps> = ({
  dateRange,
  customFrom,
  customTo,
  onPresetChange,
  onCustomFromChange,
  onCustomToChange,
  onRefresh,
  isFetching,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-2">
        <Select
          value={dateRange.preset}
          onValueChange={(v) => onPresetChange(v as AnalyticsDatePreset)}
        >
          <SelectTrigger className="w-[180px] h-9 text-xs bg-card">
            <Calendar className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRESET_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="text-xs">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {dateRange.preset === 'custom' && (
        <div className="flex items-center gap-1.5">
          <Input
            type="date"
            value={customFrom}
            onChange={(e) => onCustomFromChange(e.target.value)}
            className="h-9 text-xs w-[140px] bg-card"
            aria-label="Start date"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="date"
            value={customTo}
            onChange={(e) => onCustomToChange(e.target.value)}
            className="h-9 text-xs w-[140px] bg-card"
            aria-label="End date"
          />
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRefresh}
        disabled={isFetching}
        className="h-9 text-xs gap-1.5 bg-card"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        <span className="hidden sm:inline">Refresh</span>
      </Button>
    </div>
  );
};

export default AnalyticsDateFilterBar;
