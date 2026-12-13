import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  MessageSquare, 
  BarChart, 
  LayoutGrid, 
  FileSpreadsheet, 
  FileText, 
  ShoppingCart,
  Wallet,
  Activity,
  Shield,
  Settings,
  Building,
  User,
  Gift,
  LifeBuoy,
  Inbox,
  Compass,
  Megaphone,
  Bookmark,
  FileCheck2,
  ShieldCheck,
  Plug,
} from 'lucide-react';

export interface NavItem {
  icon: React.ReactNode;
  label: string;
  href: string;
}

export const createNavigationItems = (userType: string): NavItem[] => {
  const dashboardPath = `/dashboard/${userType}`;
  
  // Create navigation items based on user type
  if (userType === 'admin') {
    return [
      {
        icon: React.createElement(LayoutDashboard, { className: "w-full h-full" }),
        label: "Dashboard",
        href: dashboardPath
      },
      {
        icon: React.createElement(Building, { className: "w-full h-full" }),
        label: "Business Users",
        href: "/dashboard/admin/business-users"
      },
      {
        icon: React.createElement(ShieldCheck, { className: "w-full h-full" }),
        label: "Marketplace Approvals",
        href: "/dashboard/admin/marketplace-approvals"
      },
      {
        icon: React.createElement(User, { className: "w-full h-full" }),
        label: "Influencers",
        href: "/dashboard/admin/influencers"
      },
      {
        icon: React.createElement(Activity, { className: "w-full h-full" }),
        label: "Analytics",
        href: "/dashboard/admin/analytics"
      },
      {
        icon: React.createElement(Shield, { className: "w-full h-full" }),
        label: "Team Management",
        href: "/dashboard/admin/team"
      },
      {
        icon: React.createElement(FileText, { className: "w-full h-full" }),
        label: "Reports",
        href: "/admin/reports"
      },
      {
        icon: React.createElement(LifeBuoy, { className: "w-full h-full" }),
        label: "Support",
        href: "/admin/support"
      },
      {
        icon: React.createElement(Gift, { className: "w-full h-full" }),
        label: "Marketing",
        href: "/dashboard/admin/marketing"
      },
      {
        icon: React.createElement(FileCheck2, { className: "w-full h-full" }),
        label: "SMM Operations",
        href: "/dashboard/admin/smm-requests"
      },
      {
        icon: React.createElement(ShoppingCart, { className: "w-full h-full" }),
        label: "Service Orders",
        href: "/dashboard/admin/service-orders"
      },
      {
        icon: React.createElement(Wallet, { className: "w-full h-full" }),
        label: "Wallet Settings",
        href: "/dashboard/admin/wallet-settings"
      },
      {
        icon: React.createElement(Settings, { className: "w-full h-full" }),
        label: "Site Settings",
        href: "/dashboard/admin/settings"
      }
    ];
  }
  
  // Common navigation items for all user types
  const commonNavItems = [
    {
      icon: React.createElement(LayoutDashboard, { className: "w-full h-full" }),
      label: "Dashboard",
      href: dashboardPath
    },
    {
      icon: React.createElement(Users, { className: "w-full h-full" }),
      label: "Influencers",
      href: "/influencers"
    },
    {
      icon: React.createElement(MessageSquare, { className: "w-full h-full" }),
      label: "Chats",
      href: "/chats"
    },
    {
      icon: React.createElement(BarChart, { className: "w-full h-full" }),
      label: "Reach",
      href: "/reach"
    },
    {
      icon: React.createElement(LayoutGrid, { className: "w-full h-full" }),
      label: "Services",
      href: "/services"
    },
    {
      icon: React.createElement(FileSpreadsheet, { className: "w-full h-full" }),
      label: "Reports",
      href: "/reports"
    },
    {
      icon: React.createElement(ShoppingCart, { className: "w-full h-full" }),
      label: "Orders",
      href: userType === 'influencer' ? "/influencer/orders" : "/business/orders"
    }
  ];
  
  let navItems = [...commonNavItems];

  // Add business-specific Campaigns & Website Tracking menu items
  if (userType === 'business') {
    navItems.splice(1, 0, {
      icon: React.createElement(Megaphone, { className: "w-full h-full" }),
      label: "Campaigns",
      href: "/business/campaigns"
    });
    navItems.push({
      icon: React.createElement(Plug, { className: "w-full h-full" }),
      label: "Website Tracking",
      href: "/business/website-tracking"
    });
  }
  
  // Add influencer-specific menu items
  if (userType === 'influencer') {
    // Add Analytics, Brand Marketplace & Campaign Marketplace for creators
    navItems.splice(1, 0,
      {
        icon: React.createElement(Activity, { className: "w-full h-full" }),
        label: "Analytics",
        href: "/influencer/analytics"
      },
      {
        icon: React.createElement(Building, { className: "w-full h-full" }),
        label: "Brand Marketplace",
        href: "/brand-marketplace"
      },
      {
        icon: React.createElement(Megaphone, { className: "w-full h-full" }),
        label: "Campaign Marketplace",
        href: "/campaign-marketplace"
      }
    );

    navItems.push({
      icon: React.createElement(Inbox, { className: "w-full h-full" }),
      label: "Requests",
      href: "/requests"
    });
    
    // Remove Influencers & Reach items for influencer users
    navItems = navItems.filter(item => item.label !== "Influencers" && item.label !== "Reach");
  }
  
  return navItems;
};

// Helper to determine if a navigation item is active
export const isActiveLink = (currentPath: string, href: string, dashboardPath: string): boolean => {
  // Check exact match first
  if (currentPath === href) {
    return true;
  }
  
  // Special handling for dashboard path
  if (href === dashboardPath && (currentPath === '/' || currentPath === dashboardPath)) {
    return true;
  }
  
  // Also handle /orders matching /business/orders or /influencer/orders
  if ((href === '/business/orders' || href === '/influencer/orders') && (currentPath === '/orders' || currentPath.startsWith('/orders/'))) {
    return true;
  }

  // Highlight Brand Marketplace & Campaign Marketplace on detail pages
  if (href === '/brand-marketplace' && currentPath.startsWith('/discover/brands/')) {
    return true;
  }
  if (href === '/campaign-marketplace' && currentPath.startsWith('/discover/campaigns/')) {
    return true;
  }

  // For other paths, check if current path starts with the href
  // But make sure it's not just a partial string match (e.g., "/on" matching "/onboard")
  if (href !== '/' && href !== dashboardPath) {
    return currentPath.startsWith(href + '/') || currentPath === href;
  }
  
  return false;
};
