'use client';

import type React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  MessageCircle,
  Users,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { sendMessage, getMyConversations } from '@/services/chats';
import type { ChatMessage } from '@/services/chats';

export function StaffChatWindow() {
  // PURE BACKEND - NO LOCAL STORE USAGE
  const { user } = useUserStore(); // Only get current user
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ChatMessage[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<
    'connecting' | 'connected' | 'error'
  >('connecting');
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Load conversations from backend - PURE BACKEND
  const loadConversations = useCallback(async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      setError(null);
      setConnectionStatus('connecting');

      console.log('[PURE BACKEND] Loading conversations for user:', user.id);

      const response = await getMyConversations();
      if (response.success && response.data) {
        setConversations(response.data.messages || []);
        setConnectionStatus('connected');
        console.log(
          '[PURE BACKEND] Loaded conversations:',
          response.data.messages?.length || 0
        );
      } else {
        throw new Error(response.message || 'Failed to load conversations');
      }
    } catch (error) {
      console.error('[PURE BACKEND] Error loading conversations:', error);
      setConnectionStatus('error');
      setError(
        error instanceof Error ? error.message : 'Backend connection failed'
      );
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Initial load
  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user, loadConversations]);

  // Auto refresh every 30 seconds when connected
  useEffect(() => {
    if (connectionStatus !== 'connected') return;

    const interval = setInterval(() => {
      console.log('[PURE BACKEND] Auto refreshing conversations...');
      loadConversations();
    }, 30000);

    return () => clearInterval(interval);
  }, [connectionStatus, loadConversations]);

  // Auto scroll to bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [conversations]);

  // Send message - PURE BACKEND
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !message.trim() ||
      !user ||
      isSending ||
      connectionStatus !== 'connected'
    )
      return;

    const messageText = message.trim();
    setMessage(''); // Clear input immediately
    setError(null);
    setIsSending(true);

    try {
      console.log('[PURE BACKEND] Sending message:', messageText);

      const response = await sendMessage(messageText);

      if (response.success && response.data) {
        // Add message to conversations immediately for better UX
        setConversations((prev) => [...prev, response.data]);
        console.log('[PURE BACKEND] Message sent successfully:', response.data);

        // Reload conversations after 1 second to get any admin responses
        setTimeout(() => {
          console.log('[PURE BACKEND] Refreshing after send...');
          loadConversations();
        }, 1000);
      } else {
        throw new Error(response.message || 'Failed to send message');
      }
    } catch (error) {
      console.error('[PURE BACKEND] Error sending message:', error);
      setError(
        error instanceof Error ? error.message : 'Failed to send message'
      );
      setConnectionStatus('error');

      // Restore message to input so user can try again
      setMessage(messageText);
    } finally {
      setIsSending(false);
    }
  };

  // Helper function untuk user info
  const getMessageUserInfo = (msg: ChatMessage) => {
    if (msg.isFromUser) {
      return {
        avatar: user?.avatar || '/placeholder.svg',
        name: user?.name || 'You',
        role: 'STAFF',
        isOwnMessage: true,
      };
    } else if (msg.admin) {
      return {
        avatar: '/placeholder.svg',
        name: msg.admin.name || 'Admin',
        role: msg.admin.role?.name || 'ADMIN',
        isOwnMessage: false,
      };
    }
    return {
      avatar: '/placeholder.svg',
      name: 'System',
      role: 'SYSTEM',
      isOwnMessage: false,
    };
  };

  // Status indicator
  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'bg-green-500';
      case 'connecting':
        return 'bg-yellow-500 animate-pulse';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusText = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'Terhubung';
      case 'connecting':
        return 'Menyambung...';
      case 'error':
        return 'Terputus';
      default:
        return 'Unknown';
    }
  };

  return (
    <div className='flex flex-col h-[calc(100vh-8rem)] bg-white rounded-2xl shadow-lg overflow-hidden'>
      {/* Chat Header */}
      <div className='flex items-center p-4 border-b border-gray-200 bg-gray-50'>
        <MessageCircle className='w-6 h-6 text-blue-600 mr-3' />
        <div className='flex-1'>
          <h2 className='text-xl font-semibold text-gray-900'>
            Live Chat Support
          </h2>
          <div className='flex items-center text-sm text-gray-500 mt-1'>
            <Users className='w-4 h-4 mr-1' />
            <span>Backend Integration - Pure API Mode</span>
          </div>
        </div>
        <button
          onClick={loadConversations}
          disabled={isLoading}
          className='p-2 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50'
          title='Refresh conversations'
        >
          <RefreshCw
            className={`w-5 h-5 text-gray-600 ${
              isLoading ? 'animate-spin' : ''
            }`}
          />
        </button>
      </div>

      {/* Chat Messages */}
      <div
        ref={chatContainerRef}
        className='flex-1 p-4 overflow-y-auto space-y-4'
      >
        {connectionStatus === 'connecting' ||
        (isLoading && conversations.length === 0) ? (
          <div className='text-center text-gray-500 py-10'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4'></div>
            <p>Memuat percakapan dari server...</p>
            <p className='text-xs mt-2'>🔗 Pure Backend Mode</p>
          </div>
        ) : connectionStatus === 'error' ? (
          <div className='text-center py-10'>
            <AlertTriangle className='w-12 h-12 text-red-400 mx-auto mb-4' />
            <p className='text-red-600 font-medium'>
              Tidak dapat terhubung ke server
            </p>
            <p className='text-sm text-gray-500 mt-2'>
              Periksa koneksi internet dan backend server
            </p>
            <button
              onClick={loadConversations}
              disabled={isLoading}
              className='mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50'
            >
              {isLoading ? 'Mencoba...' : 'Coba Lagi'}
            </button>
            {error && (
              <div className='mt-4 p-3 bg-red-100 border border-red-300 rounded-lg text-red-800 text-sm mx-4'>
                <AlertTriangle className='w-4 h-4 inline mr-2' />
                {error}
              </div>
            )}
          </div>
        ) : conversations.length === 0 ? (
          <div className='text-center text-gray-500 py-10'>
            <MessageCircle className='w-12 h-12 text-gray-300 mx-auto mb-4' />
            <p>Belum ada percakapan</p>
            <p className='text-sm mt-2'>
              Kirim pesan pertama Anda kepada admin
            </p>
            <div className='mt-4 text-xs bg-green-50 border border-green-200 rounded-lg p-3 inline-block'>
              <div className='flex items-center text-green-700'>
                <div className='w-2 h-2 bg-green-500 rounded-full mr-2'></div>
                Terhubung ke backend server
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Message count indicator */}
            <div className='text-center mb-4'>
              <div className='inline-flex items-center text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full'>
                <MessageCircle className='w-3 h-3 mr-1' />
                {conversations.length} pesan dari server
              </div>
            </div>

            {/* Messages */}
            {conversations.map((msg) => {
              const userInfo = getMessageUserInfo(msg);

              return (
                <div
                  key={msg.id}
                  className={`flex items-start ${
                    userInfo.isOwnMessage ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!userInfo.isOwnMessage && (
                    <img
                      src={userInfo.avatar}
                      alt={userInfo.name}
                      className='w-8 h-8 rounded-full object-cover mr-3'
                    />
                  )}
                  <div
                    className={`max-w-[70%] p-3 rounded-lg ${
                      userInfo.isOwnMessage
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-gray-100 text-gray-800 rounded-bl-none'
                    }`}
                  >
                    <div className='font-semibold text-sm mb-1'>
                      {userInfo.isOwnMessage
                        ? 'Anda'
                        : `${userInfo.name} (${userInfo.role})`}
                    </div>
                    <p className='text-sm'>{msg.message}</p>
                    <span
                      className={`block text-xs mt-1 ${
                        userInfo.isOwnMessage
                          ? 'text-blue-200'
                          : 'text-gray-500'
                      }`}
                    >
                      {new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {userInfo.isOwnMessage && (
                    <img
                      src={userInfo.avatar}
                      alt={userInfo.name}
                      className='w-8 h-8 rounded-full object-cover ml-3'
                    />
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* Message Input */}
      <form
        onSubmit={handleSendMessage}
        className='p-4 border-t border-gray-200 bg-gray-50'
      >
        {/* Connection status */}
        <div className='flex items-center justify-between mb-3'>
          <p className='text-xs text-gray-500'>
            💡 Pesan dikirim langsung ke backend server
          </p>
          <div className='flex items-center text-xs'>
            <div
              className={`w-2 h-2 rounded-full mr-1 ${getStatusColor()}`}
            ></div>
            <span
              className={`font-medium ${
                connectionStatus === 'connected'
                  ? 'text-green-600'
                  : connectionStatus === 'connecting'
                  ? 'text-yellow-600'
                  : 'text-red-600'
              }`}
            >
              {getStatusText()}
            </span>
          </div>
        </div>

        {/* Error display */}
        {error && (
          <div className='mb-3 p-2 bg-red-100 border border-red-300 rounded-md text-red-800 text-sm flex items-center'>
            <AlertTriangle className='w-4 h-4 mr-2' />
            {error}
          </div>
        )}

        <div className='flex items-center space-x-3'>
          <input
            type='text'
            placeholder={
              connectionStatus === 'connected'
                ? isSending
                  ? 'Mengirim pesan...'
                  : 'Ketik pesan untuk admin...'
                : connectionStatus === 'connecting'
                ? 'Menghubungkan ke server...'
                : 'Tidak terhubung - perbaiki koneksi terlebih dahulu'
            }
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className='flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed'
            disabled={!user || isSending || connectionStatus !== 'connected'}
          />
          <button
            type='submit'
            className='bg-blue-600 text-white p-3 rounded-md hover:bg-blue-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center'
            disabled={
              !user ||
              !message.trim() ||
              isSending ||
              connectionStatus !== 'connected'
            }
          >
            {isSending ? (
              <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-white'></div>
            ) : (
              <Send className='w-5 h-5' />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
