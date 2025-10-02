'use client';

import { useState, useEffect } from 'react';
import { ChatSidebar } from './ChatSidebar';
import { ChatArea } from './ChatArea';

interface ChatWindowProps {
  currentUserRole: 'ADMIN' | 'MASTER' | 'STAFF';
  initialSelectedRoom?: string | null;
}

export function ChatWindow({
  currentUserRole,
  initialSelectedRoom,
}: ChatWindowProps) {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(
    initialSelectedRoom || null
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Handle initial room selection from props
  useEffect(() => {
    if (initialSelectedRoom) {
      setSelectedUserId(initialSelectedRoom);
    }
  }, [initialSelectedRoom]);

  return (
    <div className='flex h-[calc(100vh-8rem)] bg-white rounded-xl lg:rounded-2xl shadow-lg overflow-hidden'>
      {/* Mobile sidebar overlay */}
      {isSidebarOpen && (
        <div
          className='fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden'
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`${
          isSidebarOpen ? 'fixed inset-y-0 left-0 z-50 w-80' : 'hidden'
        } lg:relative lg:flex lg:w-80`}
      >
        <ChatSidebar
          selectedUserId={selectedUserId}
          onSelectUser={(userId) => {
            setSelectedUserId(userId);
            setIsSidebarOpen(false); // Close sidebar on mobile after selection
          }}
          currentUserRole={currentUserRole}
        />
      </div>

      {/* Chat area */}
      <div className='flex-1 flex flex-col'>
        <ChatArea
          selectedUserId={selectedUserId}
          currentUserRole={currentUserRole}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        />
      </div>
    </div>
  );
}
