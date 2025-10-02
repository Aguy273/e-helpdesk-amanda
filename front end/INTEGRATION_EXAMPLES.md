// Example: How to integrate backend login response with Amanda Helpdesk

/_
Backend Login Response Example:
{
"success": true,
"message": "Login successful",
"data": {
"user": {
"id": "d7f7cc91-4a22-4f7f-b059-a1c6dff82d64",
"email": "admin@amanda.com",
"name": "Administrator",
"phone": "818-392-6639 x3372",
"hireDate": "2025-03-09T03:41:21.607Z",
"role": {
"id": "cmg107kt10000opkckb4oeakf",
"name": "ADMIN",
"createdAt": "2025-09-26T15:35:47.221Z",
"updatedAt": "2025-09-26T15:35:47.221Z",
"deletedAt": null
},
"deletedAt": null,
"updatedAt": "2025-09-26T15:35:48.065Z",
"createdAt": "2025-09-26T15:35:48.065Z"
},
"accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
"refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
"expiresIn": "24h"
}
}
_/

import { AuthManager, getDefaultDashboard, canAccessRoute } from '@/lib/authUtils';
import { login } from '@/services/auth';
import { getAllChats, getUserConversation, sendMessage } from '@/services/chats';
import { getReports, createReport } from '@/services/reports';
import { getAllUsers } from '@/services/users';
import { getAllFAQs } from '@/services/faqs';

// ====== LOGIN INTEGRATION EXAMPLE ======

export async function handleUserLogin(email: string, password: string) {
try {
// Call the login API
const response = await login({ email, password });

    if (!response.success) {
      throw new Error(response.message);
    }

    // The login function already handles token storage via AuthManager
    const userData = response.data.user;

    // You can now use the user data
    console.log('Logged in user:', userData);
    console.log('User role:', userData.role.name);
    console.log('User ID:', userData.id);

    // Redirect to appropriate dashboard
    const dashboardUrl = getDefaultDashboard(userData.role.name);
    window.location.href = dashboardUrl;

    return { success: true, user: userData };

} catch (error) {
console.error('Login failed:', error);
return {
success: false,
message: error instanceof Error ? error.message : 'Login failed'
};
}
}

// ====== ROLE-BASED ACCESS EXAMPLES ======

export async function accessChatFeature() {
try {
// Check if user is authenticated
if (!AuthManager.isAuthenticated()) {
throw new Error('User not authenticated');
}

    // Get user role
    const userRole = AuthManager.getCurrentUserRole();
    const userId = AuthManager.getCurrentUserId();

    console.log('Current user role:', userRole);

    // Role-based chat access
    switch (userRole) {
      case 'STAFF':
        // Staff can only send messages to admin/master
        const myChats = await getUserConversation(userId!);
        console.log('My chats:', myChats);

        // Send a message
        await sendMessage('Hello, I need help with printer issue');
        break;

      case 'ADMIN':
      case 'MASTER':
        // Admin/Master can see all chat conversations
        const allChats = await getAllChats();
        console.log('All chats:', allChats);
        break;

      default:
        throw new Error('Invalid role for chat access');
    }

} catch (error) {
console.error('Chat access failed:', error);

    // If auth error, redirect to login
    if (error instanceof Error && error.message.includes('authentication')) {
      window.location.href = '/login';
    }

}
}

export async function accessReportsFeature() {
try {
const userRole = AuthManager.getCurrentUserRole();
const userId = AuthManager.getCurrentUserId();

    switch (userRole) {
      case 'STAFF':
        // Staff can only see their own reports
        const myReports = await getReports(1, 10, undefined, userId!);
        console.log('My reports:', myReports);

        // Create new report
        const newReport = await createReport({
          title: 'Network Issue',
          description: 'Internet connection is slow in my area',
          userId: userId!
        });
        console.log('Created report:', newReport);
        break;

      case 'ADMIN':
      case 'MASTER':
        // Admin/Master can see all reports
        const allReports = await getReports();
        console.log('All reports:', allReports);
        break;
    }

} catch (error) {
console.error('Reports access failed:', error);
}
}

