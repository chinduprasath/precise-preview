import React, { useState, useMemo, useRef } from "react";
import { Instagram, Facebook, Youtube, Twitter, Clock, ArrowLeft, FileText, Loader2, Link2, Tag, Sparkles, ShieldCheck, Check } from "lucide-react";
import Layout from '@/components/layout/Layout';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import DateTimePicker from "@/components/reach/DateTimePicker";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

// Import new components
import InfluencerProfileCard from '@/components/orders/place/InfluencerProfileCard';
import OrderTypeSelector from '@/components/orders/place/OrderTypeSelector';
import DescriptionInput from '@/components/orders/place/DescriptionInput';
import FileUploader from '@/components/orders/place/FileUploader';
import CouponSection from '@/components/orders/place/CouponSection';
import OrderSummary from '@/components/orders/place/OrderSummary';
import VisitPromoteTab from '@/components/orders/place/VisitPromoteTab';
import PollContentTab from '@/components/orders/place/PollContentTab';
import LiveStreamOrderTab, { type LiveStreamSummarySnapshot } from '@/components/orders/place/LiveStreamOrderTab';
import LiveStreamOrderSummary from '@/components/orders/place/LiveStreamOrderSummary';
import { submitLiveStreamOrder } from '@/services/liveStreamService';
import type { LiveStreamOrderDetails } from '@/types/liveStream';
import { addStoredOrder } from '@/data/orders';
import { Order } from '@/types/order';

const influencerMock = {
  avatar: "https://picsum.photos/id/64/100/100",
  name: "Gary Vaynerchuk",
  category: "Digital Marketing",
  location: "New York, USA",
  followers: [
    { platform: "Instagram", icon: <Instagram className="text-social-instagram w-5 h-5" />, value: "2.3M" },
    { platform: "Facebook", icon: <Facebook className="text-social-facebook w-5 h-5" />, value: "834K" },
    { platform: "YouTube", icon: <Youtube className="text-social-youtube w-5 h-5" />, value: "569K" },
    { platform: "Twitter", icon: <Twitter className="text-social-twitter w-5 h-5" />, value: "3.4M" },
  ],
};

const socialPlatforms = [
  { id: 'instagram', name: 'Instagram', icon: <Instagram className="w-5 h-5" />, color: 'text-pink-500' },
  { id: 'facebook', name: 'Facebook', icon: <Facebook className="w-5 h-5" />, color: 'text-blue-600' },
  { id: 'youtube', name: 'YouTube', icon: <Youtube className="w-5 h-5" />, color: 'text-red-500' },
  { id: 'twitter', name: 'Twitter', icon: <Twitter className="w-5 h-5" />, color: 'text-blue-400' },
];

const availableCoupons = {
  "WELCOME10": { discount: 80, type: "fixed" },
  "NEWYEAR25": { discount: 200, type: "fixed" },
  "SAVE15": { discount: 15, type: "percentage" },
};

const contentTypesByOrder = {
  "Platform Based": [
    "Post Image/Video",
    "Reels/Shorts", 
    "Story (Image/Video)",
    "In-Video Promotion (<10 min)",
    "Promotions (>10 min)",
    "Polls",
    "Visit & Promote",
    "Live Stream"
  ],
  "Custom Package": [
    "In-Video Promotion",
    "Promotion", 
    "Visit and Promotion"
  ]
};

// Dynamic suggestions based on description content
const generateDynamicHashtags = (text: string) => {
  const keywords = text.toLowerCase().split(/\s+/);
  const trendingHashtags = ["#trending", "#viral", "#fashion", "#lifestyle", "#brand", "#giveaway", "#sale", "#new", "#exclusive", "#limited"];
  
  // Filter hashtags based on content relevance
  return trendingHashtags.filter(tag => {
    const tagWord = tag.substring(1);
    return keywords.some(word => word.includes(tagWord) || tagWord.includes(word)) || 
           Math.random() > 0.6; // Add some randomness for trending tags
  }).slice(0, 5);
};

