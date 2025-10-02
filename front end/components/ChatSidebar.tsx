'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  Pin,
  Edit,
  MoreHorizontal,
  MessageSquare,
  Plus,
  Radio,
  Users,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { getAllUsers } from '@/services/users';
import { getAllChats } from '@/services/chats';
import { getAllBroadcasts } from '@/services/broadcasts';
import { NewChatModal } from './NewChatModal';
import type { User } from '@/types';
import type { ChatConversation } from '@/services/chats';
import type { BroadcastMessage } from '@/services/broadcasts';

interface ChatSidebarProps {
  selectedUserId: string | null;
  onSelectUser: (userId: string) => void;
  currentUserRole: 'ADMIN' | 'MASTER' | 'STAFF';
}

export function ChatSidebar({
  selectedUserId,
  onSelectUser,
  currentUserRole,
}: ChatSidebarProps) {
  const { getChatMessages, getStaffConversations, user } = useUserStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [backendConversations, setBackendConversations] = useState<
    ChatConversation[]
  >([]);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [useBackendChats, setUseBackendChats] = useState(true);

  // Broadcast state
  const [broadcasts, setBroadcasts] = useState<BroadcastMessage[]>([]);
  const [isLoadingBroadcasts, setIsLoadingBroadcasts] = useState(false);
  const [broadcastError, setBroadcastError] = useState<string | null>(null);

  // Fetch users from backend
  const fetchUsers = useCallback(async () => {
    setIsLoadingUsers(true);
    setUsersError(null);

    // Always start with store users to ensure we have data
    const storeUsers = useUserStore.getState().getAllUsers();
    console.log('ChatSidebar - Initial store users:', storeUsers.length);
    setAllUsers(storeUsers);

    try {
      const response = await getAllUsers();
      console.log('ChatSidebar - Users API response:', response);

      if (response.success && response.data && response.data.length > 0) {
        setAllUsers(response.data);
        console.log(
          'ChatSidebar - Users updated from API:',
          response.data.length
        );
      } else {
        console.log('ChatSidebar - API failed, keeping store users');
        if (!response.success) {
          setUsersError('Using offline data (API unavailable)');
        }
      }
    } catch (error) {
      console.log('ChatSidebar - API error, keeping store users:', error);
      setUsersError('Using offline data (connection error)');
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  // Initialize with store users immediately
  useEffect(() => {
    const storeUsers = useUserStore.getState().getAllUsers();
    console.log(
      'ChatSidebar - Component mount, setting initial users:',
      storeUsers.length
    );
    setAllUsers(storeUsers);
  }, []);

  // Fetch conversations dari backend API
  const fetchConversations = useCallback(async () => {
    if (!user || (currentUserRole !== 'ADMIN' && currentUserRole !== 'MASTER'))
      return;

    setIsLoadingChats(true);
    try {
      const response = await getAllChats(searchTerm);
      if (response.success && response.data) {
        setBackendConversations(response.data);
        console.log('Loaded backend conversations:', response.data.length);
        setUseBackendChats(true);
      } else {
        console.warn('Backend conversations failed:', response.message);
        setUseBackendChats(false);
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
      setUseBackendChats(false);
    } finally {
      setIsLoadingChats(false);
    }
  }, [user, currentUserRole, searchTerm]);

  // Fetch broadcasts untuk broadcast room
  const fetchBroadcasts = useCallback(async () => {
    if (!user) return;

    setIsLoadingBroadcasts(true);
    setBroadcastError(null);
    try {
      const response = await getAllBroadcasts({ limit: 1 }); // Hanya ambil 1 untuk last message
      if (response.success && response.data) {
        setBroadcasts(response.data);
        console.log('Loaded broadcasts:', response.data.length);
      } else {
        console.warn('Failed to load broadcasts:', response.message);
        setBroadcastError('Failed to load broadcasts');
      }
    } catch (error) {
      console.error('Error loading broadcasts:', error);
      setBroadcastError('Error loading broadcasts');
    } finally {
      setIsLoadingBroadcasts(false);
    }
  }, [user]);

  // Load users from API on component mount
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Load conversations dari backend
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Load broadcasts
  useEffect(() => {
    fetchBroadcasts();
  }, [fetchBroadcasts]);

  // Create userMap for O(1) lookups
  const userMap = useMemo(() => {
    const map = new Map<string, User>();
    allUsers.forEach((user) => {
      map.set(user.id, user);
    });
    return map;
  }, [allUsers]);

  const allMessages = getChatMessages();

  // Gunakan backend conversations jika tersedia, fallback ke local store
  const staffConversations = useBackendChats
    ? backendConversations.map((conv) => ({
        staffUser: {
          id: conv.user.id,
          name: conv.user.name,
          email: conv.user.email,
          role: conv.user.role,
          avatar: '/placeholder.svg', // Backend user tidak memiliki avatar
          address: '',
          password: '',
          createdAt: new Date().toISOString(),
        },
        messages: conv.messages.map((msg) => ({
          id: msg.id,
          senderId: msg.isFromUser ? conv.user.id : msg.admin?.id || 'admin',
          senderName: msg.isFromUser
            ? conv.user.name
            : msg.admin?.name || 'Admin',
          recipientId: msg.isFromUser ? 'admin' : conv.user.id,
          message: msg.message,
          chatChannel: `staff-${conv.user.id}-admin`,
          timestamp: msg.createdAt,
          read: false,
          type: 'text' as const,
        })),
        lastMessage:
          conv.messages.length > 0
            ? {
                id: conv.messages[conv.messages.length - 1].id,
                senderId: conv.messages[conv.messages.length - 1].isFromUser
                  ? conv.user.id
                  : 'admin',
                senderName: conv.messages[conv.messages.length - 1].isFromUser
                  ? conv.user.name
                  : 'Admin',
                recipientId: conv.messages[conv.messages.length - 1].isFromUser
                  ? 'admin'
                  : conv.user.id,
                message: conv.messages[conv.messages.length - 1].message,
                chatChannel: `staff-${conv.user.id}-admin`,
                timestamp: conv.messages[conv.messages.length - 1].createdAt,
                read: false,
                type: 'text' as const,
              }
            : undefined,
        unreadCount: conv.messages.filter((msg) => !msg.isFromUser).length, // Count admin replies as unread for now
      }))
    : user
    ? getStaffConversations(user.id)
    : [];

  console.log('Staff conversations computed:', {
    userId: user?.id,
    userRole: user?.role?.name,
    useBackendChats,
    backendConversationsCount: backendConversations.length,
    conversationsCount: staffConversations.length,
    isLoadingChats,
  });

  // Get available users to chat with based on role AND existing conversations
  const availableUsers = useMemo(() => {
    console.log(
      'Computing availableUsers for role:',
      currentUserRole,
      'from users:',
      allUsers.length,
      'current user:',
      user?.id
    );

    if (!user) return [];

    // Get unique user IDs from messages that involve current user
    const conversationUserIds = new Set<string>();

    allMessages.forEach((msg) => {
      if (msg.senderId === user.id && msg.recipientId) {
        conversationUserIds.add(msg.recipientId);
      } else if (msg.recipientId === user.id && msg.senderId) {
        conversationUserIds.add(msg.senderId);
      }
    });

    console.log(
      'Found conversation user IDs:',
      Array.from(conversationUserIds)
    );

    // Find users from conversations + role-based users
    const usersFromConversations = Array.from(conversationUserIds)
      .map((id) => allUsers.find((u) => u.id === id))
      .filter((u): u is User => u !== undefined);

    // Also include role-based users
    let roleBasedUsers: User[] = [];
    if (currentUserRole === 'ADMIN') {
      roleBasedUsers = allUsers.filter((u) => u.role?.name === 'MASTER');
    } else if (currentUserRole === 'MASTER') {
      roleBasedUsers = allUsers.filter((u) => u.role?.name === 'ADMIN');
    }

    // Combine and deduplicate
    const combined = [...usersFromConversations, ...roleBasedUsers];
    const uniqueUsers = combined.filter(
      (user, index, arr) => arr.findIndex((u) => u.id === user.id) === index
    );

    console.log('Available users computed:', {
      conversationUsers: usersFromConversations.length,
      roleBasedUsers: roleBasedUsers.length,
      finalCount: uniqueUsers.length,
      users: uniqueUsers.map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role?.name,
      })),
    });

    return uniqueUsers;
  }, [allUsers, currentUserRole, allMessages, user]);

  // Get last message for each user (regular admin/master conversations)
  const getUserLastMessage = (userId: string) => {
    if (!user) return undefined;

    const userMessages = allMessages.filter((msg) => {
      // Direct message check
      const isDirectMessage =
        (msg.senderId === userId && msg.recipientId === user.id) ||
        (msg.senderId === user.id && msg.recipientId === userId);

      // Chat channel check - handle different formats
      const channelMatch =
        msg.chatChannel &&
        (msg.chatChannel === `${user.id}-${userId}` ||
          msg.chatChannel === `${userId}-${user.id}` ||
          (msg.chatChannel.includes(user.id) &&
            msg.chatChannel.includes(userId)));

      return isDirectMessage || channelMatch;
    });

    // console.log(`getUserLastMessage for ${userId}:`, {
    //   currentUserId: user.id,
    //   targetUserId: userId,
    //   foundMessages: userMessages.length,
    //   messages: userMessages.map((m) => ({
    //     id: m.id,
    //     senderId: m.senderId,
    //     recipientId: m.recipientId,
    //     chatChannel: m.chatChannel,
    //     message: m.message.substring(0, 20),
    //   })),
    // });

    return userMessages.sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    )[userMessages.length - 1];
  };

  // Get unread count for each user
  const getUnreadCount = (userId: string) => {
    if (!user) return 0;

    const userMessages = allMessages.filter((msg) => {
      // Only count messages sent by the other user to current user
      const isFromUser = msg.senderId === userId && msg.recipientId === user.id;
      const isUnread = !msg.read;

      // Also check chat channel
      const channelMatch =
        msg.chatChannel &&
        msg.chatChannel.includes(user.id) &&
        msg.chatChannel.includes(userId) &&
        msg.senderId === userId;

      return (isFromUser || channelMatch) && isUnread;
    });

    return userMessages.length;
  };

  // Filter users based on search - memoized for performance
  const filteredUsers = useMemo(() => {
    return availableUsers.filter((u) =>
      u.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [availableUsers, searchTerm]);

  const filteredStaffConversations = useMemo(() => {
    return staffConversations.filter((conv) =>
      conv.staffUser.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [staffConversations, searchTerm]);

  // Debug logging
  useEffect(() => {
    console.log('=== ChatSidebar - DETAILED DEBUG ===');
    console.log('Current User:', {
      id: user?.id,
      name: user?.name,
      role: user?.role?.name,
      isAuthenticated: !!user,
    });

    console.log('Users Data:', {
      allUsersCount: allUsers.length,
      allUsers: allUsers.map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role?.name,
      })),
      availableUsersCount: availableUsers.length,
      availableUsers: availableUsers.map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role?.name,
      })),
    });

    console.log('Messages Data:', {
      allMessagesCount: allMessages.length,
      allMessages: allMessages.map((m) => ({
        id: m.id,
        sender: m.senderName,
        senderId: m.senderId,
        recipientId: m.recipientId,
        chatChannel: m.chatChannel,
        message: m.message.substring(0, 30) + '...',
      })),
    });

    console.log('Staff Conversations:', {
      staffConversationsCount: staffConversations.length,
      staffConversations: staffConversations.map((conv) => ({
        staffId: conv.staffUser.id,
        staffName: conv.staffUser.name,
        messagesCount: conv.messages.length,
        lastMessage: conv.lastMessage
          ? {
              sender: conv.lastMessage.senderName,
              message: conv.lastMessage.message.substring(0, 20) + '...',
              timestamp: conv.lastMessage.timestamp,
            }
          : null,
        unreadCount: conv.unreadCount,
      })),
    });

    console.log('Filters Applied:', {
      searchTerm,
      filteredUsersCount: filteredUsers.length,
      filteredStaffConversationsCount: filteredStaffConversations.length,
    });

    console.log('Loading State:', {
      isLoadingUsers,
      usersError,
    });
    console.log('=== END DEBUG ===');
  }, [
    allUsers,
    availableUsers,
    filteredUsers,
    filteredStaffConversations,
    staffConversations,
    currentUserRole,
    isLoadingUsers,
    usersError,
    user,
    allMessages,
    searchTerm,
  ]);

  // Get time ago string
  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const messageDate = new Date(dateString);
    const diffInMinutes = Math.floor(
      (now.getTime() - messageDate.getTime()) / (1000 * 60)
    );

    if (diffInMinutes < 1) return 'now';
    if (diffInMinutes < 60) return `${diffInMinutes}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    return `${Math.floor(diffInMinutes / 1440)}d`;
  };

  return (
    <div className='w-80 bg-white border-r border-gray-200 flex flex-col h-full'>
      {/* Header */}
      <div className='p-4 border-b border-gray-200'>
        <div className='flex items-center justify-between mb-4'>
          <h2 className='text-xl font-semibold text-gray-900'>Messages</h2>
          <div className='flex items-center space-x-2'>
            <button
              onClick={() => setShowNewChatModal(true)}
              className='p-2 hover:bg-blue-50 rounded-lg transition-colors group'
              title='Start New Chat'
              disabled={isLoadingUsers || isLoadingChats}
            >
              <Plus className='w-5 h-5 text-blue-600 group-hover:text-blue-700' />
            </button>
            <button
              onClick={() => {
                fetchUsers();
                fetchConversations();
                fetchBroadcasts();
              }}
              className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
              title='Refresh Data'
              disabled={isLoadingUsers || isLoadingChats || isLoadingBroadcasts}
            >
              <MoreHorizontal
                className={`w-5 h-5 text-gray-600 ${
                  isLoadingUsers || isLoadingChats || isLoadingBroadcasts
                    ? 'animate-spin'
                    : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className='relative'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400' />
          <input
            type='text'
            placeholder='Search'
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className='w-full pl-10 pr-4 py-2 bg-gray-100 rounded-lg border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
            disabled={isLoadingUsers}
          />
        </div>

        {/* Loading/Error States */}
        {(isLoadingUsers || isLoadingChats || isLoadingBroadcasts) && (
          <div className='mt-2 text-sm text-gray-500 flex items-center'>
            <div className='animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600 mr-2'></div>
            {isLoadingUsers && isLoadingChats && isLoadingBroadcasts
              ? 'Loading data...'
              : isLoadingUsers
              ? 'Loading users...'
              : isLoadingChats
              ? 'Loading chats...'
              : 'Loading broadcasts...'}
          </div>
        )}
        {usersError && (
          <div className='mt-2 text-sm text-red-500 flex items-center'>
            <span>⚠️ {usersError}</span>
            <button
              onClick={fetchUsers}
              className='ml-2 text-blue-600 hover:text-blue-700 underline text-xs'
            >
              Retry
            </button>
          </div>
        )}
        {broadcastError && (
          <div className='mt-2 text-sm text-red-500 flex items-center'>
            <span>⚠️ {broadcastError}</span>
            <button
              onClick={fetchBroadcasts}
              className='ml-2 text-blue-600 hover:text-blue-700 underline text-xs'
            >
              Retry
            </button>
          </div>
        )}
        {!useBackendChats &&
          (currentUserRole === 'ADMIN' || currentUserRole === 'MASTER') && (
            <div className='mt-2 text-sm text-yellow-600 flex items-center'>
              <span>⚠️ Using offline mode - may not show latest messages</span>
              <button
                onClick={fetchConversations}
                className='ml-2 text-blue-600 hover:text-blue-700 underline text-xs'
              >
                Retry
              </button>
            </div>
          )}
      </div>

      {/* Broadcast Room - Always show as first room */}
      <div className='border-b border-gray-100'>
        <div className='px-4 py-2 border-b border-gray-100'>
          <div className='flex items-center text-gray-500 text-sm'>
            <Radio className='w-4 h-4 mr-2' />
            <span>Broadcast Room</span>
            <span className='ml-2 text-xs bg-orange-100 text-orange-800 px-2 py-0.5 rounded-full'>
              Public
            </span>
          </div>
        </div>

        <div
          onClick={() => onSelectUser('broadcast-room')}
          className={`flex items-center p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
            selectedUserId === 'broadcast-room'
              ? 'bg-blue-50 border-r-2 border-blue-500'
              : ''
          }`}
        >
          <div className='relative'>
            <div className='w-12 h-12 bg-gradient-to-r from-orange-400 to-red-500 rounded-full flex items-center justify-center'>
              <Radio className='w-6 h-6 text-white' />
            </div>
            <div className='absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white'></div>
          </div>

          <div className='ml-3 flex-1 min-w-0'>
            <div className='flex items-center justify-between'>
              <h3 className='text-sm font-medium text-gray-900 truncate'>
                📢 Broadcast Room
              </h3>
              <div className='flex items-center space-x-2'>
                {broadcasts.length > 0 && (
                  <span className='text-xs text-gray-500'>
                    {getTimeAgo(broadcasts[0].createdAt)}
                  </span>
                )}
                {isLoadingBroadcasts && (
                  <div className='animate-spin rounded-full h-3 w-3 border-b-2 border-orange-500'></div>
                )}
              </div>
            </div>
            <div className='flex items-center justify-between mt-1'>
              <p className='text-sm text-gray-500 truncate'>
                {broadcasts.length > 0 ? (
                  <>
                    <span className='font-medium'>
                      {broadcasts[0].user.name}:
                    </span>{' '}
                    {broadcasts[0].message}
                  </>
                ) : isLoadingBroadcasts ? (
                  'Loading...'
                ) : (
                  'Room untuk informasi dan pengumuman'
                )}
              </p>
              <span className='text-xs text-orange-600 uppercase font-medium'>
                BROADCAST
              </span>
            </div>
          </div>
        </div>
      </div>

      {filteredStaffConversations.length > 0 && (
        <>
          <div className='px-4 py-2 border-b border-gray-100'>
            <div className='flex items-center text-gray-500 text-sm'>
              <MessageSquare className='w-4 h-4 mr-2' />
              <span>Staff Messages</span>
              <span className='ml-2 text-xs bg-green-100 px-1 rounded'>
                ({filteredStaffConversations.length})
              </span>
            </div>
          </div>

          <div className='border-b border-gray-100'>
            {filteredStaffConversations.map((conversation) => {
              const isSelected =
                selectedUserId === `staff-${conversation.staffUser.id}`;

              return (
                <div
                  key={`staff-${conversation.staffUser.id}`}
                  onClick={() =>
                    onSelectUser(`staff-${conversation.staffUser.id}`)
                  }
                  className={`flex items-center p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                    isSelected ? 'bg-blue-50 border-r-2 border-blue-500' : ''
                  }`}
                >
                  <div className='relative'>
                    <img
                      src={conversation.staffUser.avatar || '/placeholder.svg'}
                      alt={conversation.staffUser.name}
                      className='w-12 h-12 rounded-full object-cover'
                    />
                    <div className='absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white'></div>
                  </div>

                  <div className='ml-3 flex-1 min-w-0'>
                    <div className='flex items-center justify-between'>
                      <h3 className='text-sm font-medium text-gray-900 truncate'>
                        {conversation.staffUser.name || 'Unknown User'}
                      </h3>
                      <div className='flex items-center space-x-2'>
                        {conversation.lastMessage && (
                          <span className='text-xs text-gray-500'>
                            {getTimeAgo(conversation.lastMessage.timestamp)}
                          </span>
                        )}
                        {conversation.unreadCount > 0 && (
                          <span className='bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center'>
                            {conversation.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className='flex items-center justify-between mt-1'>
                      <p className='text-sm text-gray-500 truncate'>
                        {conversation.lastMessage ? (
                          <>
                            {conversation.lastMessage.senderId === user?.id
                              ? 'You: '
                              : ''}
                            {conversation.lastMessage.message}
                          </>
                        ) : (
                          `No messages yet`
                        )}
                      </p>
                      <span className='text-xs text-blue-600 uppercase font-medium'>
                        STAFF
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Regular Conversations */}
      {filteredUsers.length > 0 && (
        <>
          <div className='px-4 py-2 border-b border-gray-100'>
            <div className='flex items-center text-gray-500 text-sm'>
              <Pin className='w-4 h-4 mr-2' />
              <span>
                {currentUserRole === 'ADMIN' ? 'Master Users' : 'Admin Users'}
              </span>
              <span className='ml-2 text-xs bg-blue-100 px-1 rounded'>
                ({filteredUsers.length})
              </span>
            </div>
          </div>

          <div className='flex-1 overflow-y-auto'>
            {filteredUsers.map((chatUser) => {
              const lastMessage = getUserLastMessage(chatUser.id);
              const unreadCount = getUnreadCount(chatUser.id);
              const isSelected = selectedUserId === chatUser.id;

              return (
                <div
                  key={chatUser.id}
                  onClick={() => onSelectUser(chatUser.id)}
                  className={`flex items-center p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                    isSelected ? 'bg-blue-50 border-r-2 border-blue-500' : ''
                  }`}
                >
                  <div className='relative'>
                    <img
                      src={chatUser.avatar || '/placeholder.svg'}
                      alt={chatUser.name}
                      className='w-12 h-12 rounded-full object-cover'
                    />
                    <div className='absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white'></div>
                  </div>

                  <div className='ml-3 flex-1 min-w-0'>
                    <div className='flex items-center justify-between'>
                      <h3 className='text-sm font-medium text-gray-900 truncate'>
                        {chatUser.name || 'Unknown User'}
                      </h3>
                      <div className='flex items-center space-x-2'>
                        {lastMessage && (
                          <span className='text-xs text-gray-500'>
                            {getTimeAgo(lastMessage.timestamp)}
                          </span>
                        )}
                        {unreadCount > 0 && (
                          <span className='bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center'>
                            {unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className='flex items-center justify-between mt-1'>
                      <p className='text-sm text-gray-500 truncate'>
                        {lastMessage ? (
                          <>
                            {lastMessage.senderId === user?.id ? 'You: ' : ''}
                            {lastMessage.message}
                          </>
                        ) : (
                          `Start conversation with ${
                            chatUser.name || 'this user'
                          }`
                        )}
                      </p>
                      <span className='text-xs text-gray-400 uppercase'>
                        {chatUser.role?.name || 'USER'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Empty State */}
      {!isLoadingUsers &&
        filteredUsers.length === 0 &&
        filteredStaffConversations.length === 0 &&
        !usersError && (
          <div className='flex-1 flex items-center justify-center p-4'>
            <div className='text-center text-gray-500'>
              <MessageSquare className='w-12 h-12 mx-auto mb-2 text-gray-400' />
              <p className='text-sm'>No conversations found</p>
              {searchTerm && (
                <p className='text-xs mt-1'>Try clearing your search</p>
              )}
              <div className='mt-4 text-xs bg-gray-100 p-2 rounded'>
                <p>Debug Info:</p>
                <p>Current User: {user?.name || 'Not logged in'}</p>
                <p>Role: {currentUserRole}</p>
                <p>Available Users: {availableUsers.length}</p>
                <p>Staff Conversations: {staffConversations.length}</p>
                <p>All Messages: {allMessages.length}</p>
                <p>All Users: {allUsers.length}</p>
              </div>
            </div>
          </div>
        )}

      {/* All Messages Section for Master */}
      {currentUserRole === 'MASTER' && (
        <>
          <div className='px-4 py-2 border-b border-gray-100 mt-4'>
            <div className='flex items-center text-gray-500 text-sm'>
              <span>Monitor</span>
            </div>
          </div>
          <div
            onClick={() => onSelectUser('all')}
            className={`flex items-center p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
              selectedUserId === 'all'
                ? 'bg-blue-50 border-r-2 border-blue-500'
                : ''
            }`}
          >
            <div className='w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center'>
              <span className='text-gray-600 font-semibold'>ALL</span>
            </div>
            <div className='ml-3 flex-1'>
              <h3 className='text-sm font-medium text-gray-900'>
                Monitor All Chats
              </h3>
              <p className='text-sm text-gray-500'>View all conversations</p>
            </div>
          </div>
        </>
      )}

      {/* New Chat Modal */}
      <NewChatModal
        isOpen={showNewChatModal}
        onClose={() => setShowNewChatModal(false)}
        onSelectUser={(userId) => {
          onSelectUser(userId);
          setShowNewChatModal(false);
        }}
        currentUserRole={currentUserRole}
      />
    </div>
  );
}
