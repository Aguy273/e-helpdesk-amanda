'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { Navbar } from '@/components/Navbar';
import {
  Users,
  Shield,
  Settings,
  ChevronRight,
  UserCog,
  Database,
  Bell,
  Lock,
} from 'lucide-react';

export default function SettingsPage() {
  const { user, isAuthenticated } = useUserStore();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    // Only master and admin can access settings
    if (user && user.role?.name !== 'MASTER' && user.role?.name !== 'ADMIN') {
      router.push('/dashboard');
      return;
    }
  }, [isAuthenticated, user, router]);

  // Loading state
  if (
    !isAuthenticated ||
    !user ||
    (user.role?.name !== 'MASTER' && user.role?.name !== 'ADMIN')
  ) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
          <p className='mt-4 text-gray-600'>Memuat...</p>
        </div>
      </div>
    );
  }

  const navigateToUsers = () => {
    router.push('/dashboard/users');
  };

  const getPageTitle = () => {
    switch (user?.role?.name) {
      case 'MASTER':
        return 'Pengaturan Sistem';
      case 'ADMIN':
        return 'Pengaturan Admin';
      default:
        return 'Pengaturan';
    }
  };

  const getPageDescription = () => {
    switch (user?.role?.name) {
      case 'MASTER':
        return 'Kelola seluruh sistem dan pengguna';
      case 'ADMIN':
        return 'Kelola pengaturan dan staff di bawah supervisi Anda';
      default:
        return 'Kelola pengaturan sistem';
    }
  };

  const settings = [
    {
      id: 'user-management',
      title: 'Manajemen User',
      description:
        user?.role?.name === 'MASTER'
          ? 'Kelola admin dan staff dalam sistem'
          : 'Kelola staff yang berada di bawah supervisi Anda',
      icon: Users,
      onClick: navigateToUsers,
      available: true,
      color: 'bg-blue-500',
    },
    {
      id: 'role-permissions',
      title: 'Role & Permissions',
      description: 'Atur hak akses dan permission untuk setiap role',
      icon: Shield,
      onClick: () => {
        // TODO: Implement role management
        alert('Fitur ini akan segera tersedia');
      },
      available: user?.role?.name === 'MASTER',
      color: 'bg-purple-500',
    },
    {
      id: 'system-settings',
      title: 'Pengaturan Sistem',
      description: 'Konfigurasi umum sistem dan preferensi',
      icon: Settings,
      onClick: () => {
        // TODO: Implement system settings
        alert('Fitur ini akan segera tersedia');
      },
      available: user?.role?.name === 'MASTER',
      color: 'bg-green-500',
    },
    {
      id: 'notification-settings',
      title: 'Pengaturan Notifikasi',
      description: 'Kelola template dan konfigurasi notifikasi',
      icon: Bell,
      onClick: () => {
        // TODO: Implement notification settings
        alert('Fitur ini akan segera tersedia');
      },
      available: true,
      color: 'bg-yellow-500',
    },
    {
      id: 'security-settings',
      title: 'Pengaturan Keamanan',
      description: 'Atur kebijakan password dan keamanan sistem',
      icon: Lock,
      onClick: () => {
        // TODO: Implement security settings
        alert('Fitur ini akan segera tersedia');
      },
      available: user?.role?.name === 'MASTER',
      color: 'bg-red-500',
    },
    {
      id: 'database-management',
      title: 'Manajemen Database',
      description: 'Backup, restore, dan maintenance database',
      icon: Database,
      onClick: () => {
        // TODO: Implement database management
        alert('Fitur ini akan segera tersedia');
      },
      available: user?.role?.name === 'MASTER',
      color: 'bg-indigo-500',
    },
  ];

  const availableSettings = settings.filter((setting) => setting.available);

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar showReports showChat showUsers />

      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header Section */}
        <div className='mb-8'>
          <div className='flex items-center space-x-3 mb-4'>
            <div className='bg-blue-600 p-2 rounded-lg'>
              <Settings className='h-6 w-6 text-white' />
            </div>
            <div>
              <h1 className='text-3xl font-bold text-gray-900'>
                {getPageTitle()}
              </h1>
              <p className='text-gray-600 mt-1'>{getPageDescription()}</p>
            </div>
          </div>

          <div className='bg-blue-50 border border-blue-200 rounded-md p-4'>
            <div className='flex'>
              <div className='flex-shrink-0'>
                <UserCog className='h-5 w-5 text-blue-400' />
              </div>
              <div className='ml-3'>
                <h3 className='text-sm font-medium text-blue-800'>
                  Role Anda: {user?.role?.name}
                </h3>
                <div className='mt-2 text-sm text-blue-700'>
                  <p>
                    {user?.role?.name === 'MASTER'
                      ? 'Sebagai Master, Anda memiliki akses penuh ke semua pengaturan sistem.'
                      : 'Sebagai Admin, Anda dapat mengelola staff dan beberapa pengaturan terbatas.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Settings Grid */}
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
          {availableSettings.map((setting) => (
            <div
              key={setting.id}
              className='bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 cursor-pointer overflow-hidden group'
              onClick={setting.onClick}
            >
              <div className='p-6'>
                <div className='flex items-center justify-between mb-4'>
                  <div className={`${setting.color} p-3 rounded-lg`}>
                    <setting.icon className='h-6 w-6 text-white' />
                  </div>
                  <ChevronRight className='h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors' />
                </div>

                <h3 className='text-lg font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors'>
                  {setting.title}
                </h3>

                <p className='text-gray-600 text-sm leading-relaxed'>
                  {setting.description}
                </p>
              </div>

              <div className='bg-gray-50 px-6 py-3 border-t border-gray-100'>
                <span className='text-xs text-gray-500 font-medium'>
                  Klik untuk mengakses
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className='mt-8 bg-white rounded-lg shadow-md p-6'>
          <h2 className='text-xl font-semibold text-gray-900 mb-4'>
            Aksi Cepat
          </h2>

          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
            <button
              onClick={navigateToUsers}
              className='flex items-center justify-center px-4 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-200'
            >
              <Users className='h-5 w-5 mr-2' />
              Kelola Users
            </button>

            <button
              onClick={() => router.push('/dashboard/reports')}
              className='flex items-center justify-center px-4 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors duration-200'
            >
              <Database className='h-5 w-5 mr-2' />
              Lihat Laporan
            </button>

            <button
              onClick={() => router.push('/dashboard/chat')}
              className='flex items-center justify-center px-4 py-3 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors duration-200'
            >
              <Bell className='h-5 w-5 mr-2' />
              Pusat Notifikasi
            </button>

            <button
              onClick={() => router.push('/dashboard')}
              className='flex items-center justify-center px-4 py-3 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors duration-200'
            >
              <Settings className='h-5 w-5 mr-2' />
              Dashboard Utama
            </button>
          </div>
        </div>

        {/* System Information */}
        <div className='mt-8 bg-white rounded-lg shadow-md p-6'>
          <h2 className='text-xl font-semibold text-gray-900 mb-4'>
            Informasi Sistem
          </h2>

          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
            <div className='border-l-4 border-blue-500 pl-4'>
              <dt className='text-sm font-medium text-gray-500'>
                Versi Sistem
              </dt>
              <dd className='text-lg font-semibold text-gray-900'>v1.0.0</dd>
            </div>

            <div className='border-l-4 border-green-500 pl-4'>
              <dt className='text-sm font-medium text-gray-500'>Status</dt>
              <dd className='text-lg font-semibold text-green-600'>Online</dd>
            </div>

            <div className='border-l-4 border-purple-500 pl-4'>
              <dt className='text-sm font-medium text-gray-500'>
                Logged in sebagai
              </dt>
              <dd className='text-lg font-semibold text-gray-900'>
                {user?.name}
              </dd>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