export async function accessUsersFeature() {
try {
const userRole = AuthManager.getCurrentUserRole();

    // Only admin and master can access user management
    if (!canAccessRoute(userRole!, '/dashboard/users')) {
      throw new Error('Insufficient permissions to access user management');
    }

    const users = await getAllUsers();
    console.log('All users:', users);

} catch (error) {
console.error('Users access failed:', error);
}
}

export async function accessFAQsFeature() {
try {
const userRole = AuthManager.getCurrentUserRole();

    switch (userRole) {
      case 'STAFF':
        // Staff can only view FAQs
        const activeFAQs = await getAllFAQs();
        console.log('Available FAQs:', activeFAQs);
        break;

      case 'ADMIN':
      case 'MASTER':
        // Admin/Master can manage FAQs
        const allFAQs = await getAllFAQs();
        console.log('All FAQs for management:', allFAQs);
        break;
    }

} catch (error) {
console.error('FAQs access failed:', error);
}
}

// ====== TOKEN REFRESH EXAMPLE ======

export async function checkAndRefreshToken() {
try {
// Check if token needs refresh
if (AuthManager.needsTokenRefresh()) {
console.log('Token needs refresh...');

      const { refreshAuthToken } = await import('@/services/auth');
      const refreshResult = await refreshAuthToken();

      if (refreshResult.success) {
        console.log('Token refreshed successfully');
      } else {
        console.log('Token refresh failed, redirecting to login');
        window.location.href = '/login';
      }
    }

} catch (error) {
console.error('Token refresh error:', error);
window.location.href = '/login';
}
}

// ====== LOGOUT EXAMPLE ======

export async function handleUserLogout() {
try {
const { logout } = await import('@/services/auth');
await logout();

    // Redirect to login page
    window.location.href = '/login';

} catch (error) {
console.error('Logout failed:', error);
}
}

// ====== USAGE EXAMPLES IN COMPONENTS ======

/\*
// In a React component:
import { useEffect } from 'react';
import { AuthManager } from '@/lib/authUtils';

export default function DashboardComponent() {
useEffect(() => {
// Check authentication on component mount
if (!AuthManager.isAuthenticated()) {
window.location.href = '/login';
return;
}

    // Load data based on user role
    const userRole = AuthManager.getCurrentUserRole();
    loadDataForRole(userRole);

}, []);

const loadDataForRole = async (role: string) => {
try {
switch (role) {
case 'STAFF':
await accessReportsFeature();
await accessFAQsFeature();
break;
case 'ADMIN':
await accessChatFeature();
await accessReportsFeature();
await accessFAQsFeature();
break;
case 'MASTER':
await accessChatFeature();
await accessReportsFeature();
await accessUsersFeature();
await accessFAQsFeature();
break;
}
} catch (error) {
console.error('Failed to load data:', error);
}
};

// ... rest of component
}
\*/

// ====== API INTERCEPTOR EXAMPLE ======

/\*
// You can also create an axios interceptor for automatic token handling:
import axios from 'axios';
import { AuthManager } from '@/lib/authUtils';

// Request interceptor to add auth headers
axios.interceptors.request.use(
(config) => {
const token = AuthManager.getAccessToken();
if (token) {
config.headers.Authorization = `Bearer ${token}`;
}
return config;
},
(error) => Promise.reject(error)
);

// Response interceptor to handle auth errors
axios.interceptors.response.use(
(response) => response,
async (error) => {
if (error.response?.status === 401) {
// Try to refresh token
if (AuthManager.needsTokenRefresh()) {
try {
const { refreshAuthToken } = await import('@/services/auth');
await refreshAuthToken();

          // Retry the original request
          return axios.request(error.config);
        } catch (refreshError) {
          // Refresh failed, redirect to login
          AuthManager.clearAuthData();
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);

}
);
\*/

export default {
handleUserLogin,
accessChatFeature,
accessReportsFeature,
accessUsersFeature,
accessFAQsFeature,
checkAndRefreshToken,
handleUserLogout
};
