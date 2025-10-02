import { ApiResponse } from '@/types';
import { AuthManager } from '@/lib/authUtils';
import axios from 'axios';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API || 'http://localhost:4500/api/v1';

// Broadcast Message Interface (sesuai dengan backend Prisma schema)
export interface BroadcastMessage {
  id: string;
  message: string;
  userId: string;
  files: string[];
  user: {
    id: string;
    name: string;
    email: string;
    role: {
      name: string;
    };
  };
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

// Broadcast Stats Interface (sesuai dengan backend controller)
export interface BroadcastStats {
  totalBroadcasts: number;
  broadcastsToday: number;
  broadcastsThisWeek: number;
  totalAuthors: number;
  recentBroadcasts: Array<{
    id: string;
    message: string;
    user: {
      id: string;
      name: string;
      email: string;
    };
    createdAt: string;
  }>;
  authorStats: Array<{
    userId: string;
    _count: {
      id: number;
    };
  }>;
}

/**
 * Get all broadcasts (menggunakan endpoint existing /broadcasts)
 */
export const getAllBroadcasts = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<
  ApiResponse<BroadcastMessage[]> & {
    pagination?: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
    };
  }
> => {
  try {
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
      throw new Error(errorData.message || 'Failed to fetch broadcasts');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching broadcasts:', error);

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
      pagination: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: 20,
      },
    };
  }
};

/**
 * Get broadcast by ID (menggunakan endpoint existing /broadcasts/:id)
 */
export const getBroadcastById = async (
  id: string
): Promise<ApiResponse<BroadcastMessage>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/broadcasts/${id}`, {
      method: 'GET',
      headers: AuthManager.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch broadcast');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching broadcast:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
    } as ApiResponse<BroadcastMessage>;
  }
};

/**
 * Create new broadcast (menggunakan endpoint existing /broadcasts)
 * Semua role (STAFF, ADMIN, MASTER) bisa membuat broadcast
 */
export const createBroadcast = async (
  message: string,
  files?: File[],
  notifyUsers?: boolean
): Promise<ApiResponse<BroadcastMessage>> => {
  try {
    const formData = new FormData();
    formData.append('message', message);

    // Add notification flag
    if (notifyUsers !== undefined) {
      formData.append('notifyUsers', notifyUsers.toString());
    }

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
      throw new Error(errorData.message || 'Failed to create broadcast');
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating broadcast:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
    } as ApiResponse<BroadcastMessage>;
  }
};

/**
 * Delete broadcast (menggunakan endpoint existing /broadcasts/:id)
 * Owner (semua role) atau MASTER yang bisa menghapus
 */
export const deleteBroadcast = async (
  id: string
): Promise<ApiResponse<null>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/broadcasts/${id}`, {
      method: 'DELETE',
      headers: AuthManager.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to delete broadcast');
    }

    return await response.json();
  } catch (error) {
    console.error('Error deleting broadcast:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
      data: null,
    };
  }
};

/**
 * Update broadcast (menggunakan endpoint existing /broadcasts/:id)
 * Owner (semua role) atau MASTER yang bisa mengedit
 */
