export interface Role {
  id: string;
  name: 'MASTER' | 'ADMIN' | 'STAFF';
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  hireDate?: string;
  role: Role;
  address?: string;
  avatar?: string;
  password?: string;
  phoneNumber?: string;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface Report {
  id: string;
  title: string;
  description: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'ON_HOLD';
  userId: string;
  images: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: {
      name: 'MASTER' | 'ADMIN' | 'STAFF';
    };
  };
  responses: ReportResponse[];
  // Legacy fields for backward compatibility (akan dihapus bertahap)
  createdBy?: string;
  assignedTo?: string;
  priority?: 'low' | 'medium' | 'high';
  category?: string;
  reporterName?: string;
  phoneNumber?: string;
  problemType?: string;
  statusHistory?: ReportStatusHistory[];
  attachments?: ReportAttachment[];
  lockedBy?: string;
  lockedAt?: string;
  urgency?: 'critical' | 'medium' | 'low';
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  userId: string;
  read: boolean;
  createdAt: string;
  actionUrl?: string;
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  category?: string;
  type: 'TEXT' | 'ARTICLE' | 'FILE';
  content?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string | null;
  createdBy: string;
  files?: FAQFile[];
}

export interface FAQFile {
  id: string;
  originalName: string;
  fileName: string;
  filePath: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface FAQItem extends FAQ {
  // FAQItem adalah alias dari FAQ dengan struktur yang sama
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  recipientId?: string;
  message: string;
  timestamp: string;
  type?: 'text' | 'file' | 'image';
  fileName?: string;
  chatChannel?: string; // Added chatChannel for better message routing
  read?: boolean; // Added read status for message tracking
}

export interface UserStore {
  user: User | null;
  isAuthenticated: boolean;
  allUsers: User[];
  reports: Report[];
  notifications: Notification[];
  faqs: FAQ[];
  chatMessages: ChatMessage[];
  broadcastPollingInterval: NodeJS.Timeout | null;

  // Auth methods
  login: (email: string, password: string) => Promise<boolean>;
  loginWithBackendData: (userData: User) => void;
  logout: () => void;
  loadInitialData: () => Promise<void>;
  checkAuth: () => Promise<boolean>;

  // User methods
  updateUser: (updates: Partial<User>) => Promise<boolean>;
  getAllUsers: () => User[];
  loadAllUsers: () => Promise<void>;
  addUser: (userData: Omit<User, 'id' | 'createdAt'>) => Promise<boolean>;
  updateUserById: (userId: string, updates: Partial<User>) => Promise<boolean>;
  deleteUser: (userId: string) => Promise<boolean>;

  // Report methods
  getAllReports: () => Report[];
  getReportById: (id: string) => Report | undefined;
  loadReports: () => Promise<void>;
  addReport: (reportData: Omit<Report, 'id' | 'createdAt'>) => Promise<boolean>;
  updateReport: (id: string, updates: Partial<Report>) => Promise<boolean>;
  deleteReport: (id: string) => Promise<boolean>;
  lockReport: (reportId: string, userId: string) => boolean;
  unlockReport: (reportId: string, userId: string) => boolean;
  isReportLocked: (reportId: string) => boolean;
  getReportLockInfo: (
    reportId: string
  ) => { lockedBy: string; lockedAt: string } | null;

  // Notification methods
  addNotification: (
    notification: Omit<Notification, 'id' | 'createdAt'>
  ) => void;
  getNotifications: (userId: string) => Notification[];
  markNotificationAsRead: (notificationId: string) => void;
  deleteNotification: (notificationId: string) => void;
  clearAllNotifications: (userId: string) => void; // Added clear all notifications for a specific user
  fixBrokenNotificationUrls: () => void; // Fix notifications with broken URLs

  // FAQ methods
  getActiveFAQs: () => FAQ[];
  getAllFAQs: () => FAQ[];
  loadFAQs: () => Promise<void>;
  loadActiveFAQs: () => Promise<void>;
  addFAQ: (
    faq: Omit<FAQ, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>
  ) => Promise<boolean>;
  updateFAQ: (id: string, updates: Partial<FAQ>) => Promise<boolean>;
  deleteFAQ: (id: string) => Promise<boolean>;
  toggleFAQStatus: (id: string) => Promise<boolean>;

  // Chat methods
  getChatMessages: () => ChatMessage[];
  loadChatMessages: () => Promise<void>;
  addChatMessage: (
    message: Omit<ChatMessage, 'id' | 'timestamp'>
  ) => Promise<boolean>;
  addBroadcastNotification: (broadcastData: {
    message: string;
    createdBy: string;
    createdByName: string;
  }) => void;
  getStaffConversations: (adminUserId: string) => Array<{
    staffUser: User;
    messages: ChatMessage[];
    lastMessage?: ChatMessage;
    unreadCount: number;
  }>;
  getStaffOwnConversations: (staffUserId: string) => ChatMessage[];
  markMessagesAsRead: (chatChannel: string, userId: string) => void;
  initializeChat: (targetUserId: string) => boolean;

  // Broadcast notification methods
  checkLatestBroadcast: () => Promise<void>;
  startBroadcastPolling: () => NodeJS.Timeout;
  stopBroadcastPolling: () => void;
  refreshBroadcastNotifications: () => Promise<void>;
}

export interface ReportStatusHistory {
  id: string;
  status: Report['status'];
  changedBy: string;
  changedAt: string;
  note?: string;
}

export interface ReportResponse {
  id: string;
  message: string;
  reportId: string;
  adminId: string;
  images: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  admin: {
    id: string;
    name: string;
    email: string;
  };
}

export interface ReportAttachment {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'video' | 'document';
  size: number;
  uploadedBy: string;
  uploadedAt: string;
}

export interface LoginType {
  email: string;
  password: string;
}

export interface RegisterType {
  name: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken?: string;
  expiresIn: string;
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: PaginationInfo;
}

export interface ReportsApiResponse extends ApiResponse<Report[]> {
  pagination: PaginationInfo;
}

// Broadcast Room Chat Interfaces
export interface BroadcastMessage {
  id: string;
  message: string;
  userId: string;
  files?: string[];
  user: {
    id: string;
    name: string;
    email: string;
    role?: {
      name: string;
    };
  };
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface BroadcastRoom {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  totalMessages: number;
  totalParticipants: number;
  createdAt: string;
  lastActivity: string;
}

export interface BroadcastStats {
  totalMessages: number;
  totalParticipants: number;
  messagesThisWeek: number;
  activeUsersToday: number;
  recentMessages: Array<{
    id: string;
    message: string;
    user: {
      id: string;
      name: string;
      email: string;
    };
    createdAt: string;
  }>;
}

// Chat room type enum
export type ChatRoomType = 'private' | 'broadcast';

// Combined chat interface for unified handling
export interface UnifiedChat {
  id: string;
  type: ChatRoomType;
  name: string;
  description?: string;
  lastMessage?: ChatMessage | BroadcastMessage;
  unreadCount: number;
  participants?: User[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
