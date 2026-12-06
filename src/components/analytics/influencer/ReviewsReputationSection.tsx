import React from 'react';
import { format } from 'date-fns';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, Star, ThumbsUp, AlertTriangle, Repeat, MessageSquare } from 'lucide-react';
import type { InfluencerAnalyticsDashboardData } from '@/types/influencerAnalytics';

interface ReviewsReputationSectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const STAR_LEVELS: Array<5 | 4 | 3 | 2 | 1> = [5, 4, 3, 2, 1];

const ReviewsReputationSection: React.FC<ReviewsReputationSectionProps> = ({ data }) => {
  const { reviews } = data;

  return (
    <div className="space-y-6">
      {/* 4 Summary Reputation KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="border border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Average Rating</p>
              <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
            </div>
            <p className="text-2xl font-bold text-foreground mt-1.5">
              {reviews.totalReviews > 0 ? reviews.averageRating.toFixed(2) : '—'}
              {reviews.totalReviews > 0 && (
                <span className="text-xs font-normal text-muted-foreground ml-1">/ 5.0</span>
              )}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              From {reviews.totalReviews} verified {reviews.totalReviews === 1 ? 'review' : 'reviews'}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Total Verified Reviews</p>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-foreground mt-1.5">{reviews.totalReviews}</p>
            <p className="text-[11px] text-muted-foreground mt-1">Completed collaborations only</p>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Positive Reviews (4–5★)</p>
              <ThumbsUp className="h-4 w-4 text-primary" />
            </div>
            <p className="text-2xl font-bold text-foreground mt-1.5">
              {reviews.totalReviews > 0 ? `${reviews.positivePercentage}%` : '—'}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">4★ &amp; 5★ share of verified reviews</p>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Repeat Business Rate</p>
              <Repeat className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="text-2xl font-bold text-foreground mt-1.5">
              {reviews.repeatBusinessPercentage}%
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">Businesses with 2+ orders</p>
          </CardContent>
        </Card>
      </div>

      {/* Star Breakdown & Monthly Rating Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Rating Distribution</CardTitle>
            <CardDescription className="text-xs">
              Breakdown of verified collaboration ratings from 5 stars to 1 star.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {STAR_LEVELS.map((star) => {
              const count = reviews.starCounts[star] || 0;
              const pct = reviews.totalReviews > 0 ? Math.round((count / reviews.totalReviews) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-xs">
                  <div className="flex items-center gap-1 w-14 shrink-0 font-medium text-foreground">
                    <span>{star}</span>
                    <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
                  </div>
                  <Progress value={pct} className="h-2.5 flex-1" />
                  <span className="w-16 text-right text-muted-foreground tabular-nums">
                    {count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Rating Trend Over Time</CardTitle>
            <CardDescription className="text-xs">
              Monthly average rating based on verified business reviews.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {reviews.ratingTrends.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-xs text-muted-foreground">
                No rating history recorded in this date range.
              </div>
            ) : (
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={reviews.ratingTrends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(value: number, name: string) =>
                        name === 'avgRating' ? [`${value} ★`, 'Avg Rating'] : [value, 'Reviews']
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="avgRating"
                      name="avgRating"
                      stroke="#f59e0b"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Feedback Themes (Positive & Improvement Tags) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ThumbsUp className="h-4 w-4 text-emerald-600" />
              <span>Most Common Positive Feedback</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Strengths frequently tagged by business clients.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {reviews.topPositivePoints.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Positive feedback tags will appear once verified reviews include tags.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {reviews.topPositivePoints.map((item) => (
                  <Badge
                    key={item.tag}
                    variant="outline"
                    className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800 px-2.5 py-1 text-xs"
                  >
                    {item.tag} <span className="ml-1.5 font-semibold">({item.count})</span>
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>Reported Improvement Areas</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Constructive improvement notes tagged in client reviews.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {reviews.improvementAreas.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No improvement tags reported in the selected period.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {reviews.improvementAreas.map((item) => (
                  <Badge
                    key={item.tag}
                    variant="outline"
                    className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800 px-2.5 py-1 text-xs"
                  >
                    {item.tag} <span className="ml-1.5 font-semibold">({item.count})</span>
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Verified Reviews List */}
      <Card className="border border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recent Verified Business Reviews</CardTitle>
          <CardDescription className="text-xs">
            Only verified reviews tied to completed collaborations are displayed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {reviews.recentReviews.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <MessageSquare className="h-9 w-9 text-muted-foreground/40 mx-auto" />
              <p className="text-sm font-medium text-foreground">No Verified Reviews Yet</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Reviews from businesses appear here automatically after completed service orders or campaign
                collaborations are rated.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {reviews.recentReviews.map((review) => (
                <div key={review.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">{review.business_name}</span>
                      <Badge
                        variant="outline"
                        className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300"
                      >
                        Verified Collaboration
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < review.rating
                                ? 'text-amber-500 fill-amber-400'
                                : 'text-muted-foreground/30'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {format(new Date(review.created_at), 'dd MMM yyyy')}
                      </span>
                    </div>
                  </div>
                  {review.review_text && (
                    <p className="text-xs text-muted-foreground leading-relaxed">{review.review_text}</p>
                  )}
                  {(review.positive_tags.length > 0 || review.improvement_tags.length > 0) && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {review.positive_tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-[10px]">
                          + {tag}
                        </Badge>
                      ))}
                      {review.improvement_tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-[10px] text-amber-700 border-amber-300">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ReviewsReputationSection;
