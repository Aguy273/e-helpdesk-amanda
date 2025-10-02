'use client';

import type React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  Phone,
  Video,
  Info,
  Smile,
  Paperclip,
  FileText,
  AlertTriangle,
  RefreshCw,
  Wifi,
  WifiOff,
  MessageCircle,
  MessageSquare,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { getUserConversation, sendResponse } from '@/services/chats';
import type { ChatMessage, ChatUser } from '@/services/chats';

interface ChatAreaPureProps {
  selectedUserId: string | null;
  currentUserRole: 'ADMIN' | 'MASTER' | 'STAFF';
  onToggleSidebar?: () => void;
}

export function ChatAreaPure({
  selectedUserId,
  currentUserRole,
  onToggleSidebar,
}: ChatAreaPureProps) {
  // PURE BACKEND - NO LOCAL STORE USAGE
  const { user } = useUserStore(); // Only get current user
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Backend conversation data
  const [conversationMessages, setConversationMessages] = useState<
    ChatMessage[]
  >([]);
  const [conversationUser, setConversationUser] = useState<ChatUser | null>(
    null
  );
  const [connectionStatus, setConnectionStatus] = useState<
    'connecting' | 'connected' | 'error'
  >('connecting');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parse selected user ID
  const isStaffConversation = selectedUserId?.startsWith('staff-');
  const actualStaffUserId = isStaffConversation
    ? selectedUserId?.replace('staff-', '')
    : null;

  // Common emojis for quick access
  const commonEmojis = [
    '😀',
    '😂',
    '😊',
    '😍',
    '🤔',
    '👍',
    '👎',
    '❤️',
    '🎉',
    '🔥',
    '💯',
    '😎',
  ];

  // Load conversation from backend - PURE BACKEND
  const loadConversation = useCallback(
    async (staffUserId: string) => {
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
          '[PURE BACKEND AREA] Loading conversation for staff:',
          staffUserId
        );

        const response = await getUserConversation(staffUserId);
        if (response.success && response.data) {
          setConversationMessages(response.data.messages);
          setConversationUser(response.data.user);
          setConnectionStatus('connected');
          setLastRefresh(new Date());
          console.log(
            '[PURE BACKEND AREA] Loaded conversation:',
            response.data.messages.length,
            'messages'
          );
        } else {
          throw new Error(response.message || 'Failed to load conversation');
        }
      } catch (error) {
        console.error('[PURE BACKEND AREA] Error loading conversation:', error);
        setConnectionStatus('error');
        setError(
          error instanceof Error ? error.message : 'Backend connection failed'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [user, currentUserRole]
  );

  // Load conversation when selectedUserId changes
  useEffect(() => {
    if (actualStaffUserId) {
      loadConversation(actualStaffUserId);
    } else {
      // Reset when no conversation selected
      setConversationMessages([]);
      setConversationUser(null);
      setConnectionStatus('connecting');
    }
  }, [actualStaffUserId, loadConversation]);

  // Auto refresh conversation every 10 seconds when connected
  useEffect(() => {
    if (!actualStaffUserId || connectionStatus !== 'connected') return;

    const interval = setInterval(() => {
      console.log('[PURE BACKEND AREA] Auto refreshing conversation...');
      loadConversation(actualStaffUserId);
    }, 10000);

    return () => clearInterval(interval);
  }, [actualStaffUserId, connectionStatus, loadConversation]);

  // Auto scroll to bottom when messages change
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [conversationMessages]);

  // Send response - PURE BACKEND with REAL CHAT ID
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !message.trim() ||
      !user ||
      isSending ||
      !actualStaffUserId ||
      connectionStatus !== 'connected'
    ) {
      return;
    }

    const messageText = message.trim();
    setMessage(''); // Clear input immediately
    setError(null);
    setIsSending(true);
    setShowEmojiPicker(false);

    try {
      console.log(
        '[PURE BACKEND AREA] Sending response to staff:',
        actualStaffUserId
      );

      // Find a chat ID from existing messages - this is the real implementation
      const existingChatId =
        conversationMessages.length > 0
          ? conversationMessages[0].id.split('-')[0] // Extract chat session ID
          : `chat-${actualStaffUserId}-${Date.now()}`; // Create new chat ID if no messages exist

      console.log('[PURE BACKEND AREA] Using chat ID:', existingChatId);

      const response = await sendResponse(existingChatId, messageText);

      if (response.success && response.data) {
        // Add response to conversation immediately
        setConversationMessages((prev) => [...prev, response.data]);
        console.log(
          '[PURE BACKEND AREA] Response sent successfully:',
          response.data
        );

        // Refresh conversation after sending to get updated state
        setTimeout(() => {
          console.log('[PURE BACKEND AREA] Refreshing after response...');
          loadConversation(actualStaffUserId);
        }, 1000);
      } else {
        throw new Error(response.message || 'Failed to send response');
      }
    } catch (error) {
      console.error('[PURE BACKEND AREA] Error sending response:', error);
      setError(
        error instanceof Error ? error.message : 'Failed to send response'
      );

      // Restore message to input so user can try again
      setMessage(messageText);
    } finally {
      setIsSending(false);
    }
  };

  const handleEmojiClick = (emoji: string) => {
    setMessage((prev) => prev + emoji);
    setShowEmojiPicker(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && user && actualStaffUserId) {
      // For now, just add file name to message
      // In real implementation, you would upload file first then send message with file URL
      setMessage((prev) => `${prev} 📎 ${file.name}`);
    }
  };

  // Helper function untuk message info
  const getMessageUserInfo = (msg: ChatMessage) => {
    if (msg.isFromUser) {
      return {
        avatar: '/placeholder-user.jpg',
        name: conversationUser?.name || 'Staff',
        role: 'STAFF',
        isOwnMessage: false, // Staff message from admin's perspective
      };
    } else if (msg.admin) {
      return {
        avatar: '/placeholder-user.jpg',
        name: msg.admin.name || user?.name || 'You',
        role: msg.admin.role?.name || 'ADMIN',
        isOwnMessage: true, // Admin's own message
      };
    }
    return {
      avatar: '/placeholder-user.jpg',
      name: 'System',
      role: 'SYSTEM',
      isOwnMessage: false,
    };
  };

  // Simulate typing indicator
  useEffect(() => {
    if (conversationUser && conversationMessages.length > 0) {
      const interval = setInterval(() => {
        setIsTyping(Math.random() > 0.8);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [conversationUser, conversationMessages]);

  // Status components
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

  // No conversation selected
  if (!selectedUserId) {
    return (
      <div className='flex-1 flex items-center justify-center bg-gray-50'>
        <div className='text-center'>
          <div className='w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4'>
            <Send className='w-8 h-8 text-blue-600' />
          </div>
          <h3 className='text-lg font-medium text-gray-900 mb-2'>
            Select a Staff Conversation
          </h3>
          <p className='text-gray-500'>
            Choose a staff member from the sidebar to view their messages
          </p>
          <div className='mt-4 text-sm bg-blue-50 border border-blue-200 rounded-lg p-3 inline-block'>
            <div className='flex items-center text-blue-700'>
              <Wifi className='w-4 h-4 mr-2' />
              Pure Backend Mode - No Local Store
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Non-staff conversation (not supported in pure backend mode)
  if (!isStaffConversation) {
    return (
      <div className='flex-1 flex items-center justify-center bg-gray-50'>
        <div className='text-center'>
          <div className='w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4'>
            <AlertTriangle className='w-8 h-8 text-gray-600' />
          </div>
          <h3 className='text-lg font-medium text-gray-900 mb-2'>
            Unsupported Conversation
          </h3>
          <p className='text-gray-500'>
            Pure backend mode only supports staff conversations
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className='flex-1 flex flex-col bg-white'>
      {/* Chat Header */}
      <div className='flex items-center justify-between p-4 border-b border-gray-200 bg-white'>
        <div className='flex items-center'>
          {/* Mobile menu button */}
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className='lg:hidden p-2 hover:bg-gray-100 rounded-md mr-2'
            >
              <svg
                className='w-5 h-5'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M4 6h16M4 12h16M4 18h16'
                />
              </svg>
            </button>
          )}

          <div className='relative'>
            <img
              src='/placeholder-user.jpg'
              alt={conversationUser?.name || 'Staff'}
              className='w-10 h-10 rounded-full object-cover mr-3'
            />
            <div className='absolute bottom-0 right-3 w-3 h-3 bg-green-500 rounded-full border-2 border-white'></div>
          </div>

          <div className='min-w-0 flex-1'>
            <h3 className='text-base lg:text-lg font-semibold text-gray-900 truncate'>
              {conversationUser?.name ||
                (isLoading ? 'Loading...' : 'Unknown Staff')}
              <span className='text-sm text-blue-600 ml-2'>(Staff)</span>
            </h3>
            <p className='text-xs lg:text-sm text-green-500'>
              {isTyping
                ? `${conversationUser?.name || 'Staff'} is typing...`
                : 'Online'}
            </p>
          </div>
        </div>

        <div className='flex items-center space-x-2'>
          {/* Status indicator */}
          <div className='flex items-center space-x-2 text-xs'>
            {getStatusIcon()}
            <span
              className={`${
                connectionStatus === 'connected'
                  ? 'text-green-600'
                  : connectionStatus === 'connecting'
                  ? 'text-yellow-600'
                  : 'text-red-600'
              }`}
            >
              {connectionStatus === 'connected'
                ? 'Connected'
                : connectionStatus === 'connecting'
                ? 'Loading...'
                : 'Error'}
            </span>
          </div>

          <button
            onClick={() =>
              actualStaffUserId && loadConversation(actualStaffUserId)
            }
            disabled={isLoading}
            className='p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50'
            title='Refresh conversation'
          >
            <RefreshCw
              className={`w-5 h-5 text-gray-600 ${
                isLoading ? 'animate-spin' : ''
              }`}
            />
          </button>

          <button className='p-2 hover:bg-gray-100 rounded-lg transition-colors'>
            <Phone className='w-5 h-5 text-gray-600' />
          </button>
          <button className='p-2 hover:bg-gray-100 rounded-lg transition-colors'>
            <Video className='w-5 h-5 text-gray-600' />
          </button>
          <button className='p-2 hover:bg-gray-100 rounded-lg transition-colors'>
            <Info className='w-5 h-5 text-gray-600' />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={chatContainerRef}
        className='flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50'
      >
        {/* Date header */}
        <div className='flex items-center justify-center'>
          <div className='bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full'>
            Today,{' '}
            {new Date().toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
            })}
          </div>
        </div>

        {connectionStatus === 'connecting' ||
        (isLoading && conversationMessages.length === 0) ? (
          <div className='text-center text-gray-500 py-10'>
            <div className='animate-spin rounded-full h-6 w-6 border-b-2 border-gray-400 mx-auto mb-2'></div>
            <p>Loading conversation from backend...</p>
            <p className='text-xs mt-2'>🔗 Pure Backend Mode</p>
          </div>
        ) : connectionStatus === 'error' ? (
          <div className='text-center py-10'>
            <AlertTriangle className='w-12 h-12 text-red-400 mx-auto mb-4' />
            <p className='text-red-600 font-medium'>
              Failed to load conversation
            </p>
            <p className='text-sm text-gray-500 mt-2'>
              Check backend connection
            </p>
            <button
              onClick={() =>
                actualStaffUserId && loadConversation(actualStaffUserId)
              }
              disabled={isLoading}
              className='mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50'
            >
              {isLoading ? 'Retrying...' : 'Retry'}
            </button>
            {error && (
              <div className='mt-4 p-3 bg-red-100 border border-red-300 rounded-lg text-red-800 text-sm mx-4'>
                <AlertTriangle className='w-4 h-4 inline mr-2' />
                {error}
              </div>
            )}
          </div>
        ) : conversationMessages.length === 0 ? (
          <div className='text-center text-gray-500 py-10'>
            <MessageCircle className='w-12 h-12 text-gray-300 mx-auto mb-4' />
            <p>No messages in this conversation</p>
            <p className='text-sm mt-2'>
              Start by sending a response to {conversationUser?.name || 'staff'}
            </p>
            <div className='mt-4 text-xs bg-green-50 border border-green-200 rounded-lg p-3 inline-block'>
              <div className='flex items-center text-green-700'>
                <Wifi className='w-3 h-3 mr-2' />
                Connected - Ready to send
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Message count indicator */}
            <div className='text-center mb-4'>
              <div className='inline-flex items-center text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full'>
                <MessageSquare className='w-3 h-3 mr-1' />
                {conversationMessages.length} messages from backend
                {lastRefresh && (
                  <span className='ml-2 text-gray-400'>
                    •{' '}
                    {lastRefresh.toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </div>
            </div>

            {/* Messages */}
            {conversationMessages.map((msg) => {
              const userInfo = getMessageUserInfo(msg);

              return (
                <div
                  key={msg.id}
                  className={`flex ${
                    userInfo.isOwnMessage ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div className='flex items-end space-x-2 max-w-xs lg:max-w-md'>
                    {!userInfo.isOwnMessage && (
                      <img
                        src={userInfo.avatar}
                        alt={userInfo.name}
                        className='w-8 h-8 rounded-full object-cover'
                      />
                    )}
                    <div>
                      {!userInfo.isOwnMessage && (
                        <div className='text-xs text-gray-500 mb-1 ml-2'>
                          {userInfo.name} ({userInfo.role})
                        </div>
                      )}
                      <div
                        className={`px-4 py-2 rounded-2xl ${
                          userInfo.isOwnMessage
                            ? 'bg-blue-500 text-white rounded-br-md'
                            : 'bg-white text-gray-800 rounded-bl-md shadow-sm'
                        }`}
                      >
                        <p className='text-sm'>{msg.message}</p>
                      </div>
                      <div
                        className={`text-xs text-gray-500 mt-1 ${
                          userInfo.isOwnMessage ? 'text-right' : 'text-left'
                        }`}
                      >
                        {new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    {userInfo.isOwnMessage && (
                      <img
                        src={userInfo.avatar}
                        alt={userInfo.name}
                        className='w-8 h-8 rounded-full object-cover'
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* Message Input */}
      <form
        onSubmit={handleSendMessage}
        className='p-3 sm:p-4 border-t border-gray-200 bg-white'
      >
        {/* Error display */}
        {error && (
          <div className='mb-3 p-2 bg-red-100 border border-red-300 rounded-md text-red-800 text-sm flex items-center'>
            <AlertTriangle className='w-4 h-4 mr-2' />
            {error}
          </div>
        )}

        <div className='flex items-end space-x-2 sm:space-x-3'>
          {/* File Upload */}
          <input
            ref={fileInputRef}
            type='file'
            onChange={handleFileUpload}
            className='hidden'
            accept='image/*,.pdf,.doc,.docx,.txt'
          />
          <button
            type='button'
            onClick={() => fileInputRef.current?.click()}
            className='hidden sm:block p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0'
            title='Attach file'
            disabled={connectionStatus !== 'connected'}
          >
            <Paperclip className='w-5 h-5 text-gray-600' />
          </button>

          <div className='flex-1 relative'>
            <input
              type='text'
              placeholder={
                connectionStatus === 'connected'
                  ? isSending
                    ? 'Sending response...'
                    : `Reply to ${conversationUser?.name || 'staff'}...`
                  : connectionStatus === 'connecting'
                  ? 'Loading conversation...'
                  : 'Connection error - cannot send'
              }
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className='w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-100 rounded-2xl border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10 sm:pr-12 text-sm sm:text-base disabled:cursor-not-allowed'
              disabled={isSending || connectionStatus !== 'connected'}
            />

            {/* Emoji Picker */}
            <div className='absolute right-2 sm:right-3 top-1/2 -translate-y-1/2'>
              <button
                type='button'
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className='p-1 hover:bg-gray-200 rounded-lg transition-colors disabled:cursor-not-allowed'
                title='Add emoji'
                disabled={connectionStatus !== 'connected'}
              >
                <Smile className='w-4 h-4 sm:w-5 sm:h-5 text-gray-600' />
              </button>

              {showEmojiPicker && (
                <div className='absolute bottom-full right-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg p-2 sm:p-3 grid grid-cols-4 sm:grid-cols-6 gap-1 sm:gap-2 z-10 max-w-[200px] sm:max-w-none'>
                  {commonEmojis.map((emoji) => (
                    <button
                      key={emoji}
                      type='button'
                      onClick={() => handleEmojiClick(emoji)}
                      className='text-base sm:text-lg hover:bg-gray-100 rounded p-1 transition-colors'
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type='submit'
            className='bg-blue-500 text-white p-2 sm:p-3 rounded-xl sm:rounded-2xl hover:bg-blue-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0'
            disabled={
              !user ||
              !message.trim() ||
              isSending ||
              connectionStatus !== 'connected'
            }
          >
            {isSending ? (
              <div className='animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white'></div>
            ) : (
              <Send className='w-4 h-4 sm:w-5 sm:h-5' />
            )}
          </button>
        </div>

        {/* Status footer */}
        <div className='flex items-center justify-between mt-2 text-xs'>
          <span className='text-gray-500'>
            💡 Pure backend integration - Real-time staff support
          </span>
          <div className='flex items-center space-x-2 text-gray-500'>
            {getStatusIcon()}
            <span>Backend {connectionStatus}</span>
          </div>
        </div>
      </form>
    </div>
  );
}
