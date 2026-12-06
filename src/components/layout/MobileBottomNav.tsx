import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Inbox,
  LayoutDashboard,
  Megaphone,
  ShoppingCart,
  User,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const userType = typeof window !== 'undefined' ? localStorage.getItem('userType') || 'business' : 'business';

  if (userType === 'admin') return null;

  const items =
    userType === 'influencer'
      ? [
          { label: 'Home', href: '/dashboard/influencer', icon: LayoutDashboard },
          { label: 'Brands', href: '/brand-marketplace', icon: Building2 },
          { label: 'Campaigns', href: '/campaign-marketplace', icon: Megaphone },
          { label: 'Requests', href: '/requests', icon: Inbox },
          { label: 'Profile', href: '/account/influencer', icon: User },
        ]
      : [
          { label: 'Home', href: '/dashboard/business', icon: LayoutDashboard },
          { label: 'Campaigns', href: '/business/campaigns', icon: Megaphone },
          { label: 'Creators', href: '/influencers', icon: Users },
          { label: 'Orders', href: '/business/orders', icon: ShoppingCart },
          { label: 'Profile', href: '/account/business', icon: Briefcase },
        ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur md:hidden"
    >
      <div className="grid grid-cols-5 h-16">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            location.pathname === item.href ||
            (item.href !== '/' && location.pathname.startsWith(`${item.href}/`)) ||
            (item.href === '/brand-marketplace' && location.pathname.startsWith('/discover/brands/')) ||
            (item.href === '/campaign-marketplace' && location.pathname.startsWith('/discover/campaigns/'));
          return (
            <button
              key={item.href}
              type="button"
              onClick={() => navigate(item.href)}
              className={cn(
                'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className={cn('h-5 w-5', isActive && 'stroke-[2.25]')} />
              <span className="truncate max-w-[64px]">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
