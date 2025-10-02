'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { getAllChats } from '@/services/chats';
import type { ChatConversation } from '@/services/chats';

interface ChatSidebarPureProps {
  selectedUserId: string | null;
  onSelectUser: (userId: string) => void;
  currentUserRole: 'ADMIN' | 'MASTER' | 'STAFF';
}

export function ChatSidebarPure({
  selectedUserId,
  onSelectUser,
  currentUserRole,
}: ChatSidebarPureProps) {
  // PURE BACKEND - NO LOCAL STORE USAGE FOR CONVERSATIONS
  const { user } = useUserStore(); // Only get current user
  const [searchTerm, setSearchTerm] = useState('');
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<
    'connecting' | 'connected' | 'error'
  >('connecting');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  // Load conversations from backend - PURE BACKEND
  const loadConversations = useCallback(async () => {
    if (
      !user ||
      (currentUserRole !== 'ADMIN' && currentUserRole !== 'MASTER')
    ) {
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      setConnectionStatus('connecting');

      console.log(
        '[PURE BACKEND SIDEBAR] Loading conversations for:',
        currentUserRole,
        user.id
      );

      const response = await getAllChats(searchTerm);
      if (response.success && response.data) {
        setConversations(response.data);
        setConnectionStatus('connected');
        setLastRefresh(new Date());
        console.log(
          '[PURE BACKEND SIDEBAR] Loaded conversations:',
          response.data.length
        );
      } else {
        throw new Error(response.message || 'Failed to load conversations');
      }
    } catch (error) {
      console.error(
        '[PURE BACKEND SIDEBAR] Error loading conversations:',
        error
      );
      setConnectionStatus('error');
      setError(
        error instanceof Error ? error.message : 'Backend connection failed'
      );
    } finally {
      setIsLoading(false);
    }
  }, [user, currentUserRole, searchTerm]);

  // Initial load
  useEffect(() => {
    if (user && (currentUserRole === 'ADMIN' || currentUserRole === 'MASTER')) {
      loadConversations();
    }
  }, [user, currentUserRole, loadConversations]);

  // Auto refresh every 15 seconds when connected
  useEffect(() => {
    if (connectionStatus !== 'connected') return;

    const interval = setInterval(() => {
      console.log('[PURE BACKEND SIDEBAR] Auto refreshing conversations...');
      loadConversations();
    }, 15000);

    return () => clearInterval(interval);
  }, [connectionStatus, loadConversations]);

  // Filter conversations based on search
  const filteredConversations = useMemo(() => {
    if (!searchTerm) return conversations;

    return conversations.filter(
      (conv) =>
        conv.user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        conv.user.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [conversations, searchTerm]);

  // Transform conversations to staff conversations format
  const staffConversations = useMemo(() => {
    return filteredConversations
      .filter((conv) => conv.user.role?.name === 'STAFF') // Only show staff conversations
      .map((conv) => ({
        staffUser: {
          id: conv.user.id,
          name: conv.user.name,
          email: conv.user.email,
          role: conv.user.role,
          avatar: '/placeholder.svg', // Backend doesn't have avatar
        },
        messages: conv.messages,
        lastMessage:
          conv.messages.length > 0
            ? conv.messages[conv.messages.length - 1]
            : undefined,
        unreadCount: conv.messages.filter((msg) => !msg.isFromUser).length, // Count staff messages as unread for admin
      }));
  }, [filteredConversations]);

  // Get time ago helper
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

  // Status indicator
  const getStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected':
        return <Wifi className='w-4 h-4 text-green-600' />;
      case 'connecting':
        return <Wifi className='w-4 h-4 text-yellow-600 animate-pulse' />;
      case 'error':
        return <WifiOff className='w-4 h-4 text-red-600' />;
      default:
        return <WifiOff className='w-4 h-4 text-gray-600' />;
    }
  };

  const getStatusText = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'Backend Connected';
      case 'connecting':
        return 'Connecting...';
      case 'error':
        return 'Backend Error';
      default:
        return 'Unknown Status';
    }
  };

  return (
    <div className='w-80 bg-white border-r border-gray-200 flex flex-col h-full'>
      {/* Header */}
      <div className='p-4 border-b border-gray-200'>
        <div className='flex items-center justify-between mb-4'>
          <h2 className='text-xl font-semibold text-gray-900'>
            Staff Messages
          </h2>
          <button
            onClick={loadConversations}
            disabled={isLoading}
            className='p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50'
            title='Refresh conversations'
          >
            <RefreshCw
              className={`w-5 h-5 text-gray-600 ${
                isLoading ? 'animate-spin' : ''
              }`}
            />
          </button>
        </div>

        {/* Search */}
        <div className='relative mb-4'>
          <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400' />
          <input
            type='text'
            placeholder='Search staff messages...'
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className='w-full pl-10 pr-4 py-2 bg-gray-100 rounded-lg border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm'
            disabled={isLoading}
          />
        </div>

        {/* Status indicator */}
        <div className='flex items-center justify-between text-xs'>
          <div className='flex items-center space-x-2 text-gray-500'>
            {getStatusIcon()}
            <span>{getStatusText()}</span>
          </div>
          {lastRefresh && (
            <span className='text-gray-400'>
              Last:{' '}
              {lastRefresh.toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
        </div>

        {/* Error display */}
        {error && (
          <div className='mt-2 p-2 bg-red-100 border border-red-300 rounded-lg text-red-800 text-xs flex items-center'>
            <AlertTriangle className='w-3 h-3 mr-1' />
            {error}
          </div>
        )}
      </div>

      {/* Loading State */}
      {isLoading && conversations.length === 0 && (
        <div className='flex-1 flex items-center justify-center'>
          <div className='text-center text-gray-500'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4'></div>
            <p className='text-sm'>Loading from backend...</p>
            <p className='text-xs mt-1'>🔗 Pure API Mode</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {connectionStatus === 'error' && conversations.length === 0 && (
        <div className='flex-1 flex items-center justify-center p-4'>
          <div className='text-center'>
            <AlertTriangle className='w-12 h-12 text-red-400 mx-auto mb-4' />
            <p className='text-red-600 font-medium mb-2'>
              Backend Connection Failed
            </p>
            <p className='text-sm text-gray-500 mb-4'>
              Cannot load staff conversations
            </p>
            <button
              onClick={loadConversations}
              disabled={isLoading}
              className='px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 text-sm'
            >
              {isLoading ? 'Retrying...' : 'Retry Connection'}
            </button>
          </div>
        </div>
      )}

      {/* Staff Conversations List */}
      {connectionStatus === 'connected' && (
        <>
          {/* Conversations count header */}
          <div className='px-4 py-2 border-b border-gray-100'>
            <div className='flex items-center text-gray-500 text-sm'>
              <MessageSquare className='w-4 h-4 mr-2' />
              <span>Staff Conversations</span>
              <span className='ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded'>
                {staffConversations.length} from backend
              </span>
            </div>
          </div>

          {/* Conversations list */}
          <div className='flex-1 overflow-y-auto'>
            {staffConversations.length === 0 ? (
              <div className='flex-1 flex items-center justify-center p-4'>
                <div className='text-center text-gray-500'>
                  <MessageSquare className='w-12 h-12 mx-auto mb-2 text-gray-400' />
                  <p className='text-sm'>No staff conversations</p>
                  <p className='text-xs mt-1'>
                    {searchTerm
                      ? 'Try a different search term'
                      : 'Staff messages will appear here'}
                  </p>
                  <div className='mt-4 text-xs bg-green-50 border border-green-200 rounded-lg p-2'>
                    <div className='flex items-center justify-center text-green-700'>
                      <Wifi className='w-3 h-3 mr-1' />
                      Connected to backend
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              staffConversations.map((conversation) => {
                const isSelected =
                  selectedUserId === `staff-${conversation.staffUser.id}`;

                return (
                  <div
                    key={`staff-${conversation.staffUser.id}`}
                    onClick={() =>
                      onSelectUser(`staff-${conversation.staffUser.id}`)
                    }
                    className={`flex items-center p-4 hover:bg-gray-50 cursor-pointer transition-colors border-l-4 ${
                      isSelected
                        ? 'bg-blue-50 border-l-blue-500'
                        : 'border-l-transparent'
                    }`}
                  >
                    <div className='relative'>
                      <img
                        src={
                          conversation.staffUser.avatar || '/placeholder.svg'
                        }
                        alt={conversation.staffUser.name}
                        className='w-12 h-12 rounded-full object-cover'
                      />
                      <div className='absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white'></div>
                    </div>

                    <div className='ml-3 flex-1 min-w-0'>
                      <div className='flex items-center justify-between'>
                        <h3 className='text-sm font-medium text-gray-900 truncate'>
                          {conversation.staffUser.name || 'Unknown Staff'}
                        </h3>
                        <div className='flex items-center space-x-2'>
                          {conversation.lastMessage && (
                            <span className='text-xs text-gray-500'>
                              {getTimeAgo(conversation.lastMessage.createdAt)}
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
                              {conversation.lastMessage.isFromUser
                                ? ''
                                : 'You: '}
                              {conversation.lastMessage.message}
                            </>
                          ) : (
                            'No messages yet'
                          )}
                        </p>
                        <span className='text-xs text-blue-600 uppercase font-medium ml-2'>
                          STAFF
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Loading overlay for refresh */}
      {isLoading && conversations.length > 0 && (
        <div className='absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center'>
          <div className='text-center'>
            <div className='animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2'></div>
            <p className='text-sm text-gray-600'>Refreshing...</p>
          </div>
        </div>
      )}
    </div>
  );
}
