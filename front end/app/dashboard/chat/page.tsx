'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { Navbar } from '@/components/Navbar';
import { ChatWindow } from '@/components/ChatWindow';
import { StaffChatWindow } from '@/components/StaffChatWindow';

function ChatPageContent() {
  const { user, isAuthenticated } = useUserStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get the room parameter from URL
  const initialRoom = searchParams.get('room');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated || !user) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
          <p className='mt-4 text-gray-600'>Memuat...</p>
        </div>
      </div>
    );
  }

  const getPageTitle = () => {
    const userRole = user.role?.name?.toUpperCase();
    switch (userRole) {
      case 'MASTER':
        return 'Chat Master Admin';
      case 'ADMIN':
        return 'Chat Admin';
      case 'STAFF':
        return 'Chat Staff';
      default:
        return 'Chat';
    }
  };

  const getPageDescription = () => {
    const userRole = user.role?.name?.toUpperCase();
    switch (userRole) {
      case 'MASTER':
        return 'Berkomunikasi dengan admin dan staff melalui pilihan konversasi.';
      case 'ADMIN':
        return 'Berkomunikasi dengan staff dan master admin melalui pilihan konversasi.';
      case 'STAFF':
        return 'Berkomunikasi langsung dengan admin dan master untuk mendapat bantuan.';
      default:
        return 'Komunikasi dengan tim.';
    }
  };

  const renderChatComponent = () => {
    const userRole = user.role?.name?.toUpperCase();

    if (userRole === 'STAFF') {
      return <StaffChatWindow />;
    } else if (userRole === 'ADMIN' || userRole === 'MASTER') {
      return (
        <ChatWindow
          currentUserRole={userRole as 'ADMIN' | 'MASTER'}
          initialSelectedRoom={initialRoom}
        />
      );
    }
    return (
      <div className='text-center py-8'>
        <p className='text-red-600'>Role tidak dikenali: {user.role?.name}</p>
        <p className='text-gray-600 text-sm mt-2'>
          Role yang didukung: STAFF, ADMIN, MASTER
        </p>
      </div>
    );
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar showReports showChat />

      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {user?.role.name !== 'STAFF' && (
          <div className='mb-8 bg-white rounded-2xl p-6 shadow-sm'>
            <h1 className='text-3xl font-bold text-gray-900'>
              {getPageTitle()}
            </h1>

            <p className='text-gray-600 mt-2'>{getPageDescription()}</p>
          </div>
        )}

        {renderChatComponent()}
      </main>
    </div>
  );
}

// Main export component with Suspense boundary
export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
          <div className='text-center'>
            <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
            <p className='mt-4 text-gray-600'>Memuat chat...</p>
          </div>
        </div>
      }
    >
      <ChatPageContent />
    </Suspense>
  );
}
