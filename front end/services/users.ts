import axios from 'axios';
import type { ApiResponse, User, Role, PaginationInfo } from '@/types';

const URL = process.env.NEXT_PUBLIC_API || 'http://localhost:4500/api/v1';

// Get auth token helper
const getAuthToken = () => {
  const token = localStorage.getItem('authToken');
  if (!token) {
    throw new Error('No authentication token found');
  }
  return token;
};

// Handle API errors
const handleApiError = (error: any, defaultMessage: string) => {
  console.error(defaultMessage, error);

  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (error.message) {
    return error.message;
  }

  return 'Unknown error occurred';
};

// Get all users with pagination and filtering
export const getAllUsers = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
  roleFilter?: string;
}): Promise<ApiResponse<User[]> & { pagination?: PaginationInfo }> => {
  try {
    const token = getAuthToken();

    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.roleFilter) queryParams.append('roleFilter', params.roleFilter);

    const response = await axios.get(
      `${URL}/users${
        queryParams.toString() ? `?${queryParams.toString()}` : ''
      }`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );

    return {
      success: true,
      message: response.data.message || 'Users fetched successfully',
      data: response.data.data || [],
      pagination: response.data.pagination,
    };
  } catch (error: any) {
    const errorMessage = handleApiError(error, 'Error fetching users');
    return {
      success: false,
      message: errorMessage,
      data: [],
    };
  }
};

// Get user by ID
export const getUserById = async (id: string): Promise<ApiResponse<User>> => {
  try {
    const token = getAuthToken();

    const response = await axios.get(`${URL}/users/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      timeout: 5000,
    });

    return {
      success: true,
      message: response.data.message || 'User fetched successfully',
      data: response.data.data,
    };
  } catch (error: any) {
    const errorMessage = handleApiError(error, 'Error fetching user');
    return {
      success: false,
      message: errorMessage,
      data: {} as User,
    };
  }
};

// Create new user
export const createUser = async (params: {
  name: string;
  email: string;
  phone?: string;
  password: string;
  roleId: string;
  hireDate?: string;
}): Promise<ApiResponse<User>> => {
  try {
    const token = getAuthToken();

    const response = await axios.post(`${URL}/users`, params, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    return {
      success: true,
      message: response.data.message || 'User created successfully',
      data: response.data.data,
    };
  } catch (error: any) {
    const errorMessage = handleApiError(error, 'Error creating user');
    return {
      success: false,
      message: errorMessage,
      data: {} as User,
    };
  }
};

// Update user
export const updateUser = async (
  id: string,
  params: {
    name?: string;
    email?: string;
    phone?: string;
    password?: string;
    roleId?: string;
    hireDate?: string;
  }
): Promise<ApiResponse<User>> => {
  try {
    const token = getAuthToken();

    const response = await axios.put(`${URL}/users/${id}`, params, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    return {
      success: true,
      message: response.data.message || 'User updated successfully',
      data: response.data.data,
    };
  } catch (error: any) {
    const errorMessage = handleApiError(error, 'Error updating user');
    return {
      success: false,
      message: errorMessage,
      data: {} as User,
    };
  }
};

// Delete user (soft delete)
export const deleteUser = async (id: string): Promise<ApiResponse<null>> => {
  try {
    const token = getAuthToken();

    const response = await axios.delete(`${URL}/users/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      timeout: 5000,
    });

    return {
      success: true,
      message: response.data.message || 'User deleted successfully',
      data: null,
    };
  } catch (error: any) {
    const errorMessage = handleApiError(error, 'Error deleting user');
    return {
      success: false,
      message: errorMessage,
      data: null,
    };
  }
};

// Get available roles that current user can assign
export const getAvailableRoles = async (): Promise<ApiResponse<Role[]>> => {
  try {
    const token = getAuthToken();

    const response = await axios.get(`${URL}/users/available-roles`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      timeout: 5000,
    });

    return {
      success: true,
      message: response.data.message || 'Available roles fetched successfully',
      data: response.data.data || [],
    };
  } catch (error: any) {
    const errorMessage = handleApiError(
      error,
      'Error fetching available roles'
    );
    return {
      success: false,
      message: errorMessage,
      data: [],
    };
  }
};

// Get user statistics
export const getUserStats = async (): Promise<
  ApiResponse<{
    totalUsers: number;
    usersByRole: Array<{ roleName: string; count: number }>;
    recentUsers: number;
  }>
> => {
  try {
    const token = getAuthToken();

    const response = await axios.get(`${URL}/users/stats`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      timeout: 5000,
    });

    return {
      success: true,
      message: response.data.message || 'User statistics fetched successfully',
      data: response.data.data,
    };
  } catch (error: any) {
    const errorMessage = handleApiError(
      error,
      'Error fetching user statistics'
    );
    return {
      success: false,
      message: errorMessage,
      data: {
        totalUsers: 0,
        usersByRole: [],
        recentUsers: 0,
      },
    };
  }
};
