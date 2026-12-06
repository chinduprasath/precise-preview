import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BadgeIndianRupee,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  MessageSquare,
  Settings,
  ThumbsUp,
  X,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/useMarketplace';

interface NotificationPreferences {
  campaign_applications: boolean;
  application_decisions: boolean;
  campaign_approvals: boolean;
  new_campaign_alerts: boolean;
}

const DEFAULT_PREFS: NotificationPreferences = {
  campaign_applications: true,
  application_decisions: true,
  campaign_approvals: true,
  new_campaign_alerts: true,
};

const NotificationsPage = () => {
  const navigate = useNavigate();
  const { data: notifications = [], isLoading } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const deleteNotif = useDeleteNotification();

  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_PREFS);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    const loadPrefs = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const { data } = await supabase
        .from('user_profiles')
        .select('settings')
        .eq('id', session.user.id)
        .maybeSingle();
      const saved = (data?.settings as any)?.notification_preferences;
      if (saved && typeof saved === 'object') {
        setPrefs({ ...DEFAULT_PREFS, ...saved });
      }
    };
    loadPrefs();
  }, []);

  const handleSavePrefs = async (next: NotificationPreferences) => {
    setPrefs(next);
    setSavingPrefs(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const { data: existing } = await supabase
        .from('user_profiles')
        .select('settings')
        .eq('id', session.user.id)
        .maybeSingle();
      const mergedSettings = {
        ...((existing?.settings && typeof existing.settings === 'object' ? existing.settings : {}) as Record<string, any>),
        notification_preferences: next,
      };
      const { error } = await supabase
        .from('user_profiles')
        .update({ settings: mergedSettings as any })
        .eq('id', session.user.id);
      if (error) throw error;
      toast({ title: 'Preferences Saved', description: 'Notification preferences updated.' });
    } catch (err: any) {
      toast({ title: 'Could not save preferences', description: err.message, variant: 'destructive' });
    } finally {
      setSavingPrefs(false);
    }
  };

  const getNotificationIcon = (type: string) => {
    if (type.includes('accepted') || type.includes('approved')) {
      return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
    }
    if (type.includes('campaign') || type.includes('application')) {
      return <Megaphone className="h-5 w-5 text-primary" />;
    }
    switch (type) {
      case 'message':
        return <MessageSquare className="h-5 w-5 text-blue-500" />;
      case 'payment':
        return <BadgeIndianRupee className="h-5 w-5 text-green-500" />;
      case 'request':
        return <ThumbsUp className="h-5 w-5 text-purple-500" />;
      case 'schedule':
        return <Calendar className="h-5 w-5 text-orange-500" />;
      default:
        return <Bell className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const handleOpenRelated = (notif: (typeof notifications)[number]) => {
    if (!notif.is_read) {
      markRead.mutate(notif.id);
    }
    const userType = localStorage.getItem('userType');
    if (notif.related_campaign_id) {
      if (userType === 'business') {
        if (notif.type === 'campaign_application') {
          navigate(`/business/campaigns/${notif.related_campaign_id}/applications`);
        } else {
          navigate(`/business/campaigns/${notif.related_campaign_id}`);
        }
      } else {
        navigate(`/discover/campaigns/${notif.related_campaign_id}`);
      }
    }
  };

  const unreadNotifications = notifications.filter((n) => !n.is_read);

  const renderList = (items: typeof notifications, emptyLabel: string) => {
    if (isLoading) {
      return (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      );
    }
    if (items.length === 0) {
      return (
        <Card className="p-10 text-center space-y-2">
          <Bell className="h-10 w-10 text-muted-foreground/40 mx-auto" />
          <p className="font-medium text-foreground">{emptyLabel}</p>
          <p className="text-xs text-muted-foreground">
            Real-time marketplace alerts for campaign applications, decisions, and approvals will appear here.
          </p>
        </Card>
      );
    }

    return (
      <div className="space-y-3">
        {items.map((n) => (
          <Card
            key={n.id}
            className={cn(
              'border border-border transition-colors',
              !n.is_read && 'bg-primary/5 border-primary/30'
            )}
          >
            <CardContent className="p-4 flex items-start gap-3">
              <div className="mt-0.5 shrink-0">{getNotificationIcon(n.type)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={cn('text-sm font-semibold text-foreground', !n.is_read && 'text-primary')}>
                    {n.title}
                  </p>
                  <span className="text-[11px] text-muted-foreground shrink-0">
                    {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">{n.message}</p>
                <div className="flex items-center gap-2 mt-2.5">
                  {n.related_campaign_id && (
                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => handleOpenRelated(n)}>
                      <ExternalLink className="h-3 w-3" />
                      Open Campaign
                    </Button>
                  )}
                  {!n.is_read && (
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => markRead.mutate(n.id)}>
                      <Check className="h-3 w-3" />
                      Mark read
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-muted-foreground hover:text-destructive ml-auto"
                    onClick={() => deleteNotif.mutate(n.id)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-foreground">Notifications</h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Stay updated on campaign applications, selections, and marketplace approvals.
                </p>
              </div>
              {unreadNotifications.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={markAllRead.isPending}
                  onClick={() => markAllRead.mutate()}
                  className="gap-1.5"
                >
                  <Check className="h-4 w-4" />
                  Mark all as read
                </Button>
              )}
            </div>

            <Tabs defaultValue="all" className="space-y-4">
              <TabsList>
                <TabsTrigger value="all">All ({notifications.length})</TabsTrigger>
                <TabsTrigger value="unread">Unread ({unreadNotifications.length})</TabsTrigger>
                <TabsTrigger value="preferences" className="gap-1.5">
                  <Settings className="h-3.5 w-3.5" />
                  Preferences
                </TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="mt-0">
                {renderList(notifications, 'No notifications yet')}
              </TabsContent>

              <TabsContent value="unread" className="mt-0">
                {renderList(unreadNotifications, 'All caught up — no unread notifications')}
              </TabsContent>

              <TabsContent value="preferences" className="mt-0">
                <Card className="border border-border">
                  <CardHeader>
                    <CardTitle className="text-base">Notification Preferences</CardTitle>
                    <CardDescription className="text-xs">
                      Choose which marketplace events trigger notifications for your account.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {[
                      {
                        key: 'campaign_applications' as const,
                        label: 'New campaign applications (Business)',
                        desc: 'Receive an alert whenever a creator applies to your campaign.',
                      },
                      {
                        key: 'application_decisions' as const,
                        label: 'Application status updates (Creator)',
                        desc: 'Receive alerts when shortlisted, accepted, or reviewed by a brand.',
                      },
                      {
                        key: 'campaign_approvals' as const,
                        label: 'Brand & Campaign approval decisions',
                        desc: 'Receive alerts when administrators approve or request changes.',
                      },
                      {
                        key: 'new_campaign_alerts' as const,
                        label: 'Instant matching campaign alerts',
                        desc: 'Receive notifications for newly published campaigns matching your categories.',
                      },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between gap-4 py-1">
                        <div>
                          <Label htmlFor={`pref-${item.key}`} className="text-sm font-medium">
                            {item.label}
                          </Label>
                          <p className="text-xs text-muted-foreground">{item.desc}</p>
                        </div>
                        <Switch
                          id={`pref-${item.key}`}
                          disabled={savingPrefs}
                          checked={prefs[item.key]}
                          onCheckedChange={(checked) => handleSavePrefs({ ...prefs, [item.key]: checked })}
                        />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default NotificationsPage;
