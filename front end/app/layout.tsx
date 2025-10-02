import { NotificationToast } from '@/components/NotificationToast';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
// import type React from 'react';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Amanda E-Helpdesk',
  description: 'Sistem helpdesk untuk mengelola laporan dan komunikasi',
  generator: 'Yuga Dev',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='id'>
      <body className={inter.className}>
        {children}
        <NotificationToast />
      </body>
    </html>
  );
}
