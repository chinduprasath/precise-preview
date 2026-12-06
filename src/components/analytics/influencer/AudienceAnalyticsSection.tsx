import React from 'react';
import { format } from 'date-fns';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Instagram, Youtube, Facebook, Twitter, Users, ShieldCheck, Info } from 'lucide-react';
import type { InfluencerAnalyticsDashboardData } from '@/types/influencerAnalytics';

interface AudienceAnalyticsSectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const SOURCE_LABELS: Record<string, { label: string; cls: string }> = {
  api: { label: 'API-Sourced', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  verified: { label: 'Verified', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  manual: { label: 'Creator-Entered', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  estimated: { label: 'Estimated', cls: 'bg-muted text-muted-foreground' },
};

const PIE_COLORS = ['#4f46e5', '#ec4899', '#10b981', '#f59e0b'];

const PlatformIcon: React.FC<{ platform: string }> = ({ platform }) => {
  const p = platform.toLowerCase();
  if (p.includes('insta')) return <Instagram className="h-4 w-4 text-pink-600" />;
  if (p.includes('you')) return <Youtube className="h-4 w-4 text-red-600" />;
  if (p.includes('face')) return <Facebook className="h-4 w-4 text-blue-600" />;
  return <Twitter className="h-4 w-4 text-sky-500" />;
};

const AudienceAnalyticsSection: React.FC<AudienceAnalyticsSectionProps> = ({ data }) => {
  const navigate = useNavigate();
  const { audience } = data;

  if (audience.accounts.length === 0) {
    return (
      <Card className="border border-border p-10 text-center space-y-3">
        <Users className="h-10 w-10 text-muted-foreground/40 mx-auto" />
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="font-semibold text-foreground">No Connected Social Accounts or Verified Snapshots</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Audience metrics, follower growth, and demographics are displayed strictly from authorized platform APIs or
            verified creator-provided snapshots — never fabricated. Connect your social accounts in Settings to begin
            syncing.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => navigate('/account/settings')}>
          Connect Social Accounts
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Transparency Banner */}
      <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
        <Info className="h-4 w-4 text-primary shrink-0" />
        <span>
          Every social metric below is explicitly labelled with its provenance (API-Sourced, Verified, Creator-Entered,
          or Estimated). Missing metrics remain blank rather than simulated.
        </span>
      </div>

      {/* Connected Social Account Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {audience.accounts.map((acc) => {
          const src = SOURCE_LABELS[acc.data_source] || SOURCE_LABELS.manual;
          return (
            <Card key={acc.id} className="border border-border">
              <CardHeader className="pb-3 flex flex-row items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center">
                    <PlatformIcon platform={acc.platform} />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-semibold capitalize">{acc.platform}</CardTitle>
                    <CardDescription className="text-xs">@{acc.account_name.replace(/^@/, '')}</CardDescription>
                  </div>
                </div>
                <Badge variant="outline" className={`text-[10px] gap-1 ${src.cls}`}>
                  {acc.data_source === 'api' || acc.data_source === 'verified' ? (
                    <ShieldCheck className="h-3 w-3" />
                  ) : null}
                  {src.label}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-md bg-muted/40 p-2.5">
                    <span className="text-muted-foreground block">Followers</span>
                    <span className="text-base font-bold text-foreground">
                      {acc.followers_count.toLocaleString()}
                    </span>
                  </div>
                  <div className="rounded-md bg-muted/40 p-2.5">
                    <span className="text-muted-foreground block">Follower Growth</span>
                    <span className={`text-base font-bold ${acc.follower_growth >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {acc.follower_growth >= 0 ? '+' : ''}
                      {acc.follower_growth.toLocaleString()}
                    </span>
                  </div>
                  <div className="rounded-md bg-muted/40 p-2.5">
                    <span className="text-muted-foreground block">Engagement Rate</span>
                    <span className="text-sm font-semibold text-foreground">
                      {acc.engagement_rate != null ? `${acc.engagement_rate}%` : '—'}
                    </span>
                  </div>
                  <div className="rounded-md bg-muted/40 p-2.5">
                    <span className="text-muted-foreground block">Avg. Views</span>
                    <span className="text-sm font-semibold text-foreground">
                      {acc.avg_views != null ? acc.avg_views.toLocaleString() : '—'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1 pt-2 border-t border-border/60 text-[11px] text-muted-foreground">
                  <div>Likes: <strong className="text-foreground">{acc.avg_likes?.toLocaleString() ?? '—'}</strong></div>
                  <div>Comments: <strong className="text-foreground">{acc.avg_comments?.toLocaleString() ?? '—'}</strong></div>
                  <div>Reach: <strong className="text-foreground">{acc.avg_reach?.toLocaleString() ?? '—'}</strong></div>
                </div>
                {acc.video_completion_rate != null && (
                  <p className="text-[11px] text-muted-foreground">
                    Video Completion Rate: <strong className="text-foreground">{acc.video_completion_rate}%</strong>
                  </p>
                )}
                <p className="text-[11px] text-muted-foreground pt-1">
                  Last synced: {format(new Date(acc.synced_at), 'dd MMM yyyy, HH:mm')}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Cross-Account Comparison */}
      {audience.accounts.length > 1 && (
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Connected Account Comparison</CardTitle>
            <CardDescription className="text-xs">Followers across connected social accounts</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={audience.accounts}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="platform" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="followers_count" name="Followers" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Audience Demographics (only shown when available from synced snapshots) */}
      {(audience.genderDistribution.length > 0 ||
        audience.ageGroups.length > 0 ||
        audience.topCountries.length > 0 ||
        audience.topCities.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {audience.genderDistribution.length > 0 && (
            <Card className="border border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Audience Gender Distribution</CardTitle>
              </CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={audience.genderDistribution} dataKey="value" nameKey="label" innerRadius={45} outerRadius={75}>
                      {audience.genderDistribution.map((g, idx) => (
                        <Cell key={g.label} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: any) => `${val}%`} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {audience.ageGroups.length > 0 && (
            <Card className="border border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Audience Age Groups</CardTitle>
              </CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={audience.ageGroups}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: any) => `${val}%`} />
                    <Bar dataKey="value" name="Share %" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {(audience.topCountries.length > 0 || audience.topCities.length > 0) && (
            <Card className="lg:col-span-2 border border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Audience Locations &amp; Interests</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-foreground mb-2">Top Countries</p>
                  {audience.topCountries.map((c) => (
                    <div key={c.name} className="flex justify-between py-1 border-b border-border/50">
                      <span>{c.name}</span>
                      <span className="font-semibold">{c.percentage}%</span>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="font-semibold text-foreground mb-2">Top Cities</p>
                  {audience.topCities.map((c) => (
                    <div key={c.name} className="flex justify-between py-1 border-b border-border/50">
                      <span>{c.name}</span>
                      <span className="font-semibold">{c.percentage}%</span>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="font-semibold text-foreground mb-2">Audience Interests</p>
                  <div className="flex flex-wrap gap-1.5">
                    {audience.interests.map((i) => (
                      <Badge key={i.name} variant="secondary">
                        {i.name} ({i.percentage}%)
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default AudienceAnalyticsSection;