const businessProfiles = [
  { handle: "@brandname", platform: "instagram", icon: <Instagram className="w-4 h-4 text-pink-500" /> },
  { handle: "@companyofficial", platform: "facebook", icon: <Facebook className="w-4 h-4 text-blue-600" /> },
  { handle: "@yourstore", platform: "youtube", icon: <Youtube className="w-4 h-4 text-red-500" /> },
  { handle: "@businessofficial", platform: "twitter", icon: <Twitter className="w-4 h-4 text-blue-400" /> },
];

const generateContextualEmojis = (text: string) => {
  const lowerText = text.toLowerCase();
  const emojiMap = {
    'sale': ['🛍️', '💰', '🏷️'],
    'new': ['✨', '🆕', '🎉'],
    'fashion': ['👗', '💄', '👠'],
    'food': ['🍕', '🍰', '🥗'],
    'tech': ['📱', '💻', '⚡'],
    'fitness': ['💪', '🏃‍♀️', '🏋️'],
    'travel': ['✈️', '🌍', '📸'],
    'beauty': ['💄', '✨', '💅'],
    'love': ['❤️', '💖', '😍'],
  };
  
  let contextualEmojis = [];
  for (const [keyword, emojis] of Object.entries(emojiMap)) {
    if (lowerText.includes(keyword)) {
      contextualEmojis.push(...emojis);
    }
  }
  
  // Add general popular emojis
  const popularEmojis = ["🔥", "✨", "💯", "🎉", "👑", "💖"];
  contextualEmojis.push(...popularEmojis);
  
  return [...new Set(contextualEmojis)].slice(0, 6);
};

