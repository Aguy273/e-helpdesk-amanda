'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  Info,
  Smile,
  Paperclip,
  FileText,
  Users,
  Radio,
  Edit3,
  Trash2,
  MoreHorizontal,
  MessageCircle,
  Megaphone,
  Clock,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import {
  getAllBroadcasts,
  createBroadcast,
  updateBroadcast,
  deleteBroadcast,
  canCreateBroadcast,
  canEditBroadcast,
  canDeleteBroadcast,
  formatBroadcastTimestamp,
  getFileType,
  formatFileSize,
} from '@/services/broadcasts';
import type { BroadcastMessage } from '@/services/broadcasts';

interface BroadcastWindowProps {
  currentUserRole: 'ADMIN' | 'MASTER' | 'STAFF';
}

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  message: string;
  timestamp: string;
  type: 'text';
  files?: string[];
}

export function BroadcastWindow({ currentUserRole }: BroadcastWindowProps) {
  const { user, addBroadcastNotification } = useUserStore();

  // Broadcast state
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [broadcasts, setBroadcasts] = useState<BroadcastMessage[]>([]);
  const [isLoadingBroadcasts, setIsLoadingBroadcasts] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [editingBroadcast, setEditingBroadcast] =
    useState<BroadcastMessage | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Chat state
  const [activeTab, setActiveTab] = useState<'broadcasts' | 'chat'>(
    'broadcasts'
  );
  const [chatMessage, setChatMessage] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Refs
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatFileInputRef = useRef<HTMLInputElement>(null);

  // Load broadcasts
  const loadBroadcasts = useCallback(async () => {
    setIsLoadingBroadcasts(true);
    setError(null);
    try {
      const response = await getAllBroadcasts({ limit: 50 });
      if (response.success && response.data) {
        setBroadcasts(response.data);
      } else {
        setError('Failed to load broadcasts: ' + response.message);
      }
    } catch (error) {
      setError('Error loading broadcasts');
      console.error('Error loading broadcasts:', error);
    } finally {
      setIsLoadingBroadcasts(false);
    }
  }, []);

  // Load chat messages (simulated for now)
  const loadChatMessages = useCallback(async () => {
    setIsLoadingChat(true);
    setChatError(null);
    try {
      // Simulate loading chat messages
      setTimeout(() => {
        if (chatMessages.length === 0) {
          setChatMessages([
            {
              id: '1',
              senderId: 'system',
              senderName: 'System',
              message:
                'Welcome to Broadcast Room Chat! Discuss about broadcasts and announcements here.',
              timestamp: new Date().toISOString(),
              type: 'text',
            },
          ]);
        }
        setIsLoadingChat(false);
      }, 500);
    } catch (error) {
      setChatError('Error loading chat messages');
      setIsLoadingChat(false);
    }
  }, [chatMessages.length]);

  // Initial load
  useEffect(() => {
    loadBroadcasts();
  }, [loadBroadcasts]);

  // Load chat when switching to chat tab
  useEffect(() => {
    if (activeTab === 'chat' && chatMessages.length === 0) {
      loadChatMessages();
    }
  }, [activeTab, loadChatMessages, chatMessages.length]);

  // Auto scroll to bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [broadcasts, chatMessages, activeTab]);

  // Function to send broadcast notification to relevant users
  const sendBroadcastNotification = (broadcast: BroadcastMessage) => {
    if (!user) return;

    addBroadcastNotification({
      message: broadcast.message,
      createdBy: user.id,
      createdByName: user.name,
    });
  };

  // Send or update broadcast
  const handleSendMessage = async () => {
    if (!message.trim() && selectedFiles.length === 0) return;
    if (!user) return;

    if (!editingBroadcast && !canCreateBroadcast(currentUserRole)) {
      setError('You do not have permission to create broadcasts');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      let response;

      if (editingBroadcast) {
        if (!canEditBroadcast(editingBroadcast, user.id, currentUserRole)) {
          setError('You can only edit your own broadcasts');
          return;
        }

        response = await updateBroadcast(
          editingBroadcast.id,
          message,
          selectedFiles,
          true
        );
      } else {
        // Create new broadcast dengan notifikasi
        response = await createBroadcast(message, selectedFiles, true);

        // Setelah berhasil membuat broadcast, kirim notifikasi ke semua user yang relevan
        if (response.success && response.data) {
          sendBroadcastNotification(response.data);
        }
      }

      if (response.success) {
        setMessage('');
        setSelectedFiles([]);
        setEditingBroadcast(null);
        loadBroadcasts();
      } else {
        setError(response.message);
      }
    } catch (error) {
      setError('Error sending message');
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Send chat message
  const handleSendChatMessage = async () => {
    if (!chatMessage.trim()) return;
    if (!user) return;

    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      senderId: user.id,
      senderName: user.name,
      message: chatMessage.trim(),
      timestamp: new Date().toISOString(),
      type: 'text',
    };

    setChatMessages((prev) => [...prev, newMessage]);
    setChatMessage('');
  };

  // Delete broadcast
  const handleDeleteBroadcast = async (broadcast: BroadcastMessage) => {
    if (!user || !canDeleteBroadcast(broadcast, user.id, currentUserRole)) {
      setError('You can only delete your own broadcasts');
      return;
    }

    if (!confirm('Are you sure you want to delete this broadcast?')) return;

    try {
      const response = await deleteBroadcast(broadcast.id);
      if (response.success) {
        loadBroadcasts();
      } else {
        setError('Failed to delete broadcast: ' + response.message);
      }
    } catch (error) {
      setError('Error deleting broadcast');
      console.error('Error deleting broadcast:', error);
    }
  };

  // Start editing
  const handleEditBroadcast = (broadcast: BroadcastMessage) => {
    if (!user || !canEditBroadcast(broadcast, user.id, currentUserRole)) {
      setError('You can only edit your own broadcasts');
      return;
    }

    setEditingBroadcast(broadcast);
    setMessage(broadcast.message);
    setSelectedFiles([]);
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingBroadcast(null);
    setMessage('');
    setSelectedFiles([]);
  };

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 10) {
      setError('Maximum 10 files allowed');
      return;
    }
    setSelectedFiles(files);
  };

  // Remove selected file
  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Format message content with links and file attachments
  const formatMessageContent = (broadcast: BroadcastMessage) => {
    const messageElement = (
      <div className='mb-2'>
        <p className='text-gray-900 whitespace-pre-wrap break-words'>
          {broadcast.message}
        </p>
      </div>
    );

    const filesElement = broadcast.files && broadcast.files.length > 0 && (
      <div className='mt-2 space-y-2'>
        {broadcast.files.map((fileUrl, index) => {
          const fileName = fileUrl.split('/').pop() || 'file';
          const fileType = getFileType(fileName);

          return (
            <div
              key={index}
              className='flex items-center space-x-2 bg-gray-50 rounded-lg p-2'
            >
              {fileType === 'image' ? (
                <img
                  src={fileUrl}
                  alt={fileName}
                  className='w-16 h-16 object-cover rounded'
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <FileText className='w-6 h-6 text-blue-500' />
              )}
              <div className='flex-1 min-w-0'>
                <p className='text-sm font-medium text-gray-900 truncate'>
                  {fileName}
                </p>
                <p className='text-xs text-gray-500'>Attachment</p>
              </div>
              <a
                href={fileUrl}
                target='_blank'
                rel='noopener noreferrer'
                className='text-blue-600 hover:text-blue-800 text-sm underline'
              >
                View
              </a>
            </div>
          );
        })}
      </div>
    );

    return (
      <div>
        {messageElement}
        {filesElement}
      </div>
    );
  };

  if (!user) {
    return (
      <div className='flex-1 flex items-center justify-center p-8'>
        <div className='text-center'>
          <Radio className='w-16 h-16 text-gray-400 mx-auto mb-4' />
          <h3 className='text-lg font-medium text-gray-900 mb-2'>
            Authentication Required
          </h3>
          <p className='text-gray-500'>
            Please log in to access broadcast room
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className='flex-1 flex flex-col bg-white h-full'>
      {/* Header with tabs - Fixed at top */}
      <div className='flex-shrink-0 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-red-50'>
        {/* Top header */}
        <div className='flex items-center justify-between p-4'>
          <div className='flex items-center space-x-3'>
            <div className='w-10 h-10 bg-gradient-to-r from-orange-400 to-red-500 rounded-full flex items-center justify-center'>
              <Radio className='w-5 h-5 text-white' />
            </div>
            <div>
              <h2 className='text-lg font-semibold text-gray-900'>
                📢 Broadcast Room
              </h2>
              <p className='text-sm text-gray-600'>
                {activeTab === 'broadcasts'
                  ? `Informasi dan pengumuman • ${broadcasts.length} broadcasts`
                  : `Chat dan diskusi • ${chatMessages.length} messages`}
              </p>
            </div>
          </div>

          <div className='flex items-center space-x-2'>
            <button
              onClick={() => {
                if (activeTab === 'broadcasts') {
                  loadBroadcasts();
                } else {
                  loadChatMessages();
                }
              }}
              disabled={
                activeTab === 'broadcasts' ? isLoadingBroadcasts : isLoadingChat
              }
              className='p-2 text-gray-600 hover:text-gray-800 hover:bg-white rounded-lg transition-colors'
              title='Refresh'
            >
              <MoreHorizontal
                className={`w-5 h-5 ${
                  (
                    activeTab === 'broadcasts'
                      ? isLoadingBroadcasts
                      : isLoadingChat
                  )
                    ? 'animate-spin'
                    : ''
                }`}
              />
            </button>
            <div className='flex items-center space-x-1 text-sm text-gray-600'>
              <Users className='w-4 h-4' />
              <span>All Users</span>
            </div>
          </div>
        </div>

        {/* Tab navigation */}
        <div className='px-4 pb-2'>
          <div className='flex space-x-1 bg-white/50 rounded-lg p-1'>
            <button
              onClick={() => setActiveTab('broadcasts')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'broadcasts'
                  ? 'bg-white text-orange-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-white/50'
              }`}
            >
              <Megaphone className='w-4 h-4' />
              <span>Broadcasts</span>
              <span className='bg-orange-100 text-orange-800 text-xs px-2 py-0.5 rounded-full'>
                {broadcasts.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'chat'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-white/50'
              }`}
            >
              <MessageCircle className='w-4 h-4' />
              <span>Chat</span>
              <span className='bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full'>
                {chatMessages.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Error Display - Fixed below header */}
      {(error || chatError) && (
        <div className='flex-shrink-0 p-3 bg-red-50 border-l-4 border-red-400 text-red-700'>
          <div className='flex'>
            <div className='ml-3'>
              <p className='text-sm'>{error || chatError}</p>
              <button
                onClick={() => {
                  setError(null);
                  setChatError(null);
                }}
                className='mt-1 text-xs text-red-600 underline'
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content Area - Scrollable */}
      <div
        ref={chatContainerRef}
        className='flex-1 overflow-y-auto p-4 space-y-4'
      >
        {activeTab === 'broadcasts' ? (
          // Broadcasts Content
          <>
            {isLoadingBroadcasts ? (
              <div className='flex items-center justify-center p-8'>
                <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500'></div>
                <span className='ml-3 text-gray-600'>
                  Loading broadcasts...
                </span>
              </div>
            ) : broadcasts.length === 0 ? (
              <div className='text-center p-8'>
                <Radio className='w-16 h-16 text-gray-400 mx-auto mb-4' />
                <h3 className='text-lg font-medium text-gray-900 mb-2'>
                  No broadcasts yet
                </h3>
                <p className='text-gray-500 mb-4'>
                  {canCreateBroadcast(currentUserRole)
                    ? 'Be the first to share an announcement!'
                    : 'Wait for announcements from other users'}
                </p>
              </div>
            ) : (
              broadcasts.map((broadcast) => (
                <div key={broadcast.id} className='flex space-x-3'>
                  <img
                    src='/placeholder.svg'
                    alt={broadcast.user.name}
                    className='w-8 h-8 rounded-full object-cover flex-shrink-0'
                  />

                  <div className='flex-1 min-w-0'>
                    <div className='flex items-center space-x-2 mb-1'>
                      <span className='text-sm font-medium text-gray-900'>
                        {broadcast.user.name}
                      </span>
                      <span className='text-xs text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full uppercase font-medium'>
                        {broadcast.user.role.name}
                      </span>
                      <span className='text-xs text-gray-500'>
                        {formatBroadcastTimestamp(broadcast.createdAt)}
                      </span>

                      {/* Action buttons for own messages or master */}
                      {user &&
                        (canEditBroadcast(
                          broadcast,
                          user.id,
                          currentUserRole
                        ) ||
                          canDeleteBroadcast(
                            broadcast,
                            user.id,
                            currentUserRole
                          )) && (
                          <div className='flex items-center space-x-1 ml-auto'>
                            {canEditBroadcast(
                              broadcast,
                              user.id,
                              currentUserRole
                            ) && (
                              <button
                                onClick={() => handleEditBroadcast(broadcast)}
                                className='p-1 text-gray-400 hover:text-blue-600 transition-colors'
                                title='Edit broadcast'
                              >
                                <Edit3 className='w-3 h-3' />
                              </button>
                            )}
                            {canDeleteBroadcast(
                              broadcast,
                              user.id,
                              currentUserRole
                            ) && (
                              <button
                                onClick={() => handleDeleteBroadcast(broadcast)}
                                className='p-1 text-gray-400 hover:text-red-600 transition-colors'
                                title='Delete broadcast'
                              >
                                <Trash2 className='w-3 h-3' />
                              </button>
                            )}
                          </div>
                        )}
                    </div>

                    <div className='bg-gradient-to-r from-orange-50 to-red-50 rounded-2xl px-4 py-3'>
                      {formatMessageContent(broadcast)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </>
        ) : (
          // Chat Content
          <>
            {isLoadingChat ? (
              <div className='flex items-center justify-center p-8'>
                <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500'></div>
                <span className='ml-3 text-gray-600'>Loading chat...</span>
              </div>
            ) : chatMessages.length === 0 ? (
              <div className='text-center p-8'>
                <MessageCircle className='w-16 h-16 text-gray-400 mx-auto mb-4' />
                <h3 className='text-lg font-medium text-gray-900 mb-2'>
                  No chat messages yet
                </h3>
                <p className='text-gray-500 mb-4'>
                  Start a conversation about broadcasts and announcements!
                </p>
              </div>
            ) : (
              chatMessages.map((msg) => {
                const isOwnMessage = msg.senderId === user?.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${
                      isOwnMessage ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div className='flex items-end space-x-2 max-w-xs lg:max-w-md'>
                      {!isOwnMessage && (
                        <img
                          src='/placeholder.svg'
                          alt={msg.senderName}
                          className='w-8 h-8 rounded-full object-cover'
                        />
                      )}
                      <div>
                        {!isOwnMessage && (
                          <div className='text-xs text-gray-500 mb-1 ml-2'>
                            {msg.senderName}
                          </div>
                        )}
                        <div
                          className={`px-4 py-2 rounded-2xl ${
                            isOwnMessage
                              ? 'bg-blue-500 text-white rounded-br-md'
                              : 'bg-white text-gray-800 rounded-bl-md shadow-sm'
                          }`}
                        >
                          <p className='text-sm'>{msg.message}</p>
                        </div>
                        <div
                          className={`text-xs text-gray-500 mt-1 flex items-center ${
                            isOwnMessage ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <Clock className='w-3 h-3 mr-1' />
                          {new Date(msg.timestamp).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                      {isOwnMessage && (
                        <img
                          src='/placeholder.svg'
                          alt={msg.senderName}
                          className='w-8 h-8 rounded-full object-cover'
                        />
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}
      </div>

      {/* Input Area - Fixed at bottom */}
      {activeTab === 'broadcasts' ? (
        // Broadcast Input Area
        (canCreateBroadcast(currentUserRole) || editingBroadcast) && (
          <div className='flex-shrink-0 border-t border-gray-200 bg-gray-50'>
            {/* Editing indicator */}
            {editingBroadcast && (
              <div className='mx-4 mt-3 mb-2 p-2 bg-blue-50 border border-blue-200 rounded-lg'>
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-blue-800'>
                    Editing broadcast from{' '}
                    {formatBroadcastTimestamp(editingBroadcast.createdAt)}
                  </span>
                  <button
                    onClick={handleCancelEdit}
                    className='text-blue-600 hover:text-blue-800 text-sm underline'
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Selected files preview */}
            {selectedFiles.length > 0 && (
              <div className='mx-4 mt-3 mb-2 p-3 bg-white rounded-lg border border-gray-200'>
                <div className='flex items-center justify-between mb-2'>
                  <span className='text-sm font-medium text-gray-700'>
                    Selected files ({selectedFiles.length}/10)
                  </span>
                </div>
                <div className='space-y-2 max-h-32 overflow-y-auto'>
                  {selectedFiles.map((file, index) => (
                    <div
                      key={index}
                      className='flex items-center justify-between p-2 bg-gray-50 rounded'
                    >
                      <div className='flex items-center space-x-2 flex-1 min-w-0'>
                        <FileText className='w-4 h-4 text-blue-500 flex-shrink-0' />
                        <span className='text-sm text-gray-700 truncate'>
                          {file.name}
                        </span>
                        <span className='text-xs text-gray-500 flex-shrink-0'>
                          ({formatFileSize(file.size)})
                        </span>
                      </div>
                      <button
                        onClick={() => removeFile(index)}
                        className='text-red-600 hover:text-red-800 text-sm ml-2 flex-shrink-0'
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className='p-4'>
              <div className='flex items-start space-x-2'>
                <div className='flex-1'>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      editingBroadcast
                        ? 'Update your broadcast...'
                        : 'Share an announcement...'
                    }
                    className='w-full p-3 border border-gray-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent'
                    rows={3}
                    maxLength={2000}
                    disabled={isLoading}
                  />
                  <div className='flex items-center justify-between mt-2 text-xs text-gray-500'>
                    <span>{message.length}/2000 characters</span>
                    {message.length > 1900 && (
                      <span className='text-red-500'>Approaching limit</span>
                    )}
                  </div>
                </div>

                <div className='flex flex-col space-y-2'>
                  <input
                    ref={fileInputRef}
                    type='file'
                    multiple
                    onChange={handleFileSelect}
                    className='hidden'
                    accept='image/*,.pdf,.doc,.docx,.txt'
                  />

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading || selectedFiles.length >= 10}
                    className='p-3 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-50'
                    title='Attach files'
                  >
                    <Paperclip className='w-5 h-5' />
                  </button>

                  <button
                    onClick={handleSendMessage}
                    disabled={
                      isLoading ||
                      (!message.trim() && selectedFiles.length === 0)
                    }
                    className='p-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:from-orange-600 hover:to-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                    title={
                      editingBroadcast ? 'Update broadcast' : 'Send broadcast'
                    }
                  >
                    {isLoading ? (
                      <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-white'></div>
                    ) : (
                      <Send className='w-5 h-5' />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      ) : (
        // Chat Input Area - Available for all users
        <div className='flex-shrink-0 p-4 border-t border-gray-200 bg-blue-50'>
          <div className='flex items-end space-x-2'>
            <div className='flex-1'>
              <input
                type='text'
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                placeholder='Type your message...'
                className='w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSendChatMessage();
                  }
                }}
              />
            </div>

            <button
              onClick={handleSendChatMessage}
              disabled={!chatMessage.trim()}
              className='p-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
              title='Send message'
            >
              <Send className='w-5 h-5' />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
