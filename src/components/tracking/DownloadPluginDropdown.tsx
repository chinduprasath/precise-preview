import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  ChevronDown,
  Code2,
  Download,
  Globe,
  ShoppingBag,
  Webhook,
  ArrowRight,
} from 'lucide-react';
import {
  TRACKING_INTEGRATIONS,
  TrackingIntegrationType,
} from '@/types/websiteTracking';
import { cn } from '@/lib/utils';

export const IntegrationIcon: React.FC<{
  type: TrackingIntegrationType;
  className?: string;
}> = ({ type, className = 'w-5 h-5' }) => {
  switch (type) {
    case 'javascript_sdk':
      return <Code2 className={cn(className, 'text-amber-600')} />;
    case 'wordpress':
      return <Globe className={cn(className, 'text-blue-600')} />;
    case 'shopify':
      return <ShoppingBag className={cn(className, 'text-emerald-600')} />;
    case 'api':
      return <Webhook className={cn(className, 'text-indigo-600')} />;
  }
};

export const getIntegrationIconBg = (type: TrackingIntegrationType): string => {
  switch (type) {
    case 'javascript_sdk':
      return 'bg-amber-50 border-amber-200/70 dark:bg-amber-950/30 dark:border-amber-900/50';
    case 'wordpress':
      return 'bg-blue-50 border-blue-200/70 dark:bg-blue-950/30 dark:border-blue-900/50';
    case 'shopify':
      return 'bg-emerald-50 border-emerald-200/70 dark:bg-emerald-950/30 dark:border-emerald-900/50';
    case 'api':
      return 'bg-indigo-50 border-indigo-200/70 dark:bg-indigo-950/30 dark:border-indigo-900/50';
  }
};

interface DownloadPluginDropdownProps {
  onSelectIntegration: (integration: TrackingIntegrationType) => void;
  selectedIntegration?: TrackingIntegrationType;
  buttonLabel?: string;
  align?: 'start' | 'center' | 'end';
  className?: string;
}

export const DownloadPluginDropdown: React.FC<DownloadPluginDropdownProps> = ({
  onSelectIntegration,
  selectedIntegration,
  buttonLabel = 'Download Plugin',
  align = 'end',
  className,
}) => {
  const [open, setOpen] = useState(false);

  const handleChoose = (id: TrackingIntegrationType) => {
    setOpen(false);
    onSelectIntegration(id);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          className={cn(
            'gap-2 font-semibold shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground',
            className
          )}
        >
          <Download className="w-4 h-4" />
          <span>{buttonLabel}</span>
          <ChevronDown
            className={cn(
              'w-4 h-4 opacity-80 transition-transform duration-200',
              open && 'rotate-180'
            )}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={8}
        className="w-[calc(100vw-2rem)] sm:w-[440px] p-2 rounded-xl border border-border shadow-lg bg-popover"
      >
        <div className="px-2.5 py-2 border-b border-border/60 mb-1.5">
          <p className="text-xs font-semibold text-foreground">
            Choose Website Tracking Integration
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Select your platform to open the guided installation &amp; verification wizard.
          </p>
        </div>

        <div className="space-y-1">
          {TRACKING_INTEGRATIONS.map((integration) => {
            const isCurrent = selectedIntegration === integration.id;
            return (
              <button
                key={integration.id}
                type="button"
                onClick={() => handleChoose(integration.id)}
                className={cn(
                  'w-full text-left p-2.5 rounded-lg border transition-all flex items-start gap-3 group',
                  isCurrent
                    ? 'border-primary/40 bg-primary/5'
                    : 'border-transparent hover:border-border hover:bg-muted/50'
                )}
              >
                <div
                  className={cn(
                    'w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 mt-0.5',
                    getIntegrationIconBg(integration.id)
                  )}
                >
                  <IntegrationIcon type={integration.id} className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                      {integration.name}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-[10px] font-medium px-2 py-0 h-5 shrink-0"
                    >
                      {integration.installMethod}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                    {integration.shortDescription}
                  </p>
                  <div className="flex items-center justify-between mt-1.5 text-[11px] text-muted-foreground">
                    <span>
                      {integration.version} • Est. {integration.estimatedSetupTime}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-primary font-medium opacity-80 group-hover:opacity-100">
                      Setup <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
};
