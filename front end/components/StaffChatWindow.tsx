'use client';

import type React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  MessageCircle,
  Users,
  AlertTriangle,
  Menu,
  Radio,
  Megaphone,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { sendMessage, getMyConversations } from '@/services/chats';
import { BroadcastWindow } from './BroadcastWindow';
import type { ChatMessage } from '@/services/chats';

export function StaffChatWindow() {
  const { user } = useUserStore(); // ONLY get user, no local chat functions
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ChatMessage[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<
    'connecting' | 'connected' | 'error'
  >('connecting');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'support' | 'broadcast'>(
    'broadcast'
  );
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Load conversation dari backend saat component mount - PURE BACKEND
  const loadConversations = useCallback(async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      setError(null);
      setConnectionStatus('connecting');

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

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Auto refresh conversations every 30 seconds
  useEffect(() => {
    if (connectionStatus !== 'connected') return;

    const interval = setInterval(() => {
      loadConversations();
    }, 30000);

    return () => clearInterval(interval);
  }, [connectionStatus, loadConversations]);

  useEffect(() => {
    // Scroll to bottom on new message
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [conversations]);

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
    setMessage(''); // Clear input immediately for better UX
    setError(null);
    setIsSending(true);

    try {
      console.log('[PURE BACKEND] Sending message:', messageText);

      const response = await sendMessage(messageText);

      if (response.success && response.data) {
        // Add message to conversations immediately for better UX
        setConversations((prev) => [...prev, response.data]);
        console.log('[PURE BACKEND] Message sent successfully:', response.data);

        // Reload conversations to get any admin responses
        setTimeout(() => loadConversations(), 1000);
      } else {
        throw new Error(
          response.message || 'Failed to send message to backend'
        );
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

  // Helper function untuk backend messages - PURE BACKEND ONLY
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
        avatar: '/placeholder.svg', // Backend admin tidak memiliki avatar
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

  return (
    <div className='flex h-[calc(100vh-8rem)] bg-white rounded-xl lg:rounded-2xl shadow-lg overflow-hidden'>
      {/* Mobile sidebar overlay */}
      {isSidebarOpen && (
        <div
          className='fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden'
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Staff Sidebar */}
      <div
        className={`${
          isSidebarOpen ? 'fixed inset-y-0 left-0 z-50 w-80' : 'hidden'
        } lg:relative lg:flex lg:w-80 bg-white border-r border-gray-200`}
      >
        <div className='w-full flex flex-col h-full'>
          {/* Sidebar Header */}
          <div className='p-4 border-b border-gray-200'>
            <h2 className='text-xl font-semibold text-gray-900 mb-2'>
              Broadcasts
            </h2>
            {/* <div className='flex items-center text-sm text-gray-500'>
              <Users className='w-4 h-4 mr-1' />
              <span>Broadcast dengan Admin & Master</span>
            </div> */}
          </div>

          {/* Chat Rooms */}
          <div className='flex-1'>
            <div className='p-4 border-b border-gray-100'>
              {/* <div className='flex items-center text-gray-500 text-sm mb-3'>
                <MessageCircle className='w-4 h-4 mr-2' />
                <span>Broadcast Rooms</span>
              </div> */}

              {/* Live Support Room */}
              {/* <div
                onClick={() => setActiveTab('support')}
                className={`mb-3 border rounded-lg p-3 cursor-pointer transition-colors ${
                  activeTab === 'support'
                    ? 'bg-blue-50 border-blue-200'
                    : 'bg-gray-50 border-gray-200 hover:bg-blue-50'
                }`}
              >
                <div className='flex items-center'>
                  <div className='w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center mr-3'>
                    <Users className='w-5 h-5 text-white' />
                  </div>
                  <div className='flex-1'>
                    <h3 className='text-sm font-medium text-gray-900'>
                      Live Support
                    </h3>
                    <p className='text-xs text-gray-500'>
                      Terhubung dengan semua admin
                    </p>
                  </div>
                  <div
                    className={`w-2 h-2 rounded-full ${
                      connectionStatus === 'connected'
                        ? 'bg-green-500'
                        : connectionStatus === 'connecting'
                        ? 'bg-yellow-500'
                        : 'bg-red-500'
                    }`}
                  ></div>
                </div>
              </div> */}

              {/* Broadcast Room */}
              <div
                onClick={() => setActiveTab('broadcast')}
                className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                  activeTab === 'broadcast'
                    ? 'bg-orange-50 border-orange-200'
                    : 'bg-gray-50 border-gray-200 hover:bg-orange-50'
                }`}
              >
                <div className='flex items-center'>
                  <div className='w-10 h-10 bg-gradient-to-r from-orange-400 to-red-500 rounded-full flex items-center justify-center mr-3'>
                    <Radio className='w-5 h-5 text-white' />
                  </div>
                  <div className='flex-1'>
                    <h3 className='text-sm font-medium text-gray-900'>
                      📢 Broadcast Room
                    </h3>
                    <p className='text-xs text-gray-500'>
                      Informasi dan pengumuman
                    </p>
                  </div>
                  <div className='w-2 h-2 bg-green-500 rounded-full'></div>
                </div>
              </div>
            </div>

            {/* <div className='p-4'>
              <div className='text-xs text-gray-500 mb-2'>Status Koneksi</div>
              <div className='flex items-center'>
                <div
                  className={`w-2 h-2 rounded-full mr-2 ${
                    connectionStatus === 'connected'
                      ? 'bg-green-500'
                      : connectionStatus === 'connecting'
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                  }`}
                ></div>
                <span
                  className={`text-sm ${
                    connectionStatus === 'connected'
                      ? 'text-green-600'
                      : connectionStatus === 'connecting'
                      ? 'text-yellow-600'
                      : 'text-red-600'
                  }`}
                >
                  {connectionStatus === 'connected'
                    ? 'Terhubung'
                    : connectionStatus === 'connecting'
                    ? 'Menghubungkan...'
                    : 'Terputus'}
                </span>
              </div>

            <div className='mt-4 p-3 bg-gray-50 rounded-lg'>
                <p className='text-xs text-gray-600'>
                  💡 Pesan Anda akan diterima oleh semua admin dan master untuk
                  respons yang cepat
                </p>
              </div>
            </div> */}
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className='flex-1 flex flex-col'>
        {/* Chat Header with Tabs */}
        <div className='border-b border-gray-200 bg-gradient-to-r from-blue-50 to-orange-50'>
          {/* Top header */}
          <div className='flex items-center p-4'>
            {/* Mobile menu button */}
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className='lg:hidden p-2 hover:bg-gray-100 rounded-md mr-3'
            >
              <Menu className='w-5 h-5 text-gray-600' />
            </button>

            {/* {activeTab === 'support' ? (
              <>
                <MessageCircle className='w-6 h-6 text-blue-600 mr-3' />
                <div className='flex-1'>
                  <h2 className='text-xl font-semibold text-gray-900'>
                    Live Chat Support
                  </h2>
                  <div className='flex items-center text-sm text-gray-500 mt-1'>
                    <Users className='w-4 h-4 mr-1' />
                    <span>Terhubung dengan Admin & Master</span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <Radio className='w-6 h-6 text-orange-600 mr-3' />
                <div className='flex-1'>
                  <h2 className='text-xl font-semibold text-gray-900'>
                    📢 Broadcast Room
                  </h2>
                  <div className='flex items-center text-sm text-gray-500 mt-1'>
                    <Megaphone className='w-4 h-4 mr-1' />
                    <span>Informasi dan pengumuman • All Users</span>
                  </div>
                </div>
              </>
            )} */}
          </div>

          {/* Tab navigation */}
          {/* <div className='px-4 pb-2'>
            <div className='flex space-x-1 bg-white/50 rounded-lg p-1'>
              <button
                onClick={() => setActiveTab('support')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'support'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800 hover:bg-white/50'
                }`}
              >
                <MessageCircle className='w-4 h-4' />
                <span>Live Support</span>
              </button>
              <button
                onClick={() => setActiveTab('broadcast')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'broadcast'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800 hover:bg-white/50'
                }`}
              >
                <Megaphone className='w-4 h-4' />
                <span>Broadcasts</span>
              </button>
            </div>
          </div> */}
        </div>

        {/* Content Area */}
        {activeTab === 'broadcast' ? (
          // Render BroadcastWindow for STAFF role
          <BroadcastWindow currentUserRole='STAFF' />
        ) : (
          // Original Live Support Chat Content
          <>
            {/* Chat Messages */}
            <div
              ref={chatContainerRef}
              className='flex-1 p-4 overflow-y-auto space-y-4'
            >
              {isLoading && conversations.length === 0 ? (
                <div className='text-center text-gray-500 py-10'>
                  <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4'></div>
                  <p>Memuat percakapan...</p>
                </div>
              ) : conversations.length === 0 ? (
                <div className='text-center text-gray-500 py-10'>
                  <MessageCircle className='w-12 h-12 text-gray-300 mx-auto mb-4' />
                  <p>Mulai percakapan dengan admin...</p>
                  <p className='text-sm mt-2'>
                    Pesan Anda akan diterima oleh semua admin dan master
                  </p>
                  {error && (
                    <div className='mt-4 p-3 bg-yellow-100 border border-yellow-300 rounded-lg text-yellow-800 text-sm'>
                      <AlertTriangle className='w-4 h-4 inline mr-2' />
                      {error}
                    </div>
                  )}
                </div>
              ) : (
                conversations.map((msg) => {
                  // Render backend messages - PURE BACKEND ONLY
                  const userInfo = getMessageUserInfo(msg);
                  const isOwnMessage = msg.isFromUser;

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start ${
                        isOwnMessage ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {!isOwnMessage && (
                        <img
                          src={userInfo.avatar}
                          alt={userInfo.name}
                          className='w-8 h-8 rounded-full object-cover mr-3'
                        />
                      )}
                      <div
                        className={`max-w-[70%] p-3 rounded-lg ${
                          isOwnMessage
                            ? 'bg-blue-600 text-white rounded-br-none'
                            : 'bg-gray-100 text-gray-800 rounded-bl-none'
                        }`}
                      >
                        <div className='font-semibold text-sm mb-1'>
                          {isOwnMessage
                            ? 'Anda'
                            : `${userInfo.name} (${userInfo.role})`}
                        </div>
                        <p className='text-sm'>{msg.message}</p>
                        <span
                          className={`block text-xs mt-1 ${
                            isOwnMessage ? 'text-blue-200' : 'text-gray-500'
                          }`}
                        >
                          {new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      {isOwnMessage && (
                        <img
                          src={userInfo.avatar}
                          alt={userInfo.name}
                          className='w-8 h-8 rounded-full object-cover ml-3'
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Message Input */}
            <form
              onSubmit={handleSendMessage}
              className='p-4 border-t border-gray-200 bg-gray-50'
            >
              {/* Status indicator */}
              {error && (
                <div className='mb-3 p-2 bg-yellow-100 border border-yellow-300 rounded-md text-yellow-800 text-sm flex items-center'>
                  <AlertTriangle className='w-4 h-4 mr-2' />
                  {error}
                </div>
              )}

              <div className='flex items-center space-x-3'>
                <input
                  type='text'
                  placeholder={
                    isLoading
                      ? 'Mengirim...'
                      : 'Ketik keluhan atau pertanyaan Anda...'
                  }
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className='flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100'
                  disabled={!user || isLoading}
                />
                <button
                  type='submit'
                  className='bg-blue-600 text-white p-3 rounded-md hover:bg-blue-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center'
                  disabled={!user || !message.trim() || isLoading}
                >
                  {isLoading ? (
                    <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-white'></div>
                  ) : (
                    <Send className='w-5 h-5' />
                  )}
                </button>
              </div>
              <div className='flex items-center justify-between mt-2'>
                <p className='text-xs text-gray-500'>
                  💡 Pesan Anda akan dikirim ke semua admin dan master untuk
                  respons yang cepat
                </p>
                <div className='flex items-center text-xs'>
                  <div
                    className={`w-2 h-2 rounded-full mr-1 ${
                      connectionStatus === 'connected'
                        ? 'bg-green-500'
                        : connectionStatus === 'connecting'
                        ? 'bg-yellow-500'
                        : 'bg-red-500'
                    }`}
                  ></div>
                  <span
                    className={
                      connectionStatus === 'connected'
                        ? 'text-green-600'
                        : connectionStatus === 'connecting'
                        ? 'text-yellow-600'
                        : 'text-red-600'
                    }
                  >
                    {connectionStatus === 'connected'
                      ? 'Online'
                      : connectionStatus === 'connecting'
                      ? 'Connecting...'
                      : 'Offline'}
                  </span>
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
