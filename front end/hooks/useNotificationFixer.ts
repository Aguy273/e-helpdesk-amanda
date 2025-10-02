'use client';

import { useUserStore } from '@/store/userStore';

export function useNotificationFixer() {
  const { notifications, fixBrokenNotificationUrls } = useUserStore();

  const getBrokenNotifications = () => {
    return notifications.filter((n) => n.actionUrl === '/undefined/chat');
  };

  const hasBrokenNotifications = () => {
    return getBrokenNotifications().length > 0;
  };

  const fixAllBrokenNotifications = () => {
    const brokenCount = getBrokenNotifications().length;
    if (brokenCount > 0) {
      fixBrokenNotificationUrls();
      console.log(`Fixed ${brokenCount} broken notification URLs`);
      return brokenCount;
    }
    return 0;
  };

  return {
    getBrokenNotifications,
    hasBrokenNotifications,
    fixAllBrokenNotifications,
    brokenCount: getBrokenNotifications().length,
  };
}
