import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart3, Lightbulb, ShieldCheck, Sparkles } from 'lucide-react';
import type { InfluencerAnalyticsDashboardData } from '@/types/influencerAnalytics';

interface InsightsSectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const InsightsSection: React.FC<InsightsSectionProps> = ({ data }) => {
  const { insights } = data;
  const hasAny = insights.observedFacts.length > 0 || insights.recommendations.length > 0;

  return (
    <div className="space-y-6">
      {/* Transparency Banner */}
      <Card className="border border-primary/20 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed text-foreground">
            <span className="font-semibold">Evidence-Based Insights Only:</span> Every item below is generated
            strictly from your real backend activity in the selected date range. We explicitly separate{' '}
            <span className="font-medium">Observed Data Facts</span> from{' '}
            <span className="font-medium">Actionable Recommendations</span> and never fabricate metrics or projections.
          </div>
        </CardContent>
      </Card>

      {!hasAny ? (
        <Card className="border border-border p-10 text-center space-y-2">
          <Sparkles className="h-9 w-9 text-muted-foreground/40 mx-auto" />
          <h3 className="text-sm font-semibold text-foreground">Not Enough Activity Yet</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            As businesses view your profile, send enquiries, and complete orders, real performance facts and tailored
            optimization recommendations will appear here automatically.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Panel 1: Observed Facts */}
          <Card className="border border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                <span>Observed Performance Facts</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Direct findings measured from your actual profile, orders, services, and outreach data.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {insights.observedFacts.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No observed performance highlights for the selected period yet.
                </p>
              ) : (
                insights.observedFacts.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="text-[10px] font-medium">
                        Observed Fact &bull; {item.category}
                      </Badge>
                      {item.metricBadge && (
                        <Badge variant="secondary" className="text-[10px] font-semibold">
                          {item.metricBadge}
                        </Badge>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-foreground">{item.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.detail}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Panel 2: Actionable Recommendations */}
          <Card className="border border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                <span>Actionable Recommendations</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Suggested next steps derived from conversion gaps, response speed, and service demand.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {insights.recommendations.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No specific optimization gaps detected in this period. Keep maintaining your response time and
                  delivery quality!
                </p>
              ) : (
                insights.recommendations.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-amber-200/70 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/15 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant="outline"
                        className="text-[10px] font-medium border-amber-300 text-amber-800 dark:text-amber-300"
                      >
                        Recommendation &bull; {item.category}
                      </Badge>
                      {item.metricBadge && (
                        <Badge variant="secondary" className="text-[10px] font-semibold">
                          {item.metricBadge}
                        </Badge>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-foreground">{item.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.detail}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default InsightsSection;
