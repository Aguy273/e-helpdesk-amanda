import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  UserStore,
  User,
  Report,
  Notification,
  FAQ,
  ChatMessage,
} from '@/types';

// Store will be populated from backend APIs
// No more dummy data - all data will be fetched from backend services

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      allUsers: [],
      reports: [],
      notifications: [],
      faqs: [],
      chatMessages: [],
      broadcastPollingInterval: null,

      // Auth methods
      login: async (email: string, password: string) => {
        try {
          const { login: loginAPI } = await import('@/services/auth');
          const response = await loginAPI({ email, password });

          if (response.success && response.data) {
            const userData = response.data.user;
            set({ user: userData, isAuthenticated: true });

            // Start polling for broadcast notifications after login
            setTimeout(() => {
              get().startBroadcastPolling();
            }, 2000); // Delay 2 seconds to ensure initial data is loaded

            return true;
          }
          return false;
        } catch (error) {
          console.error('Login error:', error);
          return false;
        }
      },

      loginWithBackendData: (userData: User) => {
        set({ user: userData, isAuthenticated: true });
      },

      // Check and restore auth from localStorage
      checkAuth: async () => {
        try {
          const { getCurrentUser, isAuthenticated: isAuth } = await import(
            '@/services/auth'
          );

          if (isAuth()) {
            const userData = getCurrentUser();
            if (userData) {
              set({ user: userData, isAuthenticated: true });
              // Load initial data after auth is restored
              await get().loadInitialData();

              // Start polling for broadcast notifications
              setTimeout(() => {
                get().startBroadcastPolling();
              }, 2000);

              return true;
            }
          }

          // Clear state if not authenticated
          set({
            user: null,
            isAuthenticated: false,
            allUsers: [],
            reports: [],
            notifications: [],
            faqs: [],
            chatMessages: [],
            broadcastPollingInterval: null,
          });
          return false;
        } catch (error) {
          console.error('Error checking auth:', error);
          return false;
        }
      },

      // Load initial data from backend
      loadInitialData: async () => {
        const currentUser = get().user;
        if (!currentUser || !get().isAuthenticated) return;

        try {
          // Load users based on role permissions
          if (
            currentUser.role.name === 'MASTER' ||
            currentUser.role.name === 'ADMIN'
          ) {
            await get().loadAllUsers();
          }

          // Load reports
          await get().loadReports();

          // Load FAQs
          await get().loadFAQs();

          // Load chat messages
          await get().loadChatMessages();

          // Check for latest broadcasts and create notifications
          await get().checkLatestBroadcast();

          get().getNotifications(currentUser.id);
        } catch (error) {
          console.error('Error loading initial data:', error);
        }
      },

      logout: async () => {
        try {
          const { logout: logoutAPI } = await import('@/services/auth');
          await logoutAPI();

          // Stop broadcast polling
          get().stopBroadcastPolling();

          set({
            user: null,
            isAuthenticated: false,
            // Clear all data on logout
            allUsers: [],
            reports: [],
            notifications: [],
            faqs: [],
            chatMessages: [],
            broadcastPollingInterval: null,
          });
        } catch (error) {
          console.error('Logout error:', error);
          // Still clear local state even if API call fails
          get().stopBroadcastPolling();

          set({
            user: null,
            isAuthenticated: false,
            allUsers: [],
            reports: [],
            notifications: [],
            faqs: [],
            chatMessages: [],
            broadcastPollingInterval: null,
          });
        }
      },

      // User methods
      updateUser: async (updates: Partial<User>) => {
        const currentUser = get().user;
        if (!currentUser) return false;

        try {
          const { updateUser: updateUserAPI } = await import(
            '@/services/users'
          );
          const response = await updateUserAPI(currentUser.id, updates);

          if (response.success && response.data) {
            const updatedUser = response.data;
            const updatedUsers = get().allUsers.map((u) =>
              u.id === currentUser.id ? updatedUser : u
            );

            set({
              user: updatedUser,
              allUsers: updatedUsers,
            });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error updating user:', error);
          return false;
        }
      },

      getAllUsers: () => get().allUsers,

      // Load all users from backend
      loadAllUsers: async () => {
        try {
          const { getAllUsers: getAllUsersAPI } = await import(
            '@/services/users'
          );
          const response = await getAllUsersAPI();

          if (response.success && response.data) {
            set({ allUsers: response.data });
          }
        } catch (error) {
          console.error('Error loading users:', error);
        }
      },

      addUser: async (userData) => {
        try {
          const { createUser: createUserAPI } = await import(
            '@/services/users'
          );
          const response = await createUserAPI({
            name: userData.name,
            email: userData.email,
            phone: userData.phone,
            password: userData.password || 'defaultPassword',
            roleId: userData.role.id,
            hireDate: userData.hireDate,
          });

          if (response.success && response.data) {
            set({ allUsers: [...get().allUsers, response.data] });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error adding user:', error);
          return false;
        }
      },

      updateUserById: async (userId: string, updates: Partial<User>) => {
        try {
          const { updateUser: updateUserAPI } = await import(
            '@/services/users'
          );
          const response = await updateUserAPI(userId, updates);

          if (response.success && response.data) {
            const updatedUsers = get().allUsers.map((user) =>
              user.id === userId ? response.data : user
            );
            set({ allUsers: updatedUsers });

            // Update current user if it's the same user
            const currentUser = get().user;
            if (currentUser && currentUser.id === userId) {
              set({ user: response.data });
            }
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error updating user:', error);
          return false;
        }
      },

      deleteUser: async (userId: string) => {
        try {
          const { deleteUser: deleteUserAPI } = await import(
            '@/services/users'
          );
          const response = await deleteUserAPI(userId);

          if (response.success) {
            const updatedUsers = get().allUsers.filter(
              (user) => user.id !== userId
            );
            set({ allUsers: updatedUsers });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error deleting user:', error);
          return false;
        }
      },

      // Report methods
      getAllReports: () => get().reports,

      getReportById: (id: string) => get().reports.find((r) => r.id === id),

      // Load reports from backend
      loadReports: async () => {
        try {
          const { getReports } = await import('@/services/reports');
          const response = await getReports();

          if (response.success && response.data) {
            set({ reports: response.data });
          }
        } catch (error) {
          console.error('Error loading reports:', error);
        }
      },

      addReport: async (reportData) => {
        const currentUser = get().user;
        if (!currentUser) return false;

        try {
          const { createReport } = await import('@/services/reports');
          const response = await createReport({
            title: reportData.title,
            description: reportData.description,
            userId: currentUser.id,
          });

          if (response.success && response.data) {
            set({ reports: [...get().reports, response.data] });

            // Refresh reports to get latest data
            await get().loadReports();
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error adding report:', error);
          return false;
        }
      },

      updateReport: async (id: string, updates: Partial<Report>) => {
        try {
          const { editReport } = await import('@/services/reports');
          const response = await editReport(id, updates);

          if (response.success && response.data) {
            const updatedReports = get().reports.map((report) =>
              report.id === id ? response.data : report
            );
            set({ reports: updatedReports });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error updating report:', error);
          return false;
        }
      },

      deleteReport: async (id: string) => {
        try {
          const { deleteReport: deleteReportAPI } = await import(
            '@/services/reports'
          );
          const response = await deleteReportAPI(id);

          if (response.success) {
            const updatedReports = get().reports.filter(
              (report) => report.id !== id
            );
            set({ reports: updatedReports });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error deleting report:', error);
          return false;
        }
      },

      // Report locking functionality - to be implemented with backend
      lockReport: (reportId: string, userId: string) => {
        console.log('Report locking not yet implemented with backend API');
        return false;
      },

      unlockReport: (reportId: string, userId: string) => {
        console.log('Report unlocking not yet implemented with backend API');
        return false;
      },

      isReportLocked: (reportId: string) => {
        console.log(
          'Report lock checking not yet implemented with backend API'
        );
        return false;
      },

      getReportLockInfo: (reportId: string) => {
        console.log('Report lock info not yet implemented with backend API');
        return null;
      },

      // Notification methods - Local state for now, will be moved to backend later
      addNotification: (notification) => {
        const newNotification: Notification = {
          ...notification,
          id: `notification-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        set({ notifications: [...get().notifications, newNotification] });
      },

      getNotifications: (userId: string) => {
        return get().notifications.filter((n) => n.userId === userId);
      },

      markNotificationAsRead: (notificationId: string) => {
        const updatedNotifications = get().notifications.map((notification) =>
          notification.id === notificationId
            ? { ...notification, read: true }
            : notification
        );
        set({ notifications: updatedNotifications });
      },

      deleteNotification: (notificationId: string) => {
        const updatedNotifications = get().notifications.filter(
          (notification) => notification.id !== notificationId
        );
        set({ notifications: updatedNotifications });
      },

      clearAllNotifications: (userId: string) => {
        const remaining = get().notifications.filter(
          (n) => n.userId !== userId
        );
        set({ notifications: remaining });
      },

      // Clean up broken notification URLs
      fixBrokenNotificationUrls: () => {
        const updatedNotifications = get().notifications.map((notification) => {
          if (notification.actionUrl === '/undefined/chat') {
            return {
              ...notification,
              actionUrl: '/dashboard/chat',
            };
          }
          return notification;
        });
        set({ notifications: updatedNotifications });
      },

      // FAQ methods - now using API
      getActiveFAQs: () => get().faqs.filter((faq) => faq.isActive),

      getAllFAQs: () => get().faqs,

      // Load FAQs from API
      loadFAQs: async () => {
        try {
          const { getAllFAQs: fetchAllFAQs } = await import('@/services/faqs');
          const response = await fetchAllFAQs();

          if (response.success && response.data) {
            set({ faqs: response.data });
          }
        } catch (error) {
          console.error('Error loading FAQs:', error);
        }
      },

      // Load active FAQs only (for staff)
      loadActiveFAQs: async () => {
        try {
          const { getActiveFAQs: fetchActiveFAQs } = await import(
            '@/services/faqs'
          );
          const response = await fetchActiveFAQs();

          if (response.success && response.data) {
            set({ faqs: response.data });
          }
        } catch (error) {
          console.error('Error loading active FAQs:', error);
        }
      },

      addFAQ: async (faq) => {
        try {
          const { createFAQ } = await import('@/services/faqs');

          // Prepare data for API - convert FAQFile[] to File[] if needed
          const faqData = {
            question: faq.question,
            answer: faq.answer,
            category: faq.category,
            type: faq.type,
            content: faq.content,
            createdBy: get().user?.id || '',
          };

          const response = await createFAQ(faqData);

          if (response.success && response.data) {
            set({ faqs: [...get().faqs, response.data] });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error adding FAQ:', error);
          return false;
        }
      },

      updateFAQ: async (id: string, updates: Partial<FAQ>) => {
        try {
          const { updateFAQ: updateFAQAPI } = await import('@/services/faqs');

          // Prepare updates for API - exclude files since they should be handled separately
          const apiUpdates = {
            question: updates.question,
            answer: updates.answer,
            category: updates.category,
            type: updates.type,
            content: updates.content,
          };

          // Remove undefined properties
          const cleanUpdates = Object.fromEntries(
            Object.entries(apiUpdates).filter(
              ([_, value]) => value !== undefined
            )
          );

          const response = await updateFAQAPI(id, cleanUpdates);

          if (response.success && response.data) {
            const updatedFAQs = get().faqs.map((faq) =>
              faq.id === id ? response.data! : faq
            );
            set({ faqs: updatedFAQs });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error updating FAQ:', error);
          return false;
        }
      },

      deleteFAQ: async (id: string) => {
        try {
          const { deleteFAQ: deleteFAQAPI } = await import('@/services/faqs');
          const response = await deleteFAQAPI(id);

          if (response.success) {
            const updatedFAQs = get().faqs.filter((faq) => faq.id !== id);
            set({ faqs: updatedFAQs });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error deleting FAQ:', error);
          return false;
        }
      },

      toggleFAQStatus: async (id: string) => {
        try {
          const { toggleFAQStatus: toggleFAQStatusAPI } = await import(
            '@/services/faqs'
          );
          const response = await toggleFAQStatusAPI(id);

          if (response.success && response.data) {
            const updatedFAQs = get().faqs.map((faq) =>
              faq.id === id ? response.data! : faq
            );
            set({ faqs: updatedFAQs });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Error toggling FAQ status:', error);
          return false;
        }
      },

      // Chat methods
      getChatMessages: () => get().chatMessages,

      // Load chat messages from backend
      loadChatMessages: async () => {
        try {
          const { getAllChats } = await import('@/services/chats');
          const response = await getAllChats();

          if (response.success && response.data) {
            // Convert chat conversations to ChatMessage format
            const messages: ChatMessage[] = [];
            response.data.forEach((conversation) => {
              conversation.messages.forEach((msg) => {
                messages.push({
                  id: msg.id,
                  senderId: msg.isFromUser
                    ? conversation.user.id
                    : msg.admin?.id || '',
                  senderName: msg.isFromUser
                    ? conversation.user.name
                    : msg.admin?.name || 'Admin',
                  recipientId: msg.isFromUser
                    ? msg.admin?.id || ''
                    : conversation.user.id,
                  message: msg.message,
                  timestamp: msg.createdAt,
                  chatChannel: `staff-${conversation.user.id}-${
                    msg.admin?.id || ''
                  }`,
                  read: true,
                });
              });
            });
            set({ chatMessages: messages });
          }
        } catch (error) {
          console.error('Error loading chat messages:', error);
        }
      },

      // Broadcast notification method - like WhatsApp broadcast (everyone gets notified)
      addBroadcastNotification: (broadcastData: {
        message: string;
        createdBy: string;
        createdByName: string;
      }) => {
        const allUsers = get().allUsers;
        const currentUser = get().user;

        if (!allUsers || !currentUser) {
          console.log('No users available or current user not set');
          return;
        }

        // WhatsApp-style broadcast: ALL users except creator get notification
        // This matches WhatsApp broadcast behavior where everyone in the group sees new broadcasts
        const targetUsers = allUsers.filter(
          (u) => u.id !== broadcastData.createdBy
        );

        console.log('Broadcast target users:', targetUsers.length);

        // Send notifications to ALL users (like WhatsApp broadcast)
        targetUsers.forEach((targetUser) => {
          const truncatedMessage =
            broadcastData.message.length > 60
              ? broadcastData.message.substring(0, 60) + '...'
              : broadcastData.message;

          console.log(
            'Creating broadcast notification for user:',
            targetUser.name
          );

          get().addNotification({
            userId: targetUser.id,
            title: '📢 Broadcast Baru',
            message: `${broadcastData.createdByName} mengirim broadcast: "${truncatedMessage}"`,
            type: 'info',
            read: false,
            actionUrl: '/dashboard/chat?room=broadcast-room',
          });
        });
      },

      loadBroadcastNotifications: () => {
        const broadcasts = get().notifications.filter((n) =>
          n.title.includes('📢 Broadcast Baru')
        );
        return broadcasts;
      },

      addChatMessage: async (message) => {
        const currentUser = get().user;
        if (!currentUser) return false;

        try {
          if (currentUser.role?.name === 'STAFF') {
            // Staff sending message
            const { sendMessage } = await import('@/services/chats');
            const response = await sendMessage(message.message);

            if (response.success && response.data) {
              // Reload chat messages to get updated data
              await get().loadChatMessages();
              return true;
            }
          } else {
            // Admin/Master sending response
            if (message.recipientId) {
              const { sendResponse } = await import('@/services/chats');
              const response = await sendResponse(
                message.recipientId,
                message.message
              );

              if (response.success && response.data) {
                // Reload chat messages to get updated data
                await get().loadChatMessages();
                return true;
              }
            }
          }
          return false;
        } catch (error) {
          console.error('Error sending chat message:', error);
          return false;
        }
      },

      getStaffConversations: (adminUserId: string) => {
        const messages = get().chatMessages;
        const staffUsers = get().allUsers.filter(
          (u) => u.role?.name === 'STAFF'
        );

        return staffUsers
          .map((staffUser) => {
            const conversationMessages = messages.filter(
              (msg) =>
                msg.chatChannel === `staff-${staffUser.id}-${adminUserId}`
            );

            return {
              staffUser,
              messages: conversationMessages,
              lastMessage:
                conversationMessages[conversationMessages.length - 1],
              unreadCount: conversationMessages.filter(
                (msg) => msg.senderId === staffUser.id && !msg.read
              ).length,
            };
          })
          .filter((conv) => conv.messages.length > 0);
      },

      getStaffOwnConversations: (staffUserId: string) => {
        const messages = get().chatMessages;
        return messages.filter(
          (msg) =>
            msg.chatChannel?.startsWith(`staff-${staffUserId}-`) ||
            (msg.senderId === staffUserId &&
              msg.chatChannel?.startsWith(`staff-${staffUserId}-`))
        );
      },

      markMessagesAsRead: (chatChannel: string, userId: string) => {
        const updatedMessages = get().chatMessages.map((msg) =>
          msg.chatChannel === chatChannel && msg.senderId !== userId
            ? { ...msg, read: true }
            : msg
        );
        set({ chatMessages: updatedMessages });
      },

      // Initialize new chat - ensures we can start conversation with any eligible user
      initializeChat: (targetUserId: string) => {
        const currentUser = get().user;
        if (!currentUser) return false;

        const allUsers = get().allUsers;
        const targetUser = allUsers.find((u) => u.id === targetUserId);

        if (!targetUser) {
          console.error('Target user not found');
          return false;
        }

        // Check if user has permission to chat with target
        const canChat = (() => {
          switch (currentUser.role?.name) {
            case 'STAFF':
              // Staff can chat with Admin and Master
              return (
                targetUser.role.name === 'ADMIN' ||
                targetUser.role.name === 'MASTER'
              );
            case 'ADMIN':
              // Admin can chat with Master and Staff
              return (
                targetUser.role.name === 'MASTER' ||
                targetUser.role.name === 'STAFF'
              );
            case 'MASTER':
              // Master can chat with everyone
              return true;
            default:
              return false;
          }
        })();

        if (!canChat) {
          console.error(
            'User does not have permission to chat with target user'
          );
          return false;
        }

        // Chat is initialized successfully - no need to create messages
        // The chat will be available when user sends first message
        return true;
      },

      // Broadcast notification methods
      checkLatestBroadcast: async () => {
        const currentUser = get().user;
        if (!currentUser) return;

        try {
          const { getLatestBroadcasts } = await import('@/services/broadcasts');
          const response = await getLatestBroadcasts();

          console.log('Check latest broadcast response:', response);

          if (response.success && response.data) {
            const latestBroadcast = response.data;

            // Check if this broadcast is newer than last seen
            const lastSeenBroadcast = localStorage.getItem(
              `lastSeenBroadcast_${currentUser.id}`
            );

            console.log('Last seen broadcast ID:', lastSeenBroadcast);
            console.log('Latest broadcast ID:', latestBroadcast.id);

            // Don't notify if the current user created this broadcast
            if (latestBroadcast.userId === currentUser.id) {
              console.log(
                'Skipping notification - user created this broadcast'
              );
              return;
            }

            if (lastSeenBroadcast !== latestBroadcast.id) {
              // Create notification for latest broadcast
              const truncatedMessage =
                latestBroadcast.message.length > 60
                  ? latestBroadcast.message.substring(0, 60) + '...'
                  : latestBroadcast.message;

              console.log(
                'Creating broadcast notification for user:',
                currentUser.id
              );

              get().addNotification({
                userId: currentUser.id,
                title: '📢 Broadcast Terbaru',
                message: `Broadcast baru: "${truncatedMessage}"`,
                type: 'info',
                read: false,
                actionUrl: '/dashboard/chat?room=broadcast-room',
              });

              // Store the latest broadcast ID to avoid duplicate notifications (per user)
              localStorage.setItem(
                `lastSeenBroadcast_${currentUser.id}`,
                latestBroadcast.id
              );
            }
          }
        } catch (error) {
          console.error('Error checking latest broadcast:', error);
        }
      },

      // Check for new broadcasts periodically
      startBroadcastPolling: () => {
        // Clear existing interval if any
        const currentInterval = get().broadcastPollingInterval;
        if (currentInterval) {
          clearInterval(currentInterval);
        }

        console.log('Starting broadcast polling...');

        // Check immediately once
        if (get().isAuthenticated) {
          get().checkLatestBroadcast();
        }

        // Check every 15 seconds for new broadcasts (reduced from 30 for faster response)
        const interval = setInterval(() => {
          if (get().isAuthenticated) {
            console.log('Polling for new broadcasts...');
            get().checkLatestBroadcast();
          } else {
            console.log('User not authenticated, stopping broadcast polling');
            get().stopBroadcastPolling();
          }
        }, 15000);

        set({ broadcastPollingInterval: interval });
        return interval;
      },

      // Stop broadcast polling
      stopBroadcastPolling: () => {
        const interval = get().broadcastPollingInterval;
        if (interval) {
          clearInterval(interval);
          set({ broadcastPollingInterval: null });
        }
      },

      // Manual method to force check for new broadcasts (can be called from UI)
      refreshBroadcastNotifications: async () => {
        await get().checkLatestBroadcast();
      },
    }),
    {
      name: 'helpdesk-storage',
    }
  )
);
