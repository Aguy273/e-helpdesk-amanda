'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { NotificationDropdown } from './NotificationDropdown';
import { ProfileModal } from './ProfileModal';
import {
  Menu,
  X,
  MessageCircle,
  FileText,
  Users,
  Settings,
  LogOut,
  ChevronDown,
  User,
  Plus,
} from 'lucide-react';
import Link from 'next/link';

interface NavbarProps {
  showReports?: boolean;
  showChat?: boolean;
  showUsers?: boolean;
  showCreateReport?: boolean;
}

export function Navbar({
  showReports = false,
  showChat = false,
  showUsers = false,
  showCreateReport = false,
}: NavbarProps) {
  const { user, logout, getChatMessages, getStaffConversations } =
    useUserStore();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    router.push('/login');
    setIsProfileDropdownOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleProfileClick = () => {
    setIsProfileModalOpen(true);
    setIsProfileDropdownOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleSettingsClick = () => {
    router.push('/dashboard/setting');
    setIsProfileDropdownOpen(false);
    setIsMobileMenuOpen(false);
  };

  const navigateToReports = () => {
    router.push('/dashboard/reports');
    setIsMobileMenuOpen(false);
  };

  const navigateToChat = () => {
    router.push('/dashboard/chat');
    setIsMobileMenuOpen(false);
  };

  const navigateToUsers = () => {
    router.push('/dashboard/users');
    setIsMobileMenuOpen(false);
  };

  const navigateToDashboard = () => {
    router.push('/dashboard');
    setIsMobileMenuOpen(false);
  };

  const navigateToCreateReport = () => {
    router.push('/dashboard/create-report');
    setIsMobileMenuOpen(false);
  };

  const getUnreadChatCount = () => {
    if (!user) return 0;

    const allMessages = getChatMessages();
    let unreadCount = 0;

    console.log('Navbar - getUnreadChatCount:', {
      user: user.name,
      role: user.role?.name,
      totalMessages: allMessages.length,
    });

    if (user.role?.name === 'STAFF') {
      // For staff, count unread messages from admin/master users
      const staffMessages = allMessages.filter(
        (msg) =>
          msg.chatChannel?.startsWith(`staff-${user.id}-`) &&
          msg.senderId !== user.id &&
          !msg.read
      );
      unreadCount = staffMessages.length;
      console.log('Navbar - Staff unread messages:', unreadCount);
    } else if (user.role?.name === 'ADMIN' || user.role?.name === 'MASTER') {
      // For admin/master, count unread messages from other admin/master users
      const directMessages = allMessages.filter(
        (msg) =>
          msg.recipientId === user.id &&
          !msg.read &&
          !msg.chatChannel?.startsWith('staff-')
      );

      // Also count unread messages from staff users
      const staffConversations = getStaffConversations(user.id);
      const staffUnreadCount = staffConversations.reduce(
        (total, conv) => total + conv.unreadCount,
        0
      );

      unreadCount = directMessages.length + staffUnreadCount;
      console.log('Navbar - Admin/Master unread:', {
        directMessages: directMessages.length,
        staffUnreadCount,
        total: unreadCount,
        staffConversations: staffConversations.length,
      });
    }

    return unreadCount;
  };

  const unreadChatCount = getUnreadChatCount();

  const ChatNotificationBubble = ({ count }: { count: number }) => {
    if (count === 0) return null;

    return (
      <span className='absolute -top-2 -right-2 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs rounded-full min-w-[20px] h-5 flex items-center justify-center font-semibold shadow-lg border-2 border-white animate-pulse'>
        {count > 99 ? '99+' : count}
      </span>
    );
  };

  return (
    <>
      <nav className='bg-white shadow-lg border-b border-gray-200 sticky top-0 z-40'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='flex justify-between items-center h-16'>
            {/* Logo and Brand */}
            <div className='flex items-center'>
              <Link href='/' className='flex items-center space-x-2'>
                <div className='h-12 w-auto'>
                  <img
                    src='/new-logo.png'
                    alt='logoamanda'
                    className='h-full w-auto object-contain'
                  />
                </div>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <div className='hidden md:flex items-center space-x-4 lg:space-x-6'>
              {showReports && (
                <button
                  onClick={navigateToReports}
                  className='flex items-center space-x-1 lg:space-x-2 text-gray-700 hover:text-blue-600 transition-colors px-2 py-1 rounded-md hover:bg-gray-50'
                >
                  <FileText className='w-5 h-5' />
                  <span className='hidden lg:block'>Laporan</span>
                </button>
              )}

              {showCreateReport && user?.role?.name === 'STAFF' && (
                <button
                  onClick={navigateToCreateReport}
                  className='flex items-center space-x-1 lg:space-x-2 text-gray-700 hover:text-blue-600 transition-colors px-2 py-1 rounded-md hover:bg-gray-50'
                >
                  <Plus className='w-5 h-5' />
                  <span className='hidden lg:block'>Buat Laporan</span>
                </button>
              )}

              {showChat && (
                <div className='flex items-center space-x-2'>
                  <button
                    onClick={navigateToChat}
                    className='flex items-center space-x-1 lg:space-x-2 text-gray-700 hover:text-blue-600 transition-colors relative group px-2 py-1 rounded-md hover:bg-gray-50'
                  >
                    <div className='relative'>
                      <MessageCircle className='w-5 h-5 group-hover:scale-110 transition-transform' />
                      <ChatNotificationBubble count={unreadChatCount} />
                    </div>
                    <span className='hidden lg:block'>Chat</span>
                    {unreadChatCount > 0 && (
                      <div className='absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50'>
                        {unreadChatCount} pesan belum dibaca
                      </div>
                    )}
                  </button>

                  {/* Chat Monitor link for MASTER role */}
                  {user?.role?.name === 'MASTER' && (
                    <Link
                      href='/dashboard/chat/monitor'
                      className='flex items-center space-x-1 lg:space-x-2 text-gray-700 hover:text-purple-600 transition-colors px-2 py-1 rounded-md hover:bg-gray-50 border border-gray-300'
                    >
                      <svg
                        className='w-4 h-4'
                        fill='none'
                        stroke='currentColor'
                        viewBox='0 0 24 24'
                        xmlns='http://www.w3.org/2000/svg'
                      >
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth={2}
                          d='M15 12a3 3 0 11-6 0 3 3 0 016 0z'
                        />
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth={2}
                          d='M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'
                        />
                      </svg>
                      <span className='hidden lg:block text-sm'>Monitor</span>
                    </Link>
                  )}
                </div>
              )}

              {showUsers &&
                (user?.role?.name === 'MASTER' ||
                  user?.role?.name === 'ADMIN') && (
                  <button
                    onClick={navigateToUsers}
                    className='flex items-center space-x-1 lg:space-x-2 text-gray-700 hover:text-blue-600 transition-colors px-2 py-1 rounded-md hover:bg-gray-50'
                  >
                    <Users className='w-5 h-5' />
                    <span className='hidden lg:block'>Kelola User</span>
                  </button>
                )}

              <NotificationDropdown />

              {/* Profile Dropdown */}
              <div className='relative' ref={dropdownRef}>
                <button
                  onClick={() =>
                    setIsProfileDropdownOpen(!isProfileDropdownOpen)
                  }
                  className='flex items-center space-x-2 text-gray-700 hover:text-blue-600 transition-colors px-2 py-1 rounded-md hover:bg-gray-50'
                >
                  <div className='w-8 h-8 rounded-full overflow-hidden bg-blue-600 flex items-center justify-center flex-shrink-0'>
                    {user?.avatar ? (
                      <img
                        src={user.avatar || '/placeholder.svg'}
                        alt={user.name}
                        className='w-full h-full object-cover'
                      />
                    ) : (
                      <span className='text-white text-sm font-medium'>
                        {user?.name?.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className='font-medium truncate max-w-[100px] lg:max-w-none'>
                    {user?.name}
                  </span>
                  <ChevronDown className='w-4 h-4 flex-shrink-0' />
                </button>

                {isProfileDropdownOpen && (
                  <div className='absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50'>
                    <button
                      onClick={handleProfileClick}
                      className='w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2'
                    >
                      <User className='w-4 h-4' />
                      <span>Profile</span>
                    </button>

                    {(user?.role?.name === 'MASTER' ||
                      user?.role?.name === 'ADMIN') && (
                      <button
                        onClick={handleSettingsClick}
                        className='w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2'
                      >
                        <Settings className='w-4 h-4' />
                        <span>Settings</span>
                      </button>
                    )}

                    <hr className='my-1' />

                    <button
                      onClick={handleLogout}
                      className='w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2'
                    >
                      <LogOut className='w-4 h-4' />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile menu button */}
            <div className='md:hidden'>
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className='text-gray-700 hover:text-blue-600 transition-colors'
              >
                {isMobileMenuOpen ? (
                  <X className='w-6 h-6' />
                ) : (
                  <Menu className='w-6 h-6' />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className='md:hidden bg-white border-t border-gray-200 shadow-lg'>
            <div className='px-4 py-3 space-y-1 max-h-[calc(100vh-4rem)] overflow-y-auto'>
              {/* User info at top */}
              <div className='flex items-center space-x-3 px-3 py-3 bg-gray-50 rounded-md mb-3'>
                <div className='w-10 h-10 rounded-full overflow-hidden bg-blue-600 flex items-center justify-center flex-shrink-0'>
                  {user?.avatar ? (
                    <img
                      src={user.avatar || '/placeholder.svg'}
                      alt={user.name}
                      className='w-full h-full object-cover'
                    />
                  ) : (
                    <span className='text-white text-sm font-medium'>
                      {user?.name?.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className='flex-1 min-w-0'>
                  <p className='font-medium text-gray-900 truncate'>
                    {user?.name}
                  </p>
                  <p className='text-sm text-gray-500 truncate'>
                    {user?.role?.name}
                  </p>
                </div>
              </div>

              {showReports && (
                <button
                  onClick={navigateToReports}
                  className='w-full text-left flex items-center space-x-3 px-3 py-3 text-gray-700 hover:bg-gray-100 rounded-md transition-colors'
                >
                  <FileText className='w-5 h-5 flex-shrink-0' />
                  <span className='font-medium'>Laporan</span>
                </button>
              )}

              {showCreateReport && user?.role?.name === 'STAFF' && (
                <button
                  onClick={navigateToCreateReport}
                  className='w-full text-left flex items-center space-x-3 px-3 py-3 text-gray-700 hover:bg-gray-100 rounded-md transition-colors'
                >
                  <Plus className='w-5 h-5 flex-shrink-0' />
                  <span className='font-medium'>Buat Laporan</span>
                </button>
              )}

              {showChat && (
                <>
                  <button
                    onClick={navigateToChat}
                    className='w-full text-left flex items-center justify-between px-3 py-3 text-gray-700 hover:bg-gray-100 rounded-md transition-colors'
                  >
                    <div className='flex items-center space-x-3'>
                      <div className='relative flex-shrink-0'>
                        <MessageCircle className='w-5 h-5' />
                        {unreadChatCount > 0 && (
                          <span className='absolute -top-1 -right-1 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs rounded-full min-w-[16px] h-4 flex items-center justify-center font-semibold text-[10px] border border-white'>
                            {unreadChatCount > 9 ? '9+' : unreadChatCount}
                          </span>
                        )}
                      </div>
                      <span className='font-medium'>Chat</span>
                    </div>
                    {unreadChatCount > 0 && (
                      <div className='bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full font-medium flex-shrink-0'>
                        {unreadChatCount} baru
                      </div>
                    )}
                  </button>

                  {/* Chat Monitor for MASTER */}
                  {user?.role?.name === 'MASTER' && (
                    <Link
                      href='/dashboard/chat/monitor'
                      className='w-full text-left flex items-center space-x-3 px-3 py-3 text-purple-700 hover:bg-purple-50 rounded-md transition-colors border border-purple-200 mt-1'
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <svg
                        className='w-5 h-5 flex-shrink-0'
                        fill='none'
                        stroke='currentColor'
                        viewBox='0 0 24 24'
                        xmlns='http://www.w3.org/2000/svg'
                      >
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth={2}
                          d='M15 12a3 3 0 11-6 0 3 3 0 016 0z'
                        />
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth={2}
                          d='M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'
                        />
                      </svg>
                      <span className='font-medium'>Monitor Chat</span>
                    </Link>
                  )}
                </>
              )}

              {showUsers &&
                (user?.role?.name === 'MASTER' ||
                  user?.role?.name === 'ADMIN') && (
                  <button
                    onClick={navigateToUsers}
                    className='w-full text-left flex items-center space-x-3 px-3 py-3 text-gray-700 hover:bg-gray-100 rounded-md transition-colors'
                  >
                    <Users className='w-5 h-5 flex-shrink-0' />
                    <span className='font-medium'>Kelola User</span>
                  </button>
                )}

              <div className='border-t border-gray-200 pt-2 mt-3'>
                <button
                  onClick={handleProfileClick}
                  className='w-full text-left flex items-center space-x-3 px-3 py-3 text-gray-700 hover:bg-gray-100 rounded-md transition-colors'
                >
                  <User className='w-5 h-5 flex-shrink-0' />
                  <span className='font-medium'>Profile</span>
                </button>

                {(user?.role?.name === 'MASTER' ||
                  user?.role?.name === 'ADMIN') && (
                  <button
                    onClick={handleSettingsClick}
                    className='w-full text-left flex items-center space-x-3 px-3 py-3 text-gray-700 hover:bg-gray-100 rounded-md transition-colors'
                  >
                    <Settings className='w-5 h-5 flex-shrink-0' />
                    <span className='font-medium'>Settings</span>
                  </button>
                )}

                <button
                  onClick={handleLogout}
                  className='w-full text-left flex items-center space-x-3 px-3 py-3 text-red-600 hover:bg-red-50 rounded-md transition-colors'
                >
                  <LogOut className='w-5 h-5 flex-shrink-0' />
                  <span className='font-medium'>Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </>
  );
}
