import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { ArrowDownRight, ArrowUpRight, Info, Minus } from 'lucide-react';
import type { KpiDelta } from '@/types/influencerAnalytics';
import { cn } from '@/lib/utils';

interface KpiStatCardProps {
  title: string;
  formattedValue: string;
  delta?: KpiDelta;
  tooltip: string;
  showSparkline?: boolean;
  subtitle?: string;
}

const KpiStatCard: React.FC<KpiStatCardProps> = ({
  title,
  formattedValue,
  delta,
  tooltip,
  showSparkline = true,
  subtitle,
}) => {
  const trendColor =
    delta?.trend === 'up'
      ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
      : delta?.trend === 'down'
        ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/40'
        : 'text-muted-foreground bg-muted/60';

  const sparkColor =
    delta?.trend === 'down' ? '#e11d48' : delta?.trend === 'up' ? '#10b981' : 'hsl(var(--primary))';

  return (
    <Card className="border border-border bg-card shadow-2xs hover:border-primary/30 transition-colors">
      <CardContent className="p-4 flex flex-col justify-between gap-2.5 h-full">
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground leading-tight">{title}</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={`How ${title} is calculated`}
                className="text-muted-foreground/70 hover:text-foreground transition-colors shrink-0"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs text-xs leading-relaxed">
              {tooltip}
            </TooltipContent>
          </Tooltip>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
              {formattedValue}
            </p>
            {subtitle && <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{subtitle}</p>}
          </div>

          {showSparkline && delta && delta.sparkline.some((p) => p.value > 0) && (
            <div className="w-16 h-9 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={delta.sparkline} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke={sparkColor}
                    strokeWidth={1.75}
                    fill={sparkColor}
                    fillOpacity={0.14}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {delta && (
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className={cn('inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-medium', trendColor)}>
              {delta.trend === 'up' ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : delta.trend === 'down' ? (
                <ArrowDownRight className="h-3 w-3" />
              ) : (
                <Minus className="h-3 w-3" />
              )}
              {delta.changePercent !== null ? `${delta.changePercent > 0 ? '+' : ''}${delta.changePercent}%` : '0%'}
            </span>
            <span className="text-muted-foreground truncate">vs previous period</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default KpiStatCard;
