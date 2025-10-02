'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { Navbar } from '@/components/Navbar';
import { AdminDashboard } from '@/components/dashboards/AdminDashboard';
import { MasterDashboard } from '@/components/dashboards/MasterDashboard';
import { StaffDashboard } from '@/components/dashboards/StaffDashboard';
import { FixNotifications } from '@/components/FixNotifications';

export default function DashboardPage() {
  const { user, isAuthenticated } = useUserStore();
  const router = useRouter();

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

  const renderDashboard = () => {
    switch (user.role?.name) {
      case 'MASTER':
        return <MasterDashboard />;
      case 'ADMIN':
        return <AdminDashboard />;
      case 'STAFF':
        return <StaffDashboard />;
      default:
        return (
          <div className='text-center py-8'>
            <p className='text-red-600'>
              Role tidak dikenali: {user.role?.name}
            </p>
          </div>
        );
    }
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar
        showReports
        showChat
        showUsers={user.role?.name === 'MASTER' || user.role?.name === 'ADMIN'}
        showCreateReport={user.role?.name === 'STAFF'}
      />
      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8'>
        <FixNotifications />
        {renderDashboard()}
      </main>
    </div>
  );
}