// Reusable professional section card
const SectionCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ icon, title, description, children, className }) => (
  <section className={cn(
    "rounded-xl border border-border/60 bg-card shadow-sm overflow-hidden",
    className
  )}>
    <header className="flex items-center gap-3 px-5 py-4 border-b border-border/60 bg-muted/30">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </span>
      <div>
        <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
        {description && (
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>
    </header>
    <div className="p-5 space-y-5">{children}</div>
  </section>
);

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

export default function PlaceOrderPage() {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Get order details from navigation state
  const orderDetails = (location.state || {}) as Record<string, any>;
  const {
    influencerId,
    influencerName = "Gary Vaynerchuk",
    selectedItems = [],
    isVisitPromote = false,
    isLiveStream = false,
    selectedLiveServiceKey,
    selectedPlatform: initialSelectedPlatform,
  } = orderDetails;
  
  const [affiliateLink, setAffiliateLink] = useState("");
  const [affiliateLinkError, setAffiliateLinkError] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionError, setDescriptionError] = useState("");
  const [selectedDateTime, setSelectedDateTime] = useState<Date | undefined>(undefined);
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{code: string, discount: number, type: string} | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showThankYouDialog, setShowThankYouDialog] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<string>("");
  const [createdLiveOrderCode, setCreatedLiveOrderCode] = useState<string>("");
  const [liveSummary, setLiveSummary] = useState<LiveStreamSummarySnapshot | null>(null);

  // New states for dropdowns
  const [selectedOrderType, setSelectedOrderType] = useState<string>("Platform Based");
  const [selectedContent, setSelectedContent] = useState<string>(() => {
    if (isLiveStream || selectedItems.includes('live-stream')) return "Live Stream";
    if (isVisitPromote || selectedItems.includes('visit-promote')) return "Visit & Promote";
    if (selectedItems.includes('polls')) return "Polls";
    return "Post Image/Video";
  });
  const [selectedSinglePlatform, setSelectedSinglePlatform] = useState<string>(
    initialSelectedPlatform || "instagram"
  );
  const [selectedAffiliatePlatforms, setSelectedAffiliatePlatforms] = useState<string[]>(["instagram"]);
  const [includeCollaborate, setIncludeCollaborate] = useState(false);
  const [collaborateFee] = useState<number>(() => {
    const stored = localStorage.getItem('influencer_collaborate_fee');
    return stored ? parseInt(stored, 10) || 500 : 500;
  });
  const [isAiEnhancing, setIsAiEnhancing] = useState(false);

  const dropAreaRef = useRef<HTMLDivElement>(null);
  const [notesDescription, setNotesDescription] = useState("");

  // Dynamic suggestions based on current description
  const dynamicHashtags = useMemo(() => generateDynamicHashtags(description), [description]);
  const contextualEmojis = useMemo(() => generateContextualEmojis(description), [description]);

  const packagePrice = 800;
  const platformFee = 99;
  const activeCollaborateFee = includeCollaborate ? collaborateFee : 0;
  
  const couponDiscount = appliedCoupon ? 
    appliedCoupon.type === "percentage" 
      ? Math.round(packagePrice * appliedCoupon.discount / 100) 
      : appliedCoupon.discount 
    : 0;
  
  const total = packagePrice + activeCollaborateFee - couponDiscount + platformFee;

  const validateAffiliateLink = (link: string) => {
    // Make affiliate link optional - no validation required if empty
    if (!link.trim()) {
      return "";
    }
    
    try {
      new URL(link);
      return "";
    } catch (e) {
      return "Please enter a valid URL";
    }
  };

  const validateDescription = (message: string) => {
    if (message.length > 500) {
      return "Description must be less than 500 characters";
    }
    return "";
  };

  const handleOrderTypeChange = (orderType: string) => {
    setSelectedOrderType(orderType);
    // Reset content to first option of new order type
    const newContentOptions = contentTypesByOrder[orderType as keyof typeof contentTypesByOrder];
    setSelectedContent(newContentOptions[0]);
  };

  const handleAffiliateLinkChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const link = e.target.value;
    setAffiliateLink(link);
    setAffiliateLinkError(validateAffiliateLink(link));
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const message = e.target.value;
    setDescription(message);
    setDescriptionError(validateDescription(message));
  };

  const handleAiEnhance = () => {
    setIsAiEnhancing(true);
    // Simulate AI enhancement
    setTimeout(() => {
      const enhancedText = description + " ✨ Enhanced with trending hashtags and engaging content suggestions!";
      setDescription(enhancedText);
      setIsAiEnhancing(false);
      toast({
        title: "AI Enhancement Complete",
        description: "Your description has been enhanced with AI suggestions!",
        variant: "default"
      });
    }, 2000);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setDescription(prev => prev + (prev ? " " : "") + suggestion);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIsUploading(true);
      setTimeout(() => {
        setFiles(Array.from(e.target.files || []));
        setIsUploading(false);
      }, 1000);
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (dropAreaRef.current) {
      dropAreaRef.current.classList.add("border-primary", "bg-primary/5");
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (dropAreaRef.current) {
      dropAreaRef.current.classList.remove("border-primary", "bg-primary/5");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (dropAreaRef.current) {
      dropAreaRef.current.classList.remove("border-primary", "bg-primary/5");
    }
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setIsUploading(true);
      setTimeout(() => {
        setFiles(Array.from(e.dataTransfer.files));
        setIsUploading(false);
      }, 1000);
    }
  };

  const handleCouponApply = () => {
    if (!couponCode.trim()) {
      toast({
        title: "Error",
        description: "Please enter a coupon code",
        variant: "destructive"
      });
      return;
    }

    const coupon = availableCoupons[couponCode as keyof typeof availableCoupons];
    if (coupon) {
      setAppliedCoupon({
        code: couponCode,
        discount: coupon.discount,
        type: coupon.type
      });
      toast({
        title: "Success",
        description: `Coupon ${couponCode} applied successfully!`,
        variant: "default"
      });
    } else {
      toast({
        title: "Invalid Coupon",
        description: "This coupon code is not valid",
        variant: "destructive"
      });
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    toast({
      title: "Coupon Removed",
      description: "The coupon has been removed",
      variant: "default"
    });
  };

  const handleSendRequest = (e: React.FormEvent) => {
    e.preventDefault();
    
    const linkError = validateAffiliateLink(affiliateLink);
    const messageError = validateDescription(description);
    
    setAffiliateLinkError(linkError);
    setDescriptionError(messageError);
    
    if (linkError || messageError) {
      toast({
        title: "Form Error",
        description: "Please fix the errors in the form",
        variant: "destructive"
      });
      return;
    }

    // Validate that either description or files are provided
    if (!description.trim() && files.length === 0) {
      toast({
        title: "Missing Content",
        description: "Please provide a description or upload files",
        variant: "destructive"
      });
      return;
    }
    
    if (!selectedDateTime) {
      toast({
        title: "Missing Selection",
        description: "Please select date and time",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    
    // Simulate API call & persist order
    setTimeout(() => {
      const newOrderId = Date.now().toString();
      const newOrderNumber = String(Math.floor(1000000000 + Math.random() * 9000000000));
      const scheduledDateStr = selectedDateTime ? format(selectedDateTime, 'yyyy-MM-dd') : null;
      const scheduledTimeStr = selectedDateTime ? format(selectedDateTime, 'hh:mm a') : null;
      const activeCollaborateFee = includeCollaborate ? collaborateFee : 0;
      const subtotal = packagePrice + activeCollaborateFee - couponDiscount + platformFee;
      const gstAmount = Math.round(subtotal * 0.18);
      const totalWithGst = subtotal + gstAmount;

      const newOrder: Order = {
        id: newOrderId,
        orderNumber: newOrderNumber,
        date: new Date().toISOString(),
        url: null,
        status: 'pending_checkout',
        scheduledDate: scheduledDateStr,
        scheduledTime: scheduledTimeStr,
        category: influencerMock.category,
        productService: selectedContent,
        orderType: selectedOrderType,
        contentTypeName: selectedContent,
        platform: selectedSinglePlatform,
        businessVerified: true,
        username: influencerName,
        amount: totalWithGst,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        affiliateLink: affiliateLink || undefined,
        affiliatePlatforms: selectedAffiliatePlatforms.length > 0 ? selectedAffiliatePlatforms : undefined,
        includeCollaborate,
        collaborateFee: activeCollaborateFee,
        notes: notesDescription || undefined,
        influencer: {
          name: influencerName,
          avatar: influencerMock.avatar,
          category: influencerMock.category,
          location: influencerMock.location,
          verified: true,
          followers: [
            { platform: 'Instagram', value: '2.3M' },
            { platform: 'Facebook', value: '834K' },
            { platform: 'YouTube', value: '569K' },
            { platform: 'Twitter', value: '3.4M' },
          ],
        },
        pricing: {
          basePrice: packagePrice,
          platformFee,
          collaborateFee: activeCollaborateFee,
          couponCode: appliedCoupon?.code,
          couponDiscount,
          gst: gstAmount,
          total: totalWithGst,
        },
        content: {
          type: selectedContent === 'Polls' ? 'polls' : selectedContent === 'Visit & Promote' ? 'visit_promote' : 'provided_content',
          description,
          files: files.map((f, idx) => ({
            id: `f-${idx + 1}`,
            name: f.name,
            type: f.type || 'application/octet-stream',
            size: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
          })),
          polls: selectedContent === 'Polls' ? [
            {
              id: 'p1',
              question: 'Which product feature would you love to see released next?',
              options: ['Automated Influencer Analytics', 'Multi-Platform Cross Posting', 'Instant Escrow Payouts', 'AI Caption & Reel Generator']
            }
          ] : undefined,
          visitDetails: selectedContent === 'Visit & Promote' ? {
            preferredDates: [scheduledDateStr || format(new Date(), 'yyyy-MM-dd')],
            timeSlot: '11:00 AM - 03:00 PM',
            venueName: 'Flagship Experience Store',
            fullAddress: 'Plot 142, Linking Road, Khar West, Mumbai, Maharashtra 400052',
            landmarkInfo: 'Near Khar Telephone Exchange',
            travelReimbursement: true,
            travelAmount: '₹5,000',
            foodProvided: true,
            foodDetails: 'Complimentary VIP catering & refreshments',
            stayProvided: false,
            contentDescription: description || 'Store walkthrough, try new collection, and interactive story poll.',
            hashtags: '#brandvisit #experiencecentre #mumbaishopping',
            handlesToTag: '@brand_official @influencer',
            specialGuidelines: 'Please arrive 15 minutes before the scheduled time slot.'
          } : undefined,
        },
        socialMediaLinks: {},
        timeline: [
          { step: 'Order Submitted', timestamp: format(new Date(), 'MMM dd, yyyy, hh:mm a'), status: 'completed', description: 'Order request submitted to influencer' },
          { step: 'Payment in Escrow', timestamp: 'Pending', status: 'current', description: 'Funds awaiting checkout to be held in escrow' },
          { step: 'Influencer Review', timestamp: 'Upcoming', status: 'upcoming', description: 'Awaiting influencer confirmation and acceptance' },
          { step: 'Content Production', timestamp: 'Upcoming', status: 'upcoming', description: 'Influencer creates draft content for review' },
          { step: 'Published & Completed', timestamp: 'Upcoming', status: 'upcoming', description: 'Live post verified and escrow funds released' },
        ]
      };

      addStoredOrder(newOrder);
      setCreatedOrderId(newOrderId);
      setIsSubmitting(false);
      setShowThankYouDialog(true);
    }, 1200);
  };

  const handleSubmitLiveStreamOrder = async (liveDetails: LiveStreamOrderDetails) => {
    setIsSubmitting(true);
    try {
      const { orderId, liveOrderCode } = await submitLiveStreamOrder({
        influencerId,
        influencerName,
        influencerAvatar: influencerMock.avatar,
        influencerCategory: influencerMock.category,
        influencerLocation: influencerMock.location,
        liveDetails,
        affiliateLink: affiliateLink || undefined,
        couponCode: appliedCoupon?.code,
      });
      setCreatedOrderId(orderId);
      setCreatedLiveOrderCode(liveOrderCode);
      setShowThankYouDialog(true);
    } catch (err: any) {
      toast({
        title: "Submission Failed",
        description: err?.message || "Could not submit Live Streaming order.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLiveStreamFlow = selectedContent === "Live Stream";
  const isSpecialFlow = selectedContent === "Visit & Promote" || selectedContent === "Polls" || isLiveStreamFlow;

  return (
    <Layout>
      <div className="flex-1 bg-muted/40 min-h-full">
        <div className="max-w-7xl mx-auto w-full px-4 py-6">
          {/* Page header */}
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex items-start gap-3">
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 shrink-0 bg-background"
                onClick={() => navigate(-1)}
                aria-label="Go back"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Complete Your Order</h1>
                <p className="text-sm text-muted-foreground">
                  Review the details, add your content requirements and send the request to {influencerName}.
                </p>
              </div>
            </div>
          </div>

          {/* Two-column layout */}
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Column 1 - Left side */}
            <div className="flex-1 w-full flex flex-col gap-5">
              {/* Influencer Card */}
              <InfluencerProfileCard influencer={influencerMock} />
              
              <SectionCard
                icon={<Sparkles className="w-5 h-5" />}
                title="Selected Order"
                description="Choose the package type, content format and platform"
              >
                <OrderTypeSelector
                  selectedOrderType={selectedOrderType}
                  selectedContent={selectedContent}
                  selectedSinglePlatform={selectedSinglePlatform}
                  onOrderTypeChange={handleOrderTypeChange}
                  onContentChange={setSelectedContent}
                  onPlatformChange={setSelectedSinglePlatform}
                  contentTypesByOrder={contentTypesByOrder}
                  socialPlatforms={socialPlatforms}
                  isCustomPackage={selectedOrderType === "Custom Package"}
                  includeCollaborate={includeCollaborate}
                  onCollaborateChange={setIncludeCollaborate}
                  collaborateFee={collaborateFee}
                  formatCurrency={formatCurrency}
                />
              </SectionCard>

              {/* Special flows keep their dedicated forms */}
              {selectedContent === "Visit & Promote" && (
                <SectionCard
                  icon={<FileText className="w-5 h-5" />}
                  title="Visit & Promote Details"
                  description="Provide the visit details for this campaign"
                >
                  <VisitPromoteTab
                    onSendRequest={handleSendRequest}
                    isSubmitting={isSubmitting}
                  />
                </SectionCard>
              )}

              {selectedContent === "Polls" && (
                <SectionCard
                  icon={<FileText className="w-5 h-5" />}
                  title="Poll Details"
                  description="Set up your poll questions and options"
                >
                  <PollContentTab
                    onSendRequest={handleSendRequest}
                    isSubmitting={isSubmitting}
                  />
                </SectionCard>
              )}

              {selectedContent === "Live Stream" && (
                <SectionCard
                  icon={<Sparkles className="w-5 h-5" />}
                  title="Live Streaming Order Configuration"
                  description="Configure streaming format, participants, products, ads, and audience interaction"
                >
                  <LiveStreamOrderTab
                    influencerId={influencerId}
                    influencerName={influencerName}
                    selectedPlatform={selectedSinglePlatform}
                    initialServiceKey={selectedLiveServiceKey}
                    includeCollaborate={includeCollaborate}
                    collaborateFee={collaborateFee}
                    couponDiscount={couponDiscount}
                    isSubmitting={isSubmitting}
                    onSummaryChange={setLiveSummary}
                    onSubmitLiveOrder={handleSubmitLiveStreamOrder}
                  />
                </SectionCard>
              )}

              {/* Content section — Upload Files only, all content shown inline */}
              {!isSpecialFlow && (
                <SectionCard
                  icon={<FileText className="w-5 h-5" />}
                  title="Content Details"
                  description="Describe your request and attach any reference files"
                >
                  <DescriptionInput
                    description={description}
                    descriptionError={descriptionError}
                    isAiEnhancing={isAiEnhancing}
                    dynamicHashtags={dynamicHashtags}
                    businessProfiles={businessProfiles}
                    contextualEmojis={contextualEmojis}
                    onDescriptionChange={handleDescriptionChange}
                    onBlur={() => setDescriptionError(validateDescription(description))}
                    onAiEnhance={handleAiEnhance}
                    onSuggestionClick={handleSuggestionClick}
                  />
                  
                  <FileUploader
                    files={files}
                    isUploading={isUploading}
                    onFileChange={handleFileChange}
                    onRemoveFile={removeFile}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  />
                  
                  {/* Notes */}
                  <div className="space-y-2">
                    <Label htmlFor="notes-description" className="text-sm font-medium">
                      Notes <span className="text-muted-foreground font-normal">(Optional)</span>
                    </Label>
                    <textarea
                      id="notes-description"
                      placeholder="Add any additional instructions or notes for the influencer..."
                      className="w-full min-h-[90px] rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                      value={notesDescription}
                      onChange={(e) => setNotesDescription(e.target.value)}
                      maxLength={300}
                    />
                    <div className="text-xs text-right text-muted-foreground">
                      {notesDescription.length}/300 characters
                    </div>
                  </div>
                </SectionCard>
              )}
            </div>
            
            {/* Column 2 - Right side */}
            <aside className="w-full lg:w-[400px] shrink-0 flex flex-col gap-5 lg:sticky lg:top-20">
              {/* Date & Time (Live Stream manages its own preferred + alternative schedule in Section A) */}
              {!isLiveStreamFlow && (
                <SectionCard
                  icon={<Clock className="w-5 h-5" />}
                  title={isSpecialFlow ? "Schedule Post" : "Select Date & Time"}
                  description="When should this go live?"
                >
                  <DateTimePicker
                    value={selectedDateTime}
                    onChange={setSelectedDateTime}
                    label=""
                    placeholder="Pick a date and time"
                  />
                </SectionCard>
              )}

              {/* Affiliate Link */}
              <SectionCard
                icon={<Link2 className="w-5 h-5" />}
                title="Affiliate Link"
                description="Optional — track conversions from this post"
              >
                <div className="space-y-3.5">
                  <Input
                    id="affiliate-link"
                    placeholder="https://example.com/your-affiliate-link"
                    className={cn(
                      "transition-all focus-visible:ring-primary",
                      affiliateLinkError && "border-destructive focus-visible:ring-destructive"
                    )}
                    value={affiliateLink}
                    onChange={handleAffiliateLinkChange}
                    onBlur={() => setAffiliateLinkError(validateAffiliateLink(affiliateLink))}
                  />
                  {affiliateLinkError && (
                    <p className="text-xs text-destructive">{affiliateLinkError}</p>
                  )}

                  {/* Social media icons with checkboxes */}
                  <div className="pt-1">
                    <p className="text-xs font-medium text-muted-foreground mb-2">
                      Select social media platforms for affiliate link:
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {socialPlatforms.map((platform) => {
                        const isChecked = selectedAffiliatePlatforms.includes(platform.id);
                        return (
                          <button
                            key={platform.id}
                            type="button"
                            onClick={() => {
                              setSelectedAffiliatePlatforms((prev) =>
                                isChecked
                                  ? prev.filter((id) => id !== platform.id)
                                  : [...prev, platform.id]
                              );
                            }}
                            className={cn(
                              "inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-all select-none",
                              isChecked
                                ? "border-primary/60 bg-primary/10 text-primary shadow-xs"
                                : "border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                            )}
                          >
                            <div
                              className={cn(
                                "w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors",
                                isChecked
                                  ? "bg-primary border-primary text-primary-foreground"
                                  : "border-muted-foreground/40 bg-background"
                              )}
                            >
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <span className={platform.color}>{platform.icon}</span>
                            <span className="whitespace-nowrap font-medium text-foreground">{platform.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </SectionCard>

              {/* Coupon */}
              <SectionCard
                icon={<Tag className="w-5 h-5" />}
                title="Coupon Code"
                description="Apply a discount to this order"
              >
                <CouponSection
                  couponCode={couponCode}
                  appliedCoupon={appliedCoupon}
                  onCouponCodeChange={setCouponCode}
                  onCouponApply={handleCouponApply}
                  onRemoveCoupon={removeCoupon}
                />
              </SectionCard>

              {/* Order Summary */}
              <div className="rounded-xl border border-border/60 bg-card shadow-sm overflow-hidden">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-5 py-3.5">
                  <h2 className="text-sm font-semibold text-white tracking-tight">
                    {isLiveStreamFlow ? "Live Streaming Order Summary" : "Order Summary"}
                  </h2>
                </div>
                <div className="p-5">
                  {isLiveStreamFlow && liveSummary ? (
                    <LiveStreamOrderSummary summary={liveSummary} />
                  ) : (
                    <OrderSummary
                      selectedOrderType={selectedOrderType}
                      selectedContent={selectedContent}
                      selectedSinglePlatform={selectedSinglePlatform}
                      contentSubmissionMethod="upload"
                      packagePrice={packagePrice}
                      platformFee={platformFee}
                      includeCollaborate={includeCollaborate}
                      collaborateFee={collaborateFee}
                      couponDiscount={couponDiscount}
                      appliedCoupon={appliedCoupon}
                      total={total}
                      isSubmitting={isSubmitting}
                      socialPlatforms={socialPlatforms}
                      onPlatformChange={setSelectedSinglePlatform}
                      onSendRequest={handleSendRequest}
                      isCustomPackage={selectedOrderType === "Custom Package"}
                      formatCurrency={formatCurrency}
                      showSendButton={!isSpecialFlow}
                    />
                  )}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
      
      <AlertDialog open={showThankYouDialog} onOpenChange={setShowThankYouDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-semibold text-center">
              {createdLiveOrderCode ? "Live Streaming Order Submitted!" : "Thank You!"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center space-y-2">
              {createdLiveOrderCode ? (
                <>
                  <p className="font-mono font-bold text-primary text-sm">
                    Order ID: {createdLiveOrderCode}
                  </p>
                  <p>Status: <strong>Pending Influencer Acceptance</strong>.</p>
                  <p>{influencerName} has been notified to review your live stream requirements and share the Live Streaming URL once accepted.</p>
                </>
              ) : (
                <>
                  <p>Request has been sent to influencer successfully.</p>
                  <p>The post will be automatically scheduled and published on the influencer's page.</p>
                  <p>Once the posting is completed, you can track the results on the Reach page.</p>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:space-x-3">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => navigate('/orders')}
            >
              All Orders
            </Button>
            <Button 
              className="w-full sm:w-auto bg-primary text-primary-foreground font-semibold"
              onClick={() => {
                setShowThankYouDialog(false);
                navigate(`/orders/${createdOrderId}`);
              }}
            >
              View Order Details
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
