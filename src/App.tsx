import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import Index from "./pages/Index";
import InfluencersPage from "./pages/influencers";
import InfluencerDetailPage from "./pages/influencers/detail";
import BusinessUsersDirectoryPage from "./pages/business-users";
import ChatsPage from "./pages/chats";
import ReachPage from "./pages/reach";
import ServicesPage from "./pages/services";
import OrdersPage from "./pages/orders";
import BusinessOrdersPage from "./pages/orders/business";
import InfluencerOrdersPage from "./pages/orders/influencer";
import PlaceOrderPage from "./pages/orders/place";
import OrderDetailPage from "./pages/orders/detail";
import RequestsPage from "./pages/requests";
import RequestDetailPage from "./pages/requests/detail";
import LandingPage from "./pages/landing";
import SignUpPage from "./pages/auth/signup";
import SignInPage from "./pages/auth/signin";
import AdminDashboard from "./pages/dashboard/admin";
import InfluencerDashboard from "./pages/dashboard/influencer";
import BusinessDashboard from "./pages/dashboard/business";
import BusinessProfile from "./pages/account/business";
import InfluencerProfile from "./pages/account/influencer";
import AdminProfile from "./pages/account/admin";
import SettingsPage from "./pages/account/settings";
import NotificationsPage from "./pages/notifications";
import NotFound from "./pages/NotFound";
import { BillingPage } from "./pages/billing";
import OnboardPage from "./pages/onboard";
import { ErrorBoundary } from "./components/ErrorBoundary";
import AnalyticsPage from "./pages/dashboard/admin/analytics";
import TeamManagementPage from "./pages/dashboard/admin/team";
import SiteSettingsPage from "./pages/dashboard/admin/settings";
import BusinessUsersPage from "./pages/dashboard/admin/business-users";
import InfluencersManagementPage from "./pages/dashboard/admin/influencers";
import OffersPage from "./pages/offers";
import MarketingDashboard from "./pages/dashboard/admin/marketing";
import AdminSupportPage from "./pages/admin/support";
import SupportPage from "./pages/support";
import TicketDetailsPage from "./pages/support/ticket-details";
import BusinessWalletPage from "./pages/wallet/business";
import InfluencerWalletPage from "./pages/wallet/influencer";
import AdminWalletSettingsPage from "./pages/dashboard/admin/wallet-settings";
import AdminWalletTransactionsPage from "./pages/dashboard/admin/wallet-transactions";
import CheckoutPage from "./pages/checkout";
import OrderConfirmationPage from "./pages/order-confirmation";
import ServiceOrdersPage from "./pages/dashboard/admin/service-orders";
import ServiceOrderDetailPage from "./pages/dashboard/admin/service-order-detail";
import ReportsPage from "./pages/reports";
import FeaturesPage from "./pages/features";
import AboutPage from "./pages/about";
import ContactPage from "./pages/contact";
import PricingPage from "./pages/pricing";
import AdminReportsPage from "./pages/admin/reports/AdminReportsPage";
import WishlistPage from "./pages/wishlist";
import BrandMarketplacePage from "./pages/marketplace/brands";
import CampaignMarketplacePage from "./pages/marketplace/campaigns";
import BrandDetailPage from "./pages/discover/brand-detail";
import CampaignDetailPage from "./pages/discover/campaign-detail";
import BusinessCampaignsPage from "./pages/business/campaigns";
import CreateEditCampaignPage from "./pages/business/campaigns/create";
import BusinessCampaignDetailPage from "./pages/business/campaigns/detail";
import CampaignApplicationsPage from "./pages/business/campaigns/applications";
import AdminMarketplaceApprovalsPage from "./pages/dashboard/admin/marketplace-approvals";
import InfluencerAnalyticsPage from "./pages/analytics/influencer";
import SmmBusinessRequestsPage from "./pages/services/social-media-management";
import SmmRequestFormPage from "./pages/services/social-media-management/request";
import SmmClientWorkspacePage from "./pages/services/social-media-management/workspace";
import AdminSmmRequestsPage from "./pages/dashboard/admin/smm-requests";
import WebsiteTrackingPage from "./pages/business/website-tracking";
import WebsiteTrackingInstallWizardPage from "./pages/business/website-tracking/install";

