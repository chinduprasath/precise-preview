
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Gift, Wallet, Heart, Bookmark } from 'lucide-react';
import SearchBar from './header/SearchBar';
import NotificationBell from './header/NotificationBell';
import UserProfileMenu from './header/UserProfileMenu';
import { useHeaderData } from '@/hooks/useHeaderData';
import { useTheme } from '@/components/theme-provider';
import { cn } from '@/lib/utils';
import { DownloadPluginDropdown } from '@/components/tracking/DownloadPluginDropdown';

const Header = () => {
  const { userData, notificationCount } = useHeaderData();
  const { resolvedTheme } = useTheme();
  const navigate = useNavigate();
  const userType = localStorage.getItem('userType');

  const navigateToWallet = () => {
    navigate(`/wallet/${userType}`);
  };

  const navigateToOffers = () => {
    navigate('/offers');
  };

  const navigateToWishlist = () => {
    navigate('/wishlist');
  };

  return (
    <header className="h-16 border-b border-border flex items-center justify-between bg-background w-full">
      {/* Left side - Search Bar */}
      <div className="pl-6">
        {userType !== 'business' && userType !== 'admin' && userType !== 'influencer' && <SearchBar />}
      </div>
      
      {/* Right side - All utility icons */}
      <div className="flex items-center gap-2.5 sm:gap-3 pr-4 sm:pr-6">
        {userType === 'business' && (
          <DownloadPluginDropdown
            buttonLabel="Download Plugin"
            align="end"
            className="h-9 text-xs px-3"
            onSelectIntegration={(integration) =>
              navigate(`/business/website-tracking/install/${integration}`)
            }
          />
        )}
        {(userType === 'business' || userType === 'influencer') && (
          <>
            <button 
              className="relative cursor-pointer hover:opacity-80 transition-opacity p-2 rounded-lg hover:bg-muted"
              onClick={navigateToOffers}
              title="Offers"
            >
              <Gift className="w-5 h-5 text-primary" />
            </button>
            <button 
              className="relative cursor-pointer hover:opacity-80 transition-opacity p-2 rounded-lg hover:bg-muted"
              onClick={navigateToWishlist}
              title={userType === 'influencer' ? 'Saved Brands & Campaigns' : 'Wishlist'}
            >
              {userType === 'influencer' ? (
                <Bookmark className="w-5 h-5 text-primary" />
              ) : (
                <Heart className="w-5 h-5 text-primary" />
              )}
            </button>
            <button 
              className="relative cursor-pointer hover:opacity-80 transition-opacity p-2 rounded-lg hover:bg-muted"
              onClick={navigateToWallet}
              title="Wallet"
            >
              <Wallet className="w-5 h-5 text-primary" />
            </button>
          </>
        )}
        <NotificationBell count={notificationCount} />
        <UserProfileMenu userData={userData} />
      </div>
    </header>
  );
};

export default Header;
