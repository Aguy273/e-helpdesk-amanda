'use client';

import { getLatestBroadcasts } from '@/services/broadcasts';
import { useUserStore } from '@/store/userStore';
import type { Notification } from '@/types';
import { AlertCircle, AlertTriangle, CheckCircle, Info, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

export function NotificationToast() {
  const { user, notifications } = useUserStore();
  const [visibleNotifications, setVisibleNotifications] = useState<
    Notification[]
  >([]);

  const fetchLatestBroadcasts = useCallback(async () => {
    try {
      const latestBroadcasts = await getLatestBroadcasts();
      console.log('Latest Broadcasts:', latestBroadcasts);
    } catch (error) {
      console.error('Error fetching latest broadcasts:', error);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      fetchLatestBroadcasts();
    }
  }, [user?.id]);

  console.log('All Notifications:', notifications);

  useEffect(() => {
    if (!user) {
      console.log('No user found in NotificationToast');
      return;
    }

    console.log('NotificationToast - Current user:', user.id, user.name);
    console.log('NotificationToast - All notifications:', notifications);

    const recentNotifications = notifications.filter(
      (n: {
        userId: any;
        createdAt: string | number | Date;
        read: any;
        title: string;
        message: string;
      }) => {
        // Sederhana: userId sudah menentukan apakah user ini harus menerima notifikasi
        const isForUser = n.userId === user.id;

        console.log(
          'Notification check - userId:',
          n.userId,
          'currentUserId:',
          user.id,
          'isForUser:',
          isForUser
        );

        const isRecent =
          new Date().getTime() - new Date(n.createdAt).getTime() < 10000; // 10 seconds

        // Untuk broadcast notification, berikan waktu lebih lama (60 detik)
        const isBroadcast =
          n.title.includes('📢 Broadcast Baru') ||
          n.title.includes('📢 Broadcast Terbaru');
        const isBroadcastRecent =
          new Date().getTime() - new Date(n.createdAt).getTime() < 60000; // 60 seconds

        const shouldShow =
          isForUser &&
          !n.read &&
          (isRecent || (isBroadcast && isBroadcastRecent));

        console.log('Notification details:', {
          title: n.title,
          isForUser,
          read: n.read,
          isRecent,
          isBroadcast,
          isBroadcastRecent,
          shouldShow,
        });

        return shouldShow;
      }
    );

    console.log('recentNotifications:', recentNotifications);

    if (recentNotifications.length > 0) {
      setVisibleNotifications((prev) => {
        const newNotificationIds = recentNotifications
          .map((n: { id: any }) => n.id)
          .sort();
        const currentNotificationIds = prev.map((n) => n.id).sort();

        if (
          JSON.stringify(newNotificationIds) !==
          JSON.stringify(currentNotificationIds)
        ) {
          // Prioritaskan broadcast notification di urutan teratas
          const sortedNotifications = recentNotifications.sort(
            (a: { title: string }, b: { title: string }) => {
              const aBroadcast =
                a.title.includes('📢 Broadcast Baru') ||
                a.title.includes('📢 Broadcast Terbaru');
              const bBroadcast =
                b.title.includes('📢 Broadcast Baru') ||
                b.title.includes('📢 Broadcast Terbaru');

              if (aBroadcast && !bBroadcast) return -1;
              if (!aBroadcast && bBroadcast) return 1;
              return 0;
            }
          );

          return sortedNotifications.slice(0, 3); // Show max 3 toasts
        }
        return prev;
      });

      // Broadcast notifications ditampilkan lebih lama
      const hasBroadcast = recentNotifications.some(
        (n: { title: string }) =>
          n.title.includes('📢 Broadcast Baru') ||
          n.title.includes('📢 Broadcast Terbaru')
      );
      const displayDuration = hasBroadcast ? 15000 : 8000; // 15 detik untuk broadcast, 8 detik untuk biasa

      const timer = setTimeout(() => {
        setVisibleNotifications([]);
      }, displayDuration);

      return () => clearTimeout(timer);
    } else {
      setVisibleNotifications([]);
    }
  }, [notifications, user]); // Updated dependency array

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return <CheckCircle className='w-5 h-5 text-green-500' />;
      case 'error':
        return <AlertCircle className='w-5 h-5 text-red-500' />;
      case 'warning':
        return <AlertTriangle className='w-5 h-5 text-yellow-500' />;
      default:
        return <Info className='w-5 h-5 text-blue-500' />;
    }
  };

  const getBorderColor = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return 'border-l-green-500';
      case 'error':
        return 'border-l-red-500';
      case 'warning':
        return 'border-l-yellow-500';
      default:
        return 'border-l-blue-500';
    }
  };

  const getBackgroundColor = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return 'bg-green-50';
      case 'error':
        return 'bg-red-50';
      case 'warning':
        return 'bg-yellow-50';
      default:
        return 'bg-blue-50';
    }
  };

  const removeNotification = (id: string) => {
    setVisibleNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  if (visibleNotifications.length === 0) return null;

  return (
    <div className='fixed top-20 right-4 z-50 space-y-2'>
      {visibleNotifications.map((notification, index) => {
        const isBroadcast =
          notification.title.includes('📢 Broadcast Baru') ||
          notification.title.includes('📢 Broadcast Terbaru');

        return (
          <div
            key={`${notification.id}-${notification.userId}-${index}`}
            className={`${
              isBroadcast
                ? 'bg-gradient-to-r from-orange-50 to-yellow-50 border-l-orange-500'
                : `${getBackgroundColor(notification.type)} ${getBorderColor(
                    notification.type
                  )}`
            } rounded-lg shadow-lg border-l-4 p-4 max-w-sm animate-fade-in-up ${
              isBroadcast ? 'ring-2 ring-orange-200' : ''
            }`}
          >
            <div className='flex items-start space-x-3'>
              {isBroadcast ? (
                <div className='text-orange-500 animate-pulse'>📢</div>
              ) : (
                getNotificationIcon(notification.type)
              )}
              <div className='flex-1 min-w-0'>
                <p
                  className={`text-sm font-medium ${
                    isBroadcast ? 'text-orange-900' : 'text-gray-900'
                  }`}
                >
                  {notification.title}
                </p>
                <p
                  className={`text-sm mt-1 ${
                    isBroadcast ? 'text-orange-800' : 'text-gray-700'
                  }`}
                >
                  {notification.message}
                </p>
                <p className='text-xs text-gray-500 mt-1'>Baru saja</p>
              </div>
              <button
                onClick={() => removeNotification(notification.id)}
                className='text-gray-400 hover:text-gray-600 transition-colors'
              >
                <X className='w-4 h-4' />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
