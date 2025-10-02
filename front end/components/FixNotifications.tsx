'use client';

import React, { useEffect, useState } from 'react';
import { useNotificationFixer } from '@/hooks/useNotificationFixer';

export function FixNotifications() {
  const { hasBrokenNotifications, fixAllBrokenNotifications, brokenCount } =
    useNotificationFixer();
  const [isFixed, setIsFixed] = useState(false);

  useEffect(() => {
    // Auto-fix broken notifications on component mount
    if (hasBrokenNotifications()) {
      console.log(`Found ${brokenCount} broken notifications, auto-fixing...`);
      const fixed = fixAllBrokenNotifications();
      if (fixed > 0) {
        setIsFixed(true);
        // Hide success message after 3 seconds
        setTimeout(() => setIsFixed(false), 3000);
      }
    }
  }, [hasBrokenNotifications, brokenCount, fixAllBrokenNotifications]);

  const handleManualFix = () => {
    const fixed = fixAllBrokenNotifications();
    if (fixed > 0) {
      setIsFixed(true);
      setTimeout(() => setIsFixed(false), 3000);
    }
  };

  // Show success message when notifications are fixed
  if (isFixed) {
    return (
      <div className='bg-green-100 border border-green-300 rounded-lg p-4 mb-4'>
        <div className='flex items-center'>
          <div className='text-green-600 mr-3'>✅</div>
          <div>
            <h4 className='text-green-800 font-medium'>
              Notifikasi Berhasil Diperbaiki
            </h4>
            <p className='text-green-700 text-sm mt-1'>
              Semua notifikasi dengan URL rusak telah diperbaiki ke
              "/dashboard/chat"
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Don't show anything if no broken notifications
  if (!hasBrokenNotifications()) {
    return null;
  }

  return (
    <div className='bg-yellow-100 border border-yellow-300 rounded-lg p-4 mb-4'>
      <div className='flex items-center justify-between'>
        <div>
          <h4 className='text-yellow-800 font-medium'>
            Perbaikan Notifikasi Diperlukan
          </h4>
          <p className='text-yellow-700 text-sm mt-1'>
            Ditemukan {brokenCount} notifikasi dengan URL yang rusak
            (/undefined/chat). Klik tombol untuk memperbaiki.
          </p>
        </div>
        <button
          onClick={handleManualFix}
          className='bg-yellow-600 text-white px-4 py-2 rounded-md hover:bg-yellow-700 transition-colors text-sm'
        >
          Perbaiki Sekarang
        </button>
      </div>
    </div>
  );
}