function App() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 30000,
        refetchOnWindowFocus: false,
        meta: {
          errorHandler: (error: Error) => {
            console.error("Query error:", error);
          }
        }
      }
    }
  });

  return (
    <ThemeProvider defaultTheme="system">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <ErrorBoundary>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/landing" element={<LandingPage />} />
                <Route path="/app" element={<Index />} />
                
                <Route path="/signin" element={<SignInPage />} />
                <Route path="/signup" element={<SignUpPage />} />
                
                <Route path="/features" element={<FeaturesPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/pricing" element={<PricingPage />} />
                
                <Route path="/influencers" element={<InfluencersPage />} />
                <Route path="/influencers/:id" element={<InfluencerDetailPage />} />
                <Route path="/business-users" element={<BusinessUsersDirectoryPage />} />
                <Route path="/business-users/:id" element={<BusinessUsersDirectoryPage />} />
                <Route path="/brand-marketplace" element={<BrandMarketplacePage />} />
                <Route path="/campaign-marketplace" element={<CampaignMarketplacePage />} />
                <Route path="/discover" element={<Navigate to="/campaign-marketplace" replace />} />
                <Route path="/discover/brands/:id" element={<BrandDetailPage />} />
                <Route path="/discover/campaigns/:id" element={<CampaignDetailPage />} />
                <Route path="/business/campaigns" element={<BusinessCampaignsPage />} />
                <Route path="/business/campaigns/new" element={<CreateEditCampaignPage />} />
                <Route path="/business/campaigns/:id" element={<BusinessCampaignDetailPage />} />
                <Route path="/business/campaigns/:id/edit" element={<CreateEditCampaignPage />} />
                <Route path="/business/campaigns/:id/applications" element={<CampaignApplicationsPage />} />
                <Route path="/business/website-tracking" element={<WebsiteTrackingPage />} />
                <Route path="/business/website-tracking/install/:integrationType" element={<WebsiteTrackingInstallWizardPage />} />
                <Route path="/business/integrations" element={<Navigate to="/business/website-tracking" replace />} />
                <Route path="/chats" element={<ChatsPage />} />
                <Route path="/reach" element={<ReachPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/services/social-media-management" element={<SmmBusinessRequestsPage />} />
                <Route path="/services/social-media-management/request" element={<SmmRequestFormPage />} />
                <Route path="/services/social-media-management/workspace/:workspaceId" element={<SmmClientWorkspacePage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/business/orders" element={<BusinessOrdersPage />} />
                <Route path="/buisness/orders" element={<Navigate to="/business/orders" replace />} />
                <Route path="/influencer/orders" element={<InfluencerOrdersPage />} />
                <Route path="/influencer/analytics" element={<InfluencerAnalyticsPage />} />
                <Route path="/orders/place" element={<PlaceOrderPage />} />
                <Route path="/orders/:id" element={<OrderDetailPage />} />
                <Route path="/requests" element={<RequestsPage />} />
                <Route path="/requests/:id" element={<RequestDetailPage />} />
                <Route path="/request/:id" element={<RequestDetailPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/offers" element={<OffersPage />} />
                <Route path="/support" element={<SupportPage />} />
                <Route path="/support/tickets/:ticketId" element={<TicketDetailsPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                
                <Route path="/wallet/business" element={<BusinessWalletPage />} />
                <Route path="/wallet/influencer" element={<InfluencerWalletPage />} />
                
                <Route path="/dashboard/admin" element={<AdminDashboard />} />
                <Route path="/dashboard/admin/analytics" element={<AnalyticsPage />} />
                <Route path="/dashboard/admin/team" element={<TeamManagementPage />} />
                <Route path="/dashboard/admin/settings" element={<SiteSettingsPage />} />
                <Route path="/dashboard/admin/business-users" element={<BusinessUsersPage />} />
                <Route path="/dashboard/admin/marketplace-approvals" element={<AdminMarketplaceApprovalsPage />} />
                <Route path="/dashboard/admin/influencers" element={<InfluencersManagementPage />} />
                <Route path="/dashboard/admin/marketing" element={<MarketingDashboard />} />
                <Route path="/dashboard/admin/smm-requests" element={<AdminSmmRequestsPage />} />
                <Route path="/dashboard/admin/wallet-settings" element={<AdminWalletSettingsPage />} />
                <Route path="/dashboard/admin/wallet-transactions" element={<AdminWalletTransactionsPage />} />
                <Route path="/dashboard/admin/service-orders" element={<ServiceOrdersPage />} />
                <Route path="/dashboard/admin/service-orders/:id" element={<ServiceOrderDetailPage />} />
                <Route path="/admin/support" element={<AdminSupportPage />} />
                <Route path="/admin/reports" element={<AdminReportsPage />} />
                <Route path="/dashboard/influencer" element={<InfluencerDashboard />} />
                <Route path="/dashboard/business" element={<BusinessDashboard />} />
                
                <Route path="/account/business" element={<BusinessProfile />} />
                <Route path="/account/influencer" element={<InfluencerProfile />} />
                <Route path="/account/admin" element={<AdminProfile />} />
                <Route path="/account/influencerprofile" element={<Navigate to={`/account/${localStorage.getItem("userType") || "business"}`} replace />} />
                <Route path="/account/settings" element={<SettingsPage />} />
                <Route path="/billing" element={<BillingPage />} />
                <Route path="/onboard" element={<OnboardPage />} />
                
                <Route path="/account" element={
                  <Navigate to={`/account/${localStorage.getItem("userType") || "business"}`} replace />
                } />
                
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
                
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </ErrorBoundary>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
