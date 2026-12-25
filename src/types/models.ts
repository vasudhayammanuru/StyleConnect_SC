/**
 * Core domain models for StyleConnect.
 * Designed to map cleanly to future Supabase Postgres tables.
 */

export type UserRole = 'customer' | 'designer';

export type Specialization =
  | 'Bridal Wear'
  | 'Ethnic Wear'
  | 'Western Wear'
  | 'Casual Wear'
  | 'Festive Couture'
  | 'Sustainable Fashion';

export type AvailabilityStatus = 'Available Today' | 'This Week' | 'By Appointment';

export type ConsultationType = 'Free Intro' | 'Paid Styling';

export type ConsultationStatus = 'pending' | 'confirmed' | 'completed' | 'declined';

export type CustomerTab = 'home' | 'explore' | 'messages' | 'bookings' | 'profile';
export type DesignerTab = 'dashboard' | 'requests' | 'messages' | 'portfolio' | 'profile';

export type AuthScreen = 'launcher' | 'splash' | 'welcome' | 'role' | 'login' | 'register' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  city: string;
  bio?: string;
  joinedAt: string;
  lastActiveAt?: string;
  preferredStyles?: Specialization[];
  designerId?: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: Specialization;
  imageUrl?: string;
  palette: string[];
  description: string;
  estimatedRange: string;
  year: string;
}

export interface DesignerReview {
  id: string;
  customerName: string;
  occasion: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Designer {
  id: string;
  name: string;
  studioName: string;
  tier: 'Fashion Student' | 'Independent Designer' | 'Boutique Owner' | 'Senior Designer';
  city: string;
  experienceYears: number;
  rating: number;
  reviewCount: number;
  consultationFee: number; // 0 for free intro supported or paid price in INR
  offersFreeIntro: boolean;
  availability: AvailabilityStatus;
  availableSlots: string[];
  specializations: Specialization[];
  bio: string;
  heroImage?: string;
  accentGradient: string;
  portfolio: PortfolioItem[];
  reviews: DesignerReview[];
  responseTime: string;
  completedLooks: number;
}

export interface ConsultationBrief {
  occasion: string;
  budgetRange: string;
  preferredColors: string[];
  inspirationNotes: string;
  preferredDate: string;
  preferredSlot: string;
}

export interface Consultation {
  id: string;
  customerId: string;
  customerName: string;
  designerId: string;
  designerName: string;
  designerStudio: string;
  type: ConsultationType;
  fee: number;
  status: ConsultationStatus;
  createdAt: string;
  brief: ConsultationBrief;
  lookboardId?: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  timestamp: string;
  lookboardId?: string;
  imageUrl?: string;
}

export interface ChatThread {
  id: string;
  customerId: string;
  customerName: string;
  designerId: string;
  designerName: string;
  designerStudio: string;
  designerImage?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface ModificationRequest {
  id: string;
  customerName: string;
  section: string;
  note: string;
  createdAt: string;
  status: 'open' | 'addressed';
}

export interface Lookboard {
  id: string;
  title: string;
  occasion: string;
  customerId: string;
  customerName: string;
  designerId: string;
  designerName: string;
  consultationId?: string;
  createdAt: string;
  status: 'draft' | 'shared' | 'revision_requested' | 'approved';
  mainOutfit: {
    name: string;
    silhouette: string;
    notes: string;
    imageUrl?: string;
  };
  designInspiration: string;
  fabricSuggestions: string[];
  colorPalette: ColorSwatch[];
  jewellery: string;
  footwear: string;
  hairstyle: string;
  makeup: string;
  estimatedBudget: {
    min: number;
    max: number;
    currency: string;
    breakdown: string;
  };
  detailImageUrl?: string;
  modificationRequests: ModificationRequest[];
}

export interface StyleConnectState {
  currentUser: UserProfile | null;
  designers: Designer[];
  favoriteDesignerIds: string[];
  consultations: Consultation[];
  threads: ChatThread[];
  messages: Record<string, ChatMessage[]>;
  lookboards: Lookboard[];
}

export interface AdminStatus {
  configured: boolean;
  needsSetup: boolean;
  source: 'env' | 'stored' | 'none';
}

export interface AdminUserRecord extends UserProfile {
  isDemo: boolean;
  isRecentlyActive: boolean;
  consultationCount: number;
  lookboardCount: number;
  favoriteCount: number;
  messageThreadCount: number;
  studioName?: string;
  portfolioCount?: number;
}

export interface AdminStats {
  totalUsers: number;
  totalCustomers: number;
  totalDesigners: number;
  activeLast15Min: number;
  totalDesignerProfiles: number;
  totalPortfolioPieces: number;
  totalConsultations: number;
  pendingConsultations: number;
  confirmedConsultations: number;
  completedConsultations: number;
  declinedConsultations: number;
  totalLookboards: number;
  approvedLookboards: number;
  totalThreads: number;
  totalMessages: number;
  totalFavorites: number;
  storageFile: string;
  updatedAt: string;
}

export interface AdminOverview {
  authSource: 'env' | 'stored';
  stats: AdminStats;
  users: AdminUserRecord[];
  recentConsultations: Array<{
    id: string;
    customerName: string;
    designerName: string;
    occasion: string;
    type: ConsultationType;
    fee: number;
    status: ConsultationStatus;
    preferredDate: string;
    hasLookboard: boolean;
  }>;
  recentLookboards: Array<{
    id: string;
    title: string;
    occasion: string;
    customerName: string;
    designerName: string;
    status: Lookboard['status'];
    budgetLabel: string;
    modificationCount: number;
  }>;
  cityBreakdown: Array<{ city: string; count: number }>;
  specializationBreakdown: Array<{ name: string; count: number }>;
}
