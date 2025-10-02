import { LoginResponse } from '@/types';

// Token management utilities
export class AuthManager {
  private static readonly ACCESS_TOKEN_KEY = 'authToken';
  private static readonly REFRESH_TOKEN_KEY = 'refreshToken';
  private static readonly USER_DATA_KEY = 'userData';

  // Set authentication data from login response
  static setAuthData(loginResponse: LoginResponse): void {
    if (typeof window === 'undefined') return; // Server-side check

    try {
      localStorage.setItem(this.ACCESS_TOKEN_KEY, loginResponse.accessToken);
      localStorage.setItem(this.REFRESH_TOKEN_KEY, loginResponse.refreshToken);
      localStorage.setItem(
        this.USER_DATA_KEY,
        JSON.stringify(loginResponse.user)
      );
    } catch (error) {
      console.error('Error saving auth data:', error);
    }
  }

  // Get access token
  static getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(this.ACCESS_TOKEN_KEY);
  }

  // Get refresh token
  static getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  // Get user data
  static getUserData(): any | null {
    if (typeof window === 'undefined') return null;

    try {
      const userData = localStorage.getItem(this.USER_DATA_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error parsing user data:', error);
      return null;
    }
  }

  // Check if user is authenticated
  static isAuthenticated(): boolean {
    const token = this.getAccessToken();
    const userData = this.getUserData();
    return !!(token && userData);
  }

  // Clear all auth data
  static clearAuthData(): void {
    if (typeof window === 'undefined') return;

    localStorage.removeItem(this.ACCESS_TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.USER_DATA_KEY);
  }

  // Update access token (for refresh token flow)
  static updateAccessToken(newAccessToken: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(this.ACCESS_TOKEN_KEY, newAccessToken);
  }

  // Get authorization headers for API calls
  static getAuthHeaders(): Record<string, string> {
    const token = this.getAccessToken();

    if (!token) {
      throw new Error('No authentication token found');
    }

    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }

  // Get authorization headers for form data
  static getAuthHeadersForFormData(): Record<string, string> {
    const token = this.getAccessToken();

    if (!token) {
      throw new Error('No authentication token found');
    }

    return {
      Authorization: `Bearer ${token}`,
      // Note: Don't set Content-Type for FormData, let the browser set it with boundary
    };
  }

  // Check if user has specific role
  static hasRole(roleName: 'MASTER' | 'ADMIN' | 'STAFF'): boolean {
    const userData = this.getUserData();
    return userData?.role?.name === roleName;
  }

  // Check if user can access resource based on role hierarchy
  static canAccess(requiredRoles: ('MASTER' | 'ADMIN' | 'STAFF')[]): boolean {
    const userData = this.getUserData();
    const userRole = userData?.role?.name;

    if (!userRole) return false;

    return requiredRoles.includes(userRole);
  }

  // Get current user ID
  static getCurrentUserId(): string | null {
    const userData = this.getUserData();
    return userData?.id || null;
  }

  // Get current user role
  static getCurrentUserRole(): string | null {
    const userData = this.getUserData();
    return userData?.role?.name || null;
  }

  // Check if token needs refresh (check expiration)
  static needsTokenRefresh(): boolean {
    const token = this.getAccessToken();
    if (!token) return true;

    try {
      // Decode JWT payload (simple base64 decode without verification)
      const payload = JSON.parse(atob(token.split('.')[1]));
      const currentTime = Math.floor(Date.now() / 1000);

      // Check if token expires in next 5 minutes
      return payload.exp - currentTime < 300;
    } catch (error) {
      console.error('Error checking token expiration:', error);
      return true; // If we can't decode, assume it needs refresh
    }
  }
}

// Role-based access control helper
export const ROLE_PERMISSIONS = {
  MASTER: ['all'], // Master can access everything
  ADMIN: [
    'view_all_reports',
    'manage_reports',
    'view_staff_chats',
    'respond_to_chats',
    'manage_faqs',
    'view_users',
  ],
  STAFF: [
    'view_own_reports',
    'create_reports',
    'send_chat_messages',
    'view_faqs',
  ],
} as const;

export function hasPermission(userRole: string, permission: string): boolean {
  if (userRole === 'MASTER') return true; // Master has all permissions

  const rolePermissions =
    ROLE_PERMISSIONS[userRole as keyof typeof ROLE_PERMISSIONS];
  if (!rolePermissions) return false;

  return rolePermissions.includes(permission as never) || false;
}

// Navigation helper based on user role
export function getDefaultDashboard(userRole: string): string {
  switch (userRole) {
    case 'MASTER':
      return '/dashboard'; // Single dashboard for all roles now
    case 'ADMIN':
      return '/dashboard';
    case 'STAFF':
      return '/dashboard';
    default:
      return '/login';
  }
}

// Route protection helper
export function canAccessRoute(userRole: string, route: string): boolean {
  // Define route permissions
  const routePermissions: Record<string, string[]> = {
    '/dashboard/users': ['MASTER', 'ADMIN'],
    '/dashboard/reports': ['MASTER', 'ADMIN', 'STAFF'],
    '/dashboard/chat': ['MASTER', 'ADMIN', 'STAFF'],
    '/dashboard/create-report': ['STAFF'],
  };

  const allowedRoles = routePermissions[route];

  // If route not defined in permissions, allow access for authenticated users
  if (!allowedRoles) return true;

  return allowedRoles.includes(userRole);
}

export default AuthManager;
