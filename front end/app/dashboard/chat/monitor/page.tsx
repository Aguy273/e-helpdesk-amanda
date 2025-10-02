'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { Navbar } from '@/components/Navbar';
import {
  getAllChats,
  getChatStats,
  type ChatConversation,
  type ChatStats,
} from '@/services/chats';
import { Eye, MessageSquare, Users, Clock, Search, Filter } from 'lucide-react';

export default function ChatMonitorPage() {
  const { user, isAuthenticated } = useUserStore();
  const router = useRouter();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [stats, setStats] = useState<ChatStats>({
    totalChats: 0,
    totalResponses: 0,
    activeUsersThisWeek: 0,
    recentChats: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConversation, setSelectedConversation] =
    useState<ChatConversation | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Redirect if not authenticated or not MASTER
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (user?.role?.name !== 'MASTER') {
      router.push('/dashboard');
      return;
    }
  }, [isAuthenticated, user, router]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [chatsResponse, statsResponse] = await Promise.all([
        getAllChats(searchQuery),
        getChatStats(),
      ]);

      if (chatsResponse.success) {
        setConversations(chatsResponse.data);
      }

      if (statsResponse.success) {
        setStats(statsResponse.data);
      }
    } catch (error) {
      console.error('Error fetching chat data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    if (user?.role?.name === 'MASTER') {
      fetchData();
    }
  }, [user, fetchData]);

  const handleViewConversation = (conversation: ChatConversation) => {
    setSelectedConversation(conversation);
    setShowModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isAuthenticated || user?.role?.name !== 'MASTER') {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
          <p className='mt-4 text-gray-600'>Memuat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar showReports showChat />

      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-gray-900'>Monitoring Chat</h1>
          <p className='text-gray-600 mt-2'>
            Monitor semua percakapan antara admin, staff, dan pengguna
          </p>
        </div>

        {/* Statistics Cards */}
        <div className='grid grid-cols-1 md:grid-cols-4 gap-6 mb-8'>
          <div className='bg-white rounded-lg shadow-sm p-6'>
            <div className='flex items-center'>
              <MessageSquare className='h-8 w-8 text-blue-600' />
              <div className='ml-3'>
                <p className='text-sm font-medium text-gray-500'>Total Chat</p>
                <p className='text-2xl font-semibold text-gray-900'>
                  {stats.totalChats}
                </p>
              </div>
            </div>
          </div>

          <div className='bg-white rounded-lg shadow-sm p-6'>
            <div className='flex items-center'>
              <Users className='h-8 w-8 text-green-600' />
              <div className='ml-3'>
                <p className='text-sm font-medium text-gray-500'>
                  Total Respons
                </p>
                <p className='text-2xl font-semibold text-gray-900'>
                  {stats.totalResponses}
                </p>
              </div>
            </div>
          </div>

          <div className='bg-white rounded-lg shadow-sm p-6'>
            <div className='flex items-center'>
              <Clock className='h-8 w-8 text-orange-600' />
              <div className='ml-3'>
                <p className='text-sm font-medium text-gray-500'>
                  Pengguna Aktif (7 hari)
                </p>
                <p className='text-2xl font-semibold text-gray-900'>
                  {stats.activeUsersThisWeek}
                </p>
              </div>
            </div>
          </div>

          <div className='bg-white rounded-lg shadow-sm p-6'>
            <div className='flex items-center'>
              <Eye className='h-8 w-8 text-purple-600' />
              <div className='ml-3'>
                <p className='text-sm font-medium text-gray-500'>Percakapan</p>
                <p className='text-2xl font-semibold text-gray-900'>
                  {conversations.length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
          <div className='flex items-center space-x-4'>
            <div className='flex-1'>
              <div className='relative'>
                <Search className='absolute left-3 top-3 h-4 w-4 text-gray-400' />
                <input
                  type='text'
                  placeholder='Cari berdasarkan nama, email, atau pesan...'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                />
              </div>
            </div>
            <button
              onClick={fetchData}
              className='px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2'
            >
              <Filter className='h-4 w-4' />
              <span>Filter</span>
            </button>
          </div>
        </div>

        {/* Conversations List */}
        <div className='bg-white rounded-lg shadow-sm overflow-hidden'>
          <div className='px-6 py-4 border-b border-gray-200'>
            <h3 className='text-lg font-medium text-gray-900'>
              Daftar Percakapan
            </h3>
          </div>

          {isLoading ? (
            <div className='p-8 text-center'>
              <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto'></div>
              <p className='mt-4 text-gray-600'>Memuat percakapan...</p>
            </div>
          ) : conversations.length === 0 ? (
            <div className='p-8 text-center'>
              <MessageSquare className='h-12 w-12 text-gray-400 mx-auto' />
              <p className='mt-4 text-gray-600'>
                Tidak ada percakapan ditemukan
              </p>
            </div>
          ) : (
            <div className='divide-y divide-gray-200'>
              {conversations.map((conversation, index) => (
                <div
                  key={conversation.user.id + index}
                  className='p-6 hover:bg-gray-50'
                >
                  <div className='flex items-center justify-between'>
                    <div className='flex items-center space-x-4'>
                      <div className='flex-shrink-0'>
                        <div className='h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center'>
                          <span className='text-sm font-medium text-gray-700'>
                            {conversation.user.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className='text-sm font-medium text-gray-900'>
                          {conversation.user.name}
                        </p>
                        <p className='text-sm text-gray-500'>
                          {conversation.user.email}
                        </p>
                        <p className='text-xs text-gray-400'>
                          Role: {conversation.user.role.name}
                        </p>
                      </div>
                    </div>

                    <div className='flex items-center space-x-4'>
                      <div className='text-right'>
                        <p className='text-sm text-gray-500'>
                          {conversation.messages.length} pesan
                        </p>
                        {conversation.messages.length > 0 && (
                          <p className='text-xs text-gray-400'>
                            Terakhir:{' '}
                            {formatDate(
                              conversation.messages[
                                conversation.messages.length - 1
                              ].createdAt
                            )}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleViewConversation(conversation)}
                        className='px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-1'
                      >
                        <Eye className='h-4 w-4' />
                        <span>Lihat</span>
                      </button>
                    </div>
                  </div>

                  {/* Preview last message */}
                  {conversation.messages.length > 0 && (
                    <div className='mt-4 p-3 bg-gray-50 rounded-md'>
                      <p className='text-sm text-gray-600'>
                        <span className='font-medium'>
                          {conversation.messages[
                            conversation.messages.length - 1
                          ].isFromUser
                            ? conversation.user.name
                            : conversation.messages[
                                conversation.messages.length - 1
                              ].admin?.name || 'Admin'}
                          :
                        </span>{' '}
                        {conversation.messages[conversation.messages.length - 1]
                          .message.length > 100
                          ? conversation.messages[
                              conversation.messages.length - 1
                            ].message.substring(0, 100) + '...'
                          : conversation.messages[
                              conversation.messages.length - 1
                            ].message}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Conversation Detail Modal */}
      {showModal && selectedConversation && (
        <div className='fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4'>
          <div className='bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden'>
            <div className='px-6 py-4 border-b border-gray-200 flex items-center justify-between'>
              <div>
                <h3 className='text-lg font-medium text-gray-900'>
                  Percakapan dengan {selectedConversation.user.name}
                </h3>
                <p className='text-sm text-gray-500'>
                  {selectedConversation.user.email} •{' '}
                  {selectedConversation.user.role.name}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className='text-gray-400 hover:text-gray-600'
              >
                <span className='sr-only'>Close</span>
                <svg
                  className='h-6 w-6'
                  fill='none'
                  viewBox='0 0 24 24'
                  stroke='currentColor'
                >
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth={2}
                    d='M6 18L18 6M6 6l12 12'
                  />
                </svg>
              </button>
            </div>

            <div className='p-6 max-h-96 overflow-y-auto'>
              {selectedConversation.messages.length === 0 ? (
                <p className='text-center text-gray-500'>Belum ada pesan</p>
              ) : (
                <div className='space-y-4'>
                  {selectedConversation.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.isFromUser ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          message.isFromUser
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 text-gray-900'
                        }`}
                      >
                        {!message.isFromUser && (
                          <p className='text-xs font-medium mb-1'>
                            {message.admin?.name || 'Admin'} •{' '}
                            {message.admin?.role?.name || 'ADMIN'}
                          </p>
                        )}
                        <p className='text-sm'>{message.message}</p>
                        <p
                          className={`text-xs mt-1 ${
                            message.isFromUser
                              ? 'text-blue-200'
                              : 'text-gray-500'
                          }`}
                        >
                          {formatDate(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className='px-6 py-4 border-t border-gray-200 bg-gray-50'>
              <button
                onClick={() => setShowModal(false)}
                className='px-4 py-2 text-sm text-gray-600 hover:text-gray-800'
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
