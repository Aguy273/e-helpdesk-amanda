import { ApiResponse } from '@/types';
import { AuthManager } from '@/lib/authUtils';
import { BroadcastMessage } from './broadcasts';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API || 'http://localhost:4500/api/v1';

export interface ChatMessage {
  id: string;
  message: string;
  isFromUser: boolean;
  admin?: {
    id: string;
    name: string;
    email: string;
    role?: {
      name: string;
    };
  };
  createdAt: string;
  updatedAt: string;
}

export interface ChatUser {
  id: string;
  name: string;
  email: string;
  role: {
    name: string;
  };
}

export interface ChatConversation {
  user: ChatUser;
  messages: ChatMessage[];
}

export interface ChatStats {
  totalChats: number;
  totalResponses: number;
  activeUsersThisWeek: number;
  recentChats: Array<{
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

// Extended interface to include broadcast room
export interface ExtendedChatConversation extends ChatConversation {
  isBroadcastRoom?: boolean;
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
  participants?: ChatUser[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Get all chats (role-based filtering applied on backend)
export const getAllChats = async (
  search?: string
): Promise<ApiResponse<ChatConversation[]>> => {
  try {
    const params = new URLSearchParams();
    if (search) {
      params.append('search', search);
    }

    const response = await fetch(`${API_BASE_URL}/chats?${params.toString()}`, {
      method: 'GET',
      headers: AuthManager.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch chats');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching chats:', error);

    // Check if it's an auth error and clear auth data
    if (
      error instanceof Error &&
      error.message === 'No authentication token found'
    ) {
      AuthManager.clearAuthData();
    }

    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
      data: [],
    };
  }
};

// Get conversation for specific user (with proper authorization)
export const getUserConversation = async (
  userId: string
): Promise<
  ApiResponse<{
    user: ChatUser;
    messages: ChatMessage[];
  }>
> => {
  try {
    const response = await fetch(`${API_BASE_URL}/chats/user/${userId}`, {
      method: 'GET',
      headers: AuthManager.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch conversation');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching conversation:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
      data: {
        user: { id: '', name: '', email: '', role: { name: '' } },
        messages: [],
      },
    };
  }
};

// Get current user's conversations
export const getMyConversations = async (): Promise<
  ApiResponse<{
    messages: ChatMessage[];
  }>
> => {
  try {
    const response = await fetch(`${API_BASE_URL}/chats/my-conversations`, {
      method: 'GET',
      headers: AuthManager.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch my conversations');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching my conversations:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
      data: {
        messages: [],
      },
    };
  }
};

// Send message from user (staff)
export const sendMessage = async (
  message: string
): Promise<ApiResponse<ChatMessage>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/chats/send`, {
      method: 'POST',
      headers: AuthManager.getAuthHeaders(),
      body: JSON.stringify({ message }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to send message');
    }

    return await response.json();
  } catch (error) {
    console.error('Error sending message:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
    } as ApiResponse<ChatMessage>;
  }
};

// Send response from admin
export const sendResponse = async (
  chatId: string,
  message: string
): Promise<ApiResponse<ChatMessage>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/chats/response`, {
      method: 'POST',
      headers: AuthManager.getAuthHeaders(),
      body: JSON.stringify({ chatId, message }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to send response');
    }

    return await response.json();
  } catch (error) {
    console.error('Error sending response:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
    } as ApiResponse<ChatMessage>;
  }
};

// Get chat statistics (master only)
export const getChatStats = async (): Promise<ApiResponse<ChatStats>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/chats/stats`, {
      method: 'GET',
      headers: AuthManager.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch chat statistics');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching chat stats:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
      data: {
        totalChats: 0,
        totalResponses: 0,
        activeUsersThisWeek: 0,
        recentChats: [],
      },
    };
  }
};

// Delete message (soft delete)
export const deleteMessage = async (
  id: string,
  type: 'chat' | 'response'
): Promise<ApiResponse<null>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/chats/${id}?type=${type}`, {
      method: 'DELETE',
      headers: AuthManager.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to delete message');
    }

    return await response.json();
  } catch (error) {
    console.error('Error deleting message:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
      data: null,
    };
  }
};

// Helper function to check if user can access specific conversation
export const canAccessConversation = (
  currentUserRole: string,
  currentUserId: string,
  conversationUserId: string,
  hasParticipated: boolean = false
): boolean => {
  if (currentUserRole === 'MASTER') {
    return true; // Master can access all conversations
  }

  if (currentUserRole === 'STAFF') {
    return currentUserId === conversationUserId; // Staff can only access their own
  }

  if (currentUserRole === 'ADMIN') {
    // Admin can access if they are the conversation owner or have participated in it
    return currentUserId === conversationUserId || hasParticipated;
  }

  return false;
};

// Helper function to format chat timestamp
export const formatChatTimestamp = (timestamp: string): string => {
  const date = new Date(timestamp);
  const now = new Date();
  const diffInMinutes = Math.floor(
    (now.getTime() - date.getTime()) / (1000 * 60)
  );

  if (diffInMinutes < 1) return 'Baru saja';
  if (diffInMinutes < 60) return `${diffInMinutes} menit lalu`;
  if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} jam lalu`;
  if (diffInMinutes < 10080)
    return `${Math.floor(diffInMinutes / 1440)} hari lalu`;

  // More than a week ago, show actual date
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
};

// Helper function to get unread messages count
export const getUnreadMessagesCount = (
  messages: ChatMessage[],
  currentUserId: string
): number => {
  return messages.filter(
    (msg) =>
      !msg.isFromUser && // Message is from admin
      msg.createdAt >
        (localStorage.getItem(`lastReadChat_${currentUserId}`) || '1970-01-01')
  ).length;
};

// Helper function to mark messages as read
export const markMessagesAsRead = (userId: string): void => {
  localStorage.setItem(`lastReadChat_${userId}`, new Date().toISOString());
};

// Helper function to mark broadcast messages as read
export const markBroadcastMessagesAsRead = (): void => {
  localStorage.setItem('lastReadBroadcast', new Date().toISOString());
};

// Get available chat rooms including broadcast as a special room
export const getAvailableChatRooms = async (): Promise<
  ApiResponse<UnifiedChat[]>
> => {
  try {
    // Get regular chats
    const chatsResponse = await getAllChats();
    const broadcastsResponse = await fetch(
      `${API_BASE_URL}/broadcasts?limit=1`,
      {
        method: 'GET',
        headers: AuthManager.getAuthHeaders(),
      }
    );

    const rooms: UnifiedChat[] = [];

    // Add broadcast room as first room
    if (broadcastsResponse.ok) {
      const broadcastData = await broadcastsResponse.json();
      const lastBroadcast = broadcastData.data?.[0];

      rooms.push({
        id: 'broadcast-room',
        type: 'broadcast',
        name: 'Broadcast Room',
        description: 'Room untuk informasi dan pengumuman umum',
        lastMessage: lastBroadcast,
        unreadCount: 0, // TODO: Implement unread count
        participants: [],
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    // Add private chat rooms
    if (chatsResponse.success && chatsResponse.data) {
      chatsResponse.data.forEach((conversation) => {
        const lastMessage =
          conversation.messages?.[conversation.messages.length - 1];
        rooms.push({
          id: conversation.user.id,
          type: 'private',
          name: conversation.user.name,
          description: `Chat dengan ${conversation.user.name}`,
          lastMessage: lastMessage,
          unreadCount: 0, // TODO: Implement unread count
          participants: [conversation.user],
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: lastMessage?.updatedAt || new Date().toISOString(),
        });
      });
    }

    return {
      success: true,
      message: 'Chat rooms retrieved successfully',
      data: rooms,
    };
  } catch (error) {
    console.error('Error fetching chat rooms:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
      data: [],
    };
  }
};

// Get messages for a specific chat room (private or broadcast)
export const getChatRoomMessages = async (
  roomId: string,
  roomType: ChatRoomType,
  params?: {
    page?: number;
    limit?: number;
    search?: string;
  }
): Promise<
  ApiResponse<(ChatMessage | BroadcastMessage)[]> & {
    pagination?: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
    };
  }
> => {
  try {
    if (roomType === 'broadcast') {
      // Use broadcasts endpoint for broadcast room
      const queryParams = new URLSearchParams();
      if (params?.page) queryParams.append('page', params.page.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.search) queryParams.append('search', params.search);

      const response = await fetch(
        `${API_BASE_URL}/broadcasts?${queryParams.toString()}`,
        {
          method: 'GET',
          headers: AuthManager.getAuthHeaders(),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || 'Failed to fetch broadcast messages'
        );
      }

      return await response.json();
    } else {
      // Use existing private chat endpoint
      const response = await getUserConversation(roomId);
      if (response.success) {
        return {
          success: true,
          message: 'Messages retrieved successfully',
          data: response.data.messages,
          pagination: {
            currentPage: 1,
            totalPages: 1,
            totalItems: response.data.messages.length,
            itemsPerPage: response.data.messages.length,
          },
        };
      }

      return {
        success: false,
        message: response.message,
        data: [],
        pagination: {
          currentPage: 1,
          totalPages: 1,
          totalItems: 0,
          itemsPerPage: 20,
        },
      };
    }
  } catch (error) {
    console.error('Error fetching room messages:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
      data: [],
      pagination: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: 20,
      },
    };
  }
};

// Send message to specific chat room
export const sendChatRoomMessage = async (
  roomId: string,
  roomType: ChatRoomType,
  message: string,
  files?: File[]
): Promise<ApiResponse<ChatMessage | BroadcastMessage>> => {
  try {
    if (roomType === 'broadcast') {
      // Use broadcasts endpoint for broadcast room
      const formData = new FormData();
      formData.append('message', message);

      // Add files if provided
      if (files && files.length > 0) {
        files.forEach((file) => {
          formData.append('files', file);
        });
      }

      const response = await fetch(`${API_BASE_URL}/broadcasts`, {
        method: 'POST',
        headers: {
          Authorization: AuthManager.getAuthHeaders().Authorization,
          // Don't set Content-Type for FormData, let browser set it
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || 'Failed to send broadcast message'
        );
      }

      return await response.json();
    } else {
      // Use existing private chat send message
      return await sendMessage(message);
    }
  } catch (error) {
    console.error('Error sending room message:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
    } as ApiResponse<ChatMessage | BroadcastMessage>;
  }
};

// Get unread broadcast messages count
export const getUnreadBroadcastCount = (): number => {
  const lastRead = localStorage.getItem('lastReadBroadcast');
  if (!lastRead) return 0;

  // This would need to be implemented with actual broadcast messages
  // For now, return 0 as placeholder
  return 0;
};

// Check if user has access to specific chat room
export const hasAccessToChatRoom = (
  roomType: ChatRoomType,
  currentUserRole: string,
  roomData?: any
): boolean => {
  if (roomType === 'broadcast') {
    // All authenticated users can access broadcast room
    return true;
  }

  if (roomType === 'private') {
    // Private chat access depends on user role and participation
    if (currentUserRole === 'MASTER') {
      return true; // Master can access all private chats
    }

    if (currentUserRole === 'STAFF') {
      // Staff can only access their own conversations
      return roomData?.userId === roomData?.currentUserId;
    }

    if (currentUserRole === 'ADMIN') {
      // Admin can access conversations they participate in
      return (
        roomData?.userId === roomData?.currentUserId ||
        roomData?.hasParticipated
      );
    }
  }

  return false;
};

export default {
  getAllChats,
  getUserConversation,
  getMyConversations,
  sendMessage,
  sendResponse,
  getChatStats,
  deleteMessage,
  canAccessConversation,
  formatChatTimestamp,
  getUnreadMessagesCount,
  markMessagesAsRead,
  markBroadcastMessagesAsRead,
  getAvailableChatRooms,
  getChatRoomMessages,
  sendChatRoomMessage,
  getUnreadBroadcastCount,
  hasAccessToChatRoom,
};
