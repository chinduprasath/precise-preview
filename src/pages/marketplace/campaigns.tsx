import React from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Megaphone } from 'lucide-react';
import CampaignsMarketplaceTab from '@/components/marketplace/CampaignsMarketplaceTab';

const CampaignMarketplacePage: React.FC = () => {
  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto space-y-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
                <Megaphone className="h-6 w-6 text-primary" />
                <span>Campaign Marketplace</span>
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Explore live brand collaboration campaigns, filter by category and budget, and apply directly.
              </p>
            </div>

            <CampaignsMarketplaceTab />
          </div>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default CampaignMarketplacePage;
