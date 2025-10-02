import axios from 'axios';
import { FAQ, FAQItem, ApiResponse } from '@/types';

const URL = process.env.NEXT_PUBLIC_API;

if (!URL) {
  throw new Error('NEXT_PUBLIC_API is not defined in environment variables');
}

// Helper function to get authorization headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('authToken');
  if (!token) {
    throw new Error('No authentication token found');
  }
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

// Get all FAQs (for admin/master to manage all FAQs)
export const getAllFAQs = async (params?: {
  search?: string;
  type?: 'TEXT' | 'ARTICLE' | 'FILE';
}): Promise<ApiResponse<FAQItem[]>> => {
  try {
    const queryParams = new URLSearchParams();

    if (params?.search) {
      queryParams.append('search', params.search);
    }

    if (params?.type) {
      queryParams.append('type', params.type);
    }

    const response = await axios.get(`${URL}/faqs?${queryParams.toString()}`, {
      headers: getAuthHeaders(),
    });

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
    };
  } catch (error: any) {
    console.error('Error fetching FAQs:', error);
    return {
      success: false,
      message:
        error.response?.data?.message ||
        error.message ||
        'Failed to fetch FAQs',
      data: [],
    };
  }
}; // Get active FAQs (for staff to view) - just alias to getAllFAQs since backend doesn't have isActive
export const getActiveFAQs = async (params?: {
  search?: string;
  type?: 'TEXT' | 'ARTICLE' | 'FILE';
}): Promise<ApiResponse<FAQItem[]>> => {
  return getAllFAQs(params);
};

// Get FAQ by ID
export const getFAQById = async (
  id: string
): Promise<ApiResponse<FAQItem | null>> => {
  try {
    const response = await axios.get(`${URL}/faqs/${id}`);

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
    };
  } catch (error: any) {
    console.error('Error fetching FAQ:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'FAQ not found',
      data: null,
    };
  }
};

// Create new FAQ (admin/master only)
export const createFAQ = async (faqData: {
  question: string;
  answer: string;
  category?: string;
  type?: 'TEXT' | 'ARTICLE' | 'FILE';
  content?: string;
  files?: File[];
  createdBy: string;
}): Promise<ApiResponse<FAQItem | null>> => {
  try {
    const formData = new FormData();

    // Append basic fields
    formData.append('question', faqData.question);
    formData.append('answer', faqData.answer);
    formData.append('createdBy', faqData.createdBy);

    if (faqData.category) {
      formData.append('category', faqData.category);
    }

    if (faqData.type) {
      formData.append('type', faqData.type);
    }

    if (faqData.content) {
      formData.append('content', faqData.content);
    }

    // Append files if provided (using 'faqFiles' as fieldname)
    if (faqData.files && faqData.files.length > 0) {
      faqData.files.forEach((file) => {
        formData.append('faqFiles', file);
      });
    }

    const response = await axios.post(`${URL}/faqs`, formData);

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
    };
  } catch (error: any) {
    console.error('Error creating FAQ:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to create FAQ',
      data: null,
    };
  }
};

// Update FAQ (admin/master only)
export const updateFAQ = async (
  id: string,
  updates: Partial<{
    question: string;
    answer: string;
    category: string;
    type: 'TEXT' | 'ARTICLE' | 'FILE';
    content: string;
    files?: File[];
    keepExistingFiles?: boolean;
  }>
): Promise<ApiResponse<FAQItem | null>> => {
  try {
    const formData = new FormData();

    // Append updated fields
    if (updates.question) {
      formData.append('question', updates.question);
    }

    if (updates.answer) {
      formData.append('answer', updates.answer);
    }

    if (updates.category) {
      formData.append('category', updates.category);
    }

    if (updates.type) {
      formData.append('type', updates.type);
    }

    if (updates.content) {
      formData.append('content', updates.content);
    }

    // Handle keepExistingFiles flag
    if (updates.keepExistingFiles !== undefined) {
      formData.append(
        'keepExistingFiles',
        updates.keepExistingFiles.toString()
      );
    }

    // Append new files if provided (using 'faqFiles' as fieldname to match backend)
    if (updates.files && updates.files.length > 0) {
      updates.files.forEach((file) => {
        formData.append('faqFiles', file);
      });
    }

    console.log('form data yang dikirim:', {
      question: updates.question,
      answer: updates.answer,
      category: updates.category,
      type: updates.type,
      content: updates.content,
      keepExistingFiles: updates.keepExistingFiles,
      filesCount: updates.files?.length || 0,
    });

    const response = await axios.put(`${URL}/faqs/${id}`, formData);

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
    };
  } catch (error: any) {
    console.error('Error updating FAQ:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to update FAQ',
      data: null,
    };
  }
};

