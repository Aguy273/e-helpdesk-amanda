import { LoginType, RegisterType, LoginResponse } from '@/types';
import { AuthManager } from '@/lib/authUtils';
import axios from 'axios';

const URL = process.env.NEXT_PUBLIC_API || 'http://localhost:4500/api/v1';

export async function register(data: RegisterType) {
  try {
    const response = await axios.post(`${URL}/register`, data);

    return response.data;
  } catch (error) {
    console.error('Registration error:', error);
    return {
      success: false,
      message: 'Registration failed',
      data: null,
    };
  }
}

export async function login(data: LoginType) {
  console.log('check url:', URL + '/login');

  try {
    const response = await axios.post(`${URL}/login`, data);
    console.log('Login response data:', response.data);

    // Check if login successful and has required data
    if (response.data.success && response.data.data) {
      const loginData: LoginResponse = response.data.data;

      // Use AuthManager to store auth data
      AuthManager.setAuthData(loginData);
    }

    return {
      success: response.data.success,
      message: response.data.message,
      data: response.data.data,
    };
  } catch (error: any) {
    console.error('Login error:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Login failed',
      data: null,
    };
  }
}

export async function logout() {
  try {
    // Clear all auth data using AuthManager
    AuthManager.clearAuthData();

    return {
      success: true,
      message: 'Logout successful',
    };
  } catch (error) {
    console.error('Logout error:', error);
    return {
      success: false,
      message: 'Logout failed',
    };
  }
}

export async function refreshAuthToken() {
  try {
    const refreshToken = AuthManager.getRefreshToken();

    if (!refreshToken) {
      throw new Error('No refresh token found');
    }

    const response = await axios.post(`${URL}/refresh`, {
      refreshToken,
    });

    if (response.data.success && response.data.data) {
      const { accessToken, refreshToken: newRefreshToken } = response.data.data;

      // Update access token
      if (accessToken) {
        AuthManager.updateAccessToken(accessToken);
      }

      // Update refresh token if provided
      if (newRefreshToken) {
        localStorage.setItem('refreshToken', newRefreshToken);
      }

      return {
        success: true,
        message: 'Token refreshed successfully',
        data: response.data.data,
      };
    }

    throw new Error('Invalid refresh response');
  } catch (error: any) {
    console.error('Token refresh error:', error);

    // If refresh fails, clear all auth data
    AuthManager.clearAuthData();

    return {
      success: false,
      message: error.response?.data?.message || 'Token refresh failed',
      data: null,
    };
  }
}

// Helper function to get current user from localStorage
export function getCurrentUser() {
  return AuthManager.getUserData();
}

// Helper function to get auth token
export function getAuthToken() {
  return AuthManager.getAccessToken();
}

// Helper function to check if user is authenticated
export function isAuthenticated() {
  return AuthManager.isAuthenticated();
}