export const updateBroadcast = async (
  id: string,
  message: string,
  files?: File[],
  keepExistingFiles?: boolean
): Promise<ApiResponse<BroadcastMessage>> => {
  try {
    const formData = new FormData();
    formData.append('message', message);

    if (keepExistingFiles !== undefined) {
      formData.append('keepExistingFiles', keepExistingFiles.toString());
    }

    // Add files if provided
    if (files && files.length > 0) {
      files.forEach((file) => {
        formData.append('files', file);
      });
    }

    const response = await fetch(`${API_BASE_URL}/broadcasts/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: AuthManager.getAuthHeaders().Authorization,
        // Don't set Content-Type for FormData, let browser set it
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to update broadcast');
    }

    return await response.json();
  } catch (error) {
    console.error('Error updating broadcast:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
    } as ApiResponse<BroadcastMessage>;
  }
};

/**
 * Get broadcast statistics (MASTER only)
 * Menggunakan endpoint existing /broadcasts/stats
 */
export const getBroadcastStats = async (): Promise<
  ApiResponse<BroadcastStats>
> => {
  try {
    const response = await fetch(`${API_BASE_URL}/broadcasts/stats`, {
      method: 'GET',
      headers: AuthManager.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch broadcast stats');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching broadcast stats:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
      data: {
        totalBroadcasts: 0,
        broadcastsToday: 0,
        broadcastsThisWeek: 0,
        totalAuthors: 0,
        recentBroadcasts: [],
        authorStats: [],
      },
    };
  }
};

// Hapus fungsi yang tidak ada di backend (participants dan join room)

/**
 * Get broadcasts by user (menggunakan endpoint existing /broadcasts/user/:userId)
 * Staff hanya bisa melihat broadcast mereka sendiri
 */
export const getBroadcastsByUser = async (
  userId: string,
  params?: {
    page?: number;
    limit?: number;
  }
): Promise<
  ApiResponse<BroadcastMessage[]> & {
    pagination?: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
    };
  }
> => {
  try {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const response = await fetch(
      `${API_BASE_URL}/broadcasts/user/${userId}?${queryParams.toString()}`,
      {
        method: 'GET',
        headers: AuthManager.getAuthHeaders(),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch user broadcasts');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching user broadcasts:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
      data: [],
      pagination: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: 10,
      },
    };
  }
};

// Helper functions

/**
 * Format broadcast message timestamp
 */
export const formatBroadcastTimestamp = (timestamp: string): string => {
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

/**
 * Check if user can delete broadcast
 * Updated: All roles can delete their own broadcasts
 */
export const canDeleteBroadcast = (
  broadcast: BroadcastMessage,
  currentUserId: string,
  currentUserRole: string
): boolean => {
  // MASTER can delete any broadcast
  if (currentUserRole === 'MASTER') {
    return true;
  }

  // Any user (STAFF, ADMIN, MASTER) can delete their own broadcast
  if (
    ['STAFF', 'ADMIN', 'MASTER'].includes(currentUserRole) &&
    broadcast.userId === currentUserId
  ) {
    return true;
  }

  return false;
};

/**
 * Check if user can edit broadcast
 * Updated: All roles can edit their own broadcasts
 */
export const canEditBroadcast = (
  broadcast: BroadcastMessage,
  currentUserId: string,
  currentUserRole: string
): boolean => {
  // MASTER can edit any broadcast
  if (currentUserRole === 'MASTER') {
    return true;
  }

  // Any user (STAFF, ADMIN, MASTER) can edit their own broadcast
  if (
    ['STAFF', 'ADMIN', 'MASTER'].includes(currentUserRole) &&
    broadcast.userId === currentUserId
  ) {
    return true;
  }

  return false;
};

export const getLatestBroadcasts = async (): Promise<
  ApiResponse<BroadcastMessage>
> => {
  try {
    const response = await fetch(`${API_BASE_URL}/broadcasts/latest`, {
      method: 'GET',
      headers: AuthManager.getAuthHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch broadcast');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching broadcast:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'An error occurred',
    } as ApiResponse<BroadcastMessage>;
  }
};

/**
 * Check if user can create broadcast
 * Updated: All roles can now create broadcasts (STAFF, ADMIN, MASTER)
 */
export const canCreateBroadcast = (currentUserRole: string): boolean => {
  return ['STAFF', 'ADMIN', 'MASTER'].includes(currentUserRole);
};

/**
 * Get file type from filename
 */
export const getFileType = (
  filename: string
): 'image' | 'document' | 'other' => {
  const extension = filename.split('.').pop()?.toLowerCase() || '';

  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(extension)) {
    return 'image';
  }

  if (['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt'].includes(extension)) {
    return 'document';
  }

  return 'other';
};

/**
 * Format file size
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default {
  getAllBroadcasts,
  getBroadcastById,
  createBroadcast,
  updateBroadcast,
  deleteBroadcast,
  getBroadcastStats,
  getBroadcastsByUser,
  formatBroadcastTimestamp,
  canDeleteBroadcast,
  canEditBroadcast,
  canCreateBroadcast,
  getFileType,
  formatFileSize,
};