// Delete FAQ (soft delete - admin/master only)
export const deleteFAQ = async (id: string): Promise<ApiResponse<null>> => {
  try {
    const response = await axios.delete(`${URL}/faqs/${id}`);

    return {
      success: response.data.success,
      message: response.data.message,
      data: null,
    };
  } catch (error: any) {
    console.error('Error deleting FAQ:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to delete FAQ',
      data: null,
    };
  }
};

// Toggle FAQ status (activate/deactivate)
export const toggleFAQStatus = async (
  id: string
): Promise<ApiResponse<FAQItem | null>> => {
  try {
    const response = await axios.patch(`${URL}/faqs/${id}/toggle-status`);

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
    };
  } catch (error: any) {
    console.error('Error toggling FAQ status:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to toggle FAQ status',
      data: null,
    };
  }
};

// Get FAQ statistics (for master dashboard)
export const getFAQStats = async (): Promise<
  ApiResponse<{
    totalFAQs: number;
    activeFAQs: number;
    inactiveFAQs: number;
    totalCategories: number;
    recentFAQs: FAQItem[];
  }>
> => {
  try {
    const response = await axios.get(`${URL}/faqs/stats`);

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
    };
  } catch (error: any) {
    console.error('Error fetching FAQ stats:', error);
    return {
      success: false,
      message:
        error.response?.data?.message || 'Failed to fetch FAQ statistics',
      data: {
        totalFAQs: 0,
        activeFAQs: 0,
        inactiveFAQs: 0,
        totalCategories: 0,
        recentFAQs: [],
      },
    };
  }
};

// Get FAQ categories
export const getFAQCategories = async (): Promise<ApiResponse<string[]>> => {
  try {
    const response = await axios.get(`${URL}/faqs/categories`);

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
    };
  } catch (error: any) {
    console.error('Error fetching FAQ categories:', error);
    return {
      success: false,
      message:
        error.response?.data?.message || 'Failed to fetch FAQ categories',
      data: [],
    };
  }
};

// Create FAQ with file upload support
export const createFAQWithFiles = async (
  faqData: {
    question: string;
    answer: string;
    category?: string;
    type?: 'TEXT' | 'ARTICLE' | 'FILE';
    content?: string;
    createdBy: string;
  },
  files?: File[]
): Promise<ApiResponse<FAQItem | null>> => {
  try {
    const formData = new FormData();

    // Append basic fields
    formData.append('question', faqData.question);
    formData.append('answer', faqData.answer);
    formData.append('createdBy', faqData.createdBy);

    if (faqData.category) {
      formData.append('category', faqData.category);
    }

    if (faqData.type) {
      formData.append('type', faqData.type);
    }

    if (faqData.content) {
      formData.append('content', faqData.content);
    }

    // Append files if provided (using 'faqFiles' as fieldname)
    if (files && files.length > 0) {
      files.forEach((file) => {
        formData.append('faqFiles', file);
      });
    }

    const response = await axios.post(`${URL}/faqs`, formData);

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
    };
  } catch (error: any) {
    console.error('Error creating FAQ with files:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to create FAQ',
      data: null,
    };
  }
};

// Update FAQ with file upload support
export const updateFAQWithFiles = async (
  id: string,
  updates: Partial<{
    question: string;
    answer: string;
    category: string;
    type: 'TEXT' | 'ARTICLE' | 'FILE';
    content: string;
  }>,
  files?: File[],
  keepExistingFiles?: boolean
): Promise<ApiResponse<FAQItem | null>> => {
  try {
    const formData = new FormData();

    // Append updated fields
    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined) {
        formData.append(key, value);
      }
    });

    // Handle keepExistingFiles flag
    if (keepExistingFiles !== undefined) {
      formData.append('keepExistingFiles', keepExistingFiles.toString());
    }

    // Append new files if provided (using 'faqFiles' as fieldname)
    if (files && files.length > 0) {
      files.forEach((file) => {
        formData.append('faqFiles', file);
      });
    }

    const response = await axios.put(`${URL}/faqs/${id}`, formData);

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
    };
  } catch (error: any) {
    console.error('Error updating FAQ with files:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to update FAQ',
      data: null,
    };
  }
};
