// 'use client';

// import type React from 'react';
// import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
// import {
//   Send,
//   Phone,
//   Video,
//   Info,
//   Smile,
//   Paperclip,
//   FileText,
// } from 'lucide-react';
// import { useUserStore } from '@/store/userStore';
// import { getAllUsers } from '@/services/users';
// import { getUserConversation, sendResponse } from '@/services/chats';
// import { User } from '@/types';
// import type { ChatMessage } from '@/services/chats';

// interface ChatAreaProps {
//   selectedUserId: string | null;
//   currentUserRole: 'ADMIN' | 'MASTER' | 'STAFF';
//   onToggleSidebar?: () => void;
// }

// export function ChatArea({
//   selectedUserId,
//   currentUserRole,
//   onToggleSidebar,
// }: ChatAreaProps) {
//   console.log('selectedUserId:', selectedUserId);

//   const { user, addChatMessage, getChatMessages, getStaffOwnConversations } =
//     useUserStore();
//   const markMessagesAsRead = useUserStore((state) => state.markMessagesAsRead);

//   const [message, setMessage] = useState('');
//   const [isTyping, setIsTyping] = useState(false);
//   const [showEmojiPicker, setShowEmojiPicker] = useState(false);
//   const [allUsers, setAllUsers] = useState<User[]>([]);
//   const [isLoadingUsers, setIsLoadingUsers] = useState(false);
//   const [usersError, setUsersError] = useState<string | null>(null);
//   const [backendMessages, setBackendMessages] = useState<ChatMessage[]>([]);
//   const [isLoadingConversation, setIsLoadingConversation] = useState(false);
//   const [useBackendConversation, setUseBackendConversation] = useState(true);
//   const chatContainerRef = useRef<HTMLDivElement>(null);
//   const fileInputRef = useRef<HTMLInputElement>(null);

//   // Fetch users from backend
//   const fetchUsers = useCallback(async () => {
//     setIsLoadingUsers(true);
//     setUsersError(null);
//     try {
//       const response = await getAllUsers();
//       if (response.success) {
//         setAllUsers(response.data || []);
//         console.log('Users loaded in ChatArea:', response.data?.length || 0);
//       } else {
//         setUsersError('Failed to load users');
//         console.error('Failed to load users:', response.message);
//       }
//     } catch (error) {
//       setUsersError('Error fetching users');
//       console.error('Error fetching users:', error);
//     } finally {
//       setIsLoadingUsers(false);
//     }
//   }, []);

//   // Load specific staff conversation dari backend
//   const loadStaffConversation = useCallback(
//     async (staffUserId: string) => {
//       if (
//         !user ||
//         (currentUserRole !== 'ADMIN' && currentUserRole !== 'MASTER')
//       )
//         return;

//       setIsLoadingConversation(true);
//       try {
//         const response = await getUserConversation(staffUserId);
//         if (response.success && response.data) {
//           setBackendMessages(response.data.messages);
//           console.log(
//             'Loaded staff conversation:',
//             response.data.messages.length,
//             'messages'
//           );
//           setUseBackendConversation(true);
//         } else {
//           console.warn('Backend conversation failed:', response.message);
//           setUseBackendConversation(false);
//         }
//       } catch (error) {
//         console.error('Error loading staff conversation:', error);
//         setUseBackendConversation(false);
//       } finally {
//         setIsLoadingConversation(false);
//       }
//     },
//     [user, currentUserRole]
//   );

//   useEffect(() => {
//     fetchUsers();
//   }, []); // Only fetch once when component mounts

//   // Load conversation saat selectedUserId berubah
//   useEffect(() => {
//     if (selectedUserId?.startsWith('staff-')) {
//       const staffUserId = selectedUserId.replace('staff-', '');
//       loadStaffConversation(staffUserId);
//     }
//   }, [selectedUserId, loadStaffConversation]);

//   const allMessages = getChatMessages();

//   const isStaffConversation = selectedUserId?.startsWith('staff-');
//   const actualStaffUserId = isStaffConversation
//     ? selectedUserId?.replace('staff-', '')
//     : null;
//   const selectedUser = allUsers.find(
//     (u: User) => u.id === (actualStaffUserId || selectedUserId)
//   );

//   // Common emojis for quick access
//   const commonEmojis = [
//     '😀',
//     '😂',
//     '😊',
//     '😍',
//     '🤔',
//     '👍',
//     '👎',
//     '❤️',
//     '🎉',
//     '🔥',
//     '💯',
//     '😎',
//   ];

//   const getConversationMessages = useCallback(() => {
//     if (selectedUserId === 'all') {
//       return allMessages;
//     }
//     if (!selectedUserId || !user) return [];

//     if (isStaffConversation && actualStaffUserId) {
//       // Gunakan backend messages untuk staff conversation jika tersedia
//       if (useBackendConversation && backendMessages.length > 0) {
//         return backendMessages.map((msg) => ({
//           id: msg.id,
//           senderId: msg.isFromUser ? actualStaffUserId : user.id,
//           senderName: msg.isFromUser
//             ? selectedUser?.name || 'Staff'
//             : user.name,
//           recipientId: msg.isFromUser ? user.id : actualStaffUserId,
//           message: msg.message,
//           chatChannel: `staff-${actualStaffUserId}-${user.id}`,
//           timestamp: msg.createdAt,
//           read: false,
//           type: 'text' as const,
//         }));
//       } else {
//         // Fallback ke local store
//         const chatChannel = `staff-${actualStaffUserId}-${user.id}`;
//         return allMessages.filter((msg) => msg.chatChannel === chatChannel);
//       }
//     }

//     // Regular admin/master conversation
//     return allMessages.filter(
//       (msg) =>
//         (msg.senderId === user.id && msg.recipientId === selectedUserId) ||
//         (msg.senderId === selectedUserId && msg.recipientId === user.id)
//     );
//   }, [
//     selectedUserId,
//     user,
//     allMessages,
//     isStaffConversation,
//     actualStaffUserId,
//     useBackendConversation,
//     backendMessages,
//     selectedUser?.name,
//   ]);

//   const conversationMessages = getConversationMessages();

//   useEffect(() => {
//     if (chatContainerRef.current) {
//       chatContainerRef.current.scrollTop =
//         chatContainerRef.current.scrollHeight;
//     }
//   }, [conversationMessages]); // Use entire array instead of length

//   useEffect(() => {
//     if (isStaffConversation && actualStaffUserId && user) {
//       const chatChannel = `staff-${actualStaffUserId}-${user.id}`;
//       markMessagesAsRead(chatChannel, user.id);
//     }
//   }, [
//     selectedUserId,
//     user,
//     isStaffConversation,
//     actualStaffUserId,
//     markMessagesAsRead,
//   ]);

//   const handleSendMessage = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!message.trim() || !user || !selectedUserId || selectedUserId === 'all')
//       return;

//     const messageText = message.trim();
//     setMessage(''); // Clear immediately for better UX
//     setShowEmojiPicker(false);

//     try {
//       if (isStaffConversation && actualStaffUserId && useBackendConversation) {
//         // Send response to staff via backend API
//         // Note: We need to find the chat ID - for now we'll use a placeholder
//         // In real implementation, we should get the chat ID from the conversation
//         const response = await sendResponse('placeholder-chat-id', messageText);

//         if (response.success && response.data) {
//           // Add message to backend messages
//           setBackendMessages((prev) => [...prev, response.data]);
//           console.log('Response sent to staff successfully');
//         } else {
//           throw new Error('Failed to send response via backend');
//         }
//       } else if (isStaffConversation && actualStaffUserId) {
//         // Fallback to local store
//         addChatMessage({
//           senderId: user.id,
//           senderName: user.name,
//           message: messageText,
//           recipientId: actualStaffUserId,
//           type: 'text',
//           chatChannel: `staff-${actualStaffUserId}-${user.id}`,
//         });
//       } else {
//         // Regular admin/master message
//         addChatMessage({
//           senderId: user.id,
//           senderName: user.name,
//           message: messageText,
//           recipientId: selectedUserId,
//           type: 'text',
//         });
//       }
//     } catch (error) {
//       console.error('Error sending message:', error);

//       // Fallback to local store on error
//       if (isStaffConversation && actualStaffUserId) {
//         addChatMessage({
//           senderId: user.id,
//           senderName: user.name,
//           message: messageText,
//           recipientId: actualStaffUserId,
//           type: 'text',
//           chatChannel: `staff-${actualStaffUserId}-${user.id}`,
//         });
//       } else {
//         addChatMessage({
//           senderId: user.id,
//           senderName: user.name,
//           message: messageText,
//           recipientId: selectedUserId,
//           type: 'text',
//         });
//       }
//     }
//   };

//   const handleEmojiClick = (emoji: string) => {
//     setMessage((prev) => prev + emoji);
//     setShowEmojiPicker(false);
//   };

//   const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (file && user && selectedUserId && selectedUserId !== 'all') {
//       const fileMessage = {
//         senderId: user.id,
//         senderName: user.name,
//         message: `📎 ${file.name}`,
//         recipientId:
//           isStaffConversation && actualStaffUserId
//             ? actualStaffUserId
//             : selectedUserId,
//         type: 'file' as const,
//         fileName: file.name,
//       };

//       if (isStaffConversation && actualStaffUserId) {
//         addChatMessage({
//           ...fileMessage,
//           chatChannel: `staff-${actualStaffUserId}-${user.id}`,
//         });
//       } else {
//         addChatMessage(fileMessage);
//       }
//     }
//   };

//   // Memoized user lookup functions untuk performance
//   const userLookupMap = useMemo(() => {
//     const map = new Map<string, User>();
//     allUsers.forEach((user) => map.set(user.id, user));
//     return map;
//   }, [allUsers]);

//   const getUserAvatar = useCallback(
//     (senderId: string) => {
//       const sender = userLookupMap.get(senderId);
//       return sender?.avatar || '/placeholder.svg';
//     },
//     [userLookupMap]
//   );

//   const getUserName = useCallback(
//     (senderId: string) => {
//       const sender = userLookupMap.get(senderId);
//       return sender?.name || 'Unknown User';
//     },
//     [userLookupMap]
//   );

//   const getSenderRole = useCallback(
//     (senderId: string) => {
//       const sender = userLookupMap.get(senderId);
//       return sender?.role?.name || 'unknown';
//     },
//     [userLookupMap]
//   );

//   // Simulate typing indicator
//   useEffect(() => {
//     if (selectedUser) {
//       const interval = setInterval(() => {
//         setIsTyping(Math.random() > 0.8);
//       }, 3000);
//       return () => clearInterval(interval);
//     }
//   }, [selectedUser]); // Use entire selectedUser object instead of id

//   // Show loading state while users are being fetched
//   if (isLoadingUsers) {
//     return (
//       <div className='flex-1 flex items-center justify-center bg-gray-50'>
//         <div className='text-center'>
//           <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4'></div>
//           <p className='text-gray-500'>Loading users...</p>
//         </div>
//       </div>
//     );
//   }

//   // Show error state if users failed to load
//   if (usersError) {
//     return (
//       <div className='flex-1 flex items-center justify-center bg-gray-50'>
//         <div className='text-center'>
//           <div className='w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4'>
//             <Info className='w-8 h-8 text-red-600' />
//           </div>
//           <h3 className='text-lg font-medium text-gray-900 mb-2'>
//             Failed to load users
//           </h3>
//           <p className='text-gray-500 mb-4'>{usersError}</p>
//           <button
//             onClick={fetchUsers}
//             className='px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors'
//           >
//             Retry
//           </button>
//         </div>
//       </div>
//     );
//   }

//   if (!selectedUserId) {
//     return (
//       <div className='flex-1 flex items-center justify-center bg-gray-50'>
//         <div className='text-center'>
//           <div className='w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4'>
//             <Send className='w-8 h-8 text-blue-600' />
//           </div>
//           <h3 className='text-lg font-medium text-gray-900 mb-2'>
//             Select a conversation
//           </h3>
//           <p className='text-gray-500'>
//             Choose a user from the sidebar to start chatting
//           </p>
//         </div>
//       </div>
//     );
//   }

//   if (selectedUserId === 'all') {
//     return (
//       <div className='flex-1 flex flex-col bg-white'>
//         <div className='flex items-center justify-between p-4 border-b border-gray-200 bg-white'>
//           <div className='flex items-center'>
//             <div className='w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center mr-3'>
//               <span className='text-gray-600 font-semibold text-sm'>ALL</span>
//             </div>
//             <div>
//               <h3 className='text-lg font-semibold text-gray-900'>
//                 All Conversations
//               </h3>
//               <p className='text-sm text-gray-500'>
//                 Monitoring all chat activity
//               </p>
//             </div>
//           </div>
//         </div>

//         <div
//           ref={chatContainerRef}
//           className='flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50'
//         >
//           {conversationMessages.length === 0 ? (
//             <div className='text-center text-gray-500 py-10'>
//               No messages to monitor
//             </div>
//           ) : (
//             conversationMessages.map((msg) => (
//               <div key={msg.id} className='bg-white rounded-lg p-4 shadow-sm'>
//                 <div className='flex items-start space-x-3'>
//                   <img
//                     src={getUserAvatar(msg.senderId) || '/placeholder.svg'}
//                     alt={msg.senderName}
//                     className='w-8 h-8 rounded-full object-cover mr-3'
//                   />
//                   <div className='flex-1'>
//                     <div className='flex items-center space-x-2 mb-1'>
//                       <span className='font-semibold text-sm text-gray-900'>
//                         {msg.senderName}
//                       </span>
//                       <span className='text-xs text-gray-500 uppercase bg-gray-100 px-2 py-1 rounded'>
//                         {getSenderRole(msg.senderId)}
//                       </span>
//                       <span className='text-xs text-gray-500'>
//                         {new Date(msg.timestamp).toLocaleTimeString('id-ID', {
//                           hour: '2-digit',
//                           minute: '2-digit',
//                         })}
//                       </span>
//                     </div>
//                     <p className='text-sm text-gray-700'>{msg.message}</p>
//                   </div>
//                 </div>
//               </div>
//             ))
//           )}
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className='flex-1 flex flex-col bg-white'>
//       {/* Chat Header */}
//       <div className='flex items-center justify-between p-4 border-b border-gray-200 bg-white'>
//         <div className='flex items-center'>
//           {/* Mobile menu button */}
//           {onToggleSidebar && (
//             <button
//               onClick={onToggleSidebar}
//               className='lg:hidden p-2 hover:bg-gray-100 rounded-md mr-2'
//             >
//               <svg
//                 className='w-5 h-5'
//                 fill='none'
//                 stroke='currentColor'
//                 viewBox='0 0 24 24'
//               >
//                 <path
//                   strokeLinecap='round'
//                   strokeLinejoin='round'
//                   strokeWidth={2}
//                   d='M4 6h16M4 12h16M4 18h16'
//                 />
//               </svg>
//             </button>
//           )}

//           <div className='relative'>
//             <img
//               src={selectedUser?.avatar || '/placeholder.svg'}
//               alt={selectedUser?.name || 'User'}
//               className='w-10 h-10 rounded-full object-cover mr-3'
//             />
//             <div className='absolute bottom-0 right-3 w-3 h-3 bg-green-500 rounded-full border-2 border-white'></div>
//           </div>
//           <div className='min-w-0 flex-1'>
//             <h3 className='text-base lg:text-lg font-semibold text-gray-900 truncate'>
//               {selectedUser?.name ||
//                 (isLoadingUsers ? 'Loading...' : 'Unknown User')}
//               {isStaffConversation && (
//                 <span className='text-sm text-blue-600 ml-2'>(Staff)</span>
//               )}
//             </h3>
//             <p className='text-xs lg:text-sm text-green-500'>
//               {isTyping
//                 ? `${selectedUser?.name || 'User'} is typing...`
//                 : 'Online'}
//             </p>
//           </div>
//         </div>

//         <div className='flex items-center space-x-2'>
//           <button className='p-2 hover:bg-gray-100 rounded-lg transition-colors'>
//             <Phone className='w-5 h-5 text-gray-600' />
//           </button>
//           <button className='p-2 hover:bg-gray-100 rounded-lg transition-colors'>
//             <Video className='w-5 h-5 text-gray-600' />
//           </button>
//           <button className='p-2 hover:bg-gray-100 rounded-lg transition-colors'>
//             <Info className='w-5 h-5 text-gray-600' />
//           </button>
//         </div>
//       </div>

//       {/* Messages Area */}
//       <div
//         ref={chatContainerRef}
//         className='flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50'
//       >
//         <div className='flex items-center justify-center'>
//           <div className='bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full'>
//             Today,{' '}
//             {new Date().toLocaleDateString('en-US', {
//               month: 'long',
//               day: 'numeric',
//             })}
//           </div>
//         </div>

//         {conversationMessages.length === 0 ? (
//           <div className='text-center text-gray-500 py-10'>
//             {isLoadingUsers ? (
//               <>
//                 <div className='animate-spin rounded-full h-6 w-6 border-b-2 border-gray-400 mx-auto mb-2'></div>
//                 <p>Loading conversation...</p>
//               </>
//             ) : (
//               <>
//                 Start a conversation with {selectedUser?.name || 'this user'}
//                 {isStaffConversation && (
//                   <p className='text-sm mt-2'>
//                     This is a staff support conversation
//                   </p>
//                 )}
//               </>
//             )}
//           </div>
//         ) : (
//           conversationMessages.map((msg) => {
//             const isOwnMessage = msg.senderId === user?.id;
//             return (
//               <div
//                 key={msg.id}
//                 className={`flex ${
//                   isOwnMessage ? 'justify-end' : 'justify-start'
//                 }`}
//               >
//                 <div className='flex items-end space-x-2 max-w-xs lg:max-w-md'>
//                   {!isOwnMessage && (
//                     <img
//                       src={getUserAvatar(msg.senderId) || '/placeholder.svg'}
//                       alt={msg.senderName}
//                       className='w-8 h-8 rounded-full object-cover'
//                     />
//                   )}
//                   <div>
//                     {!isOwnMessage && (
//                       <div className='text-xs text-gray-500 mb-1 ml-2'>
//                         {msg.senderName}
//                       </div>
//                     )}
//                     <div
//                       className={`px-4 py-2 rounded-2xl ${
//                         isOwnMessage
//                           ? 'bg-blue-500 text-white rounded-br-md'
//                           : 'bg-white text-gray-800 rounded-bl-md shadow-sm'
//                       }`}
//                     >
//                       {msg.type === 'file' ? (
//                         <div className='flex items-center space-x-2'>
//                           <FileText className='w-4 h-4' />
//                           <span className='text-sm'>{msg.message}</span>
//                         </div>
//                       ) : (
//                         <p className='text-sm'>{msg.message}</p>
//                       )}
//                     </div>
//                     <div
//                       className={`text-xs text-gray-500 mt-1 ${
//                         isOwnMessage ? 'text-right' : 'text-left'
//                       }`}
//                     >
//                       {new Date(msg.timestamp).toLocaleTimeString('id-ID', {
//                         hour: '2-digit',
//                         minute: '2-digit',
//                       })}
//                     </div>
//                   </div>
//                   {isOwnMessage && (
//                     <img
//                       src={getUserAvatar(msg.senderId) || '/placeholder.svg'}
//                       alt={msg.senderName}
//                       className='w-8 h-8 rounded-full object-cover'
//                     />
//                   )}
//                 </div>
//               </div>
//             );
//           })
//         )}
//       </div>

//       {/* Message Input */}
//       {selectedUserId !== 'all' && (
//         <form
//           onSubmit={handleSendMessage}
//           className='p-3 sm:p-4 border-t border-gray-200 bg-white'
//         >
//           <div className='flex items-end space-x-2 sm:space-x-3'>
//             {/* File Upload - Hidden on very small screens */}
//             <input
//               ref={fileInputRef}
//               type='file'
//               onChange={handleFileUpload}
//               className='hidden'
//               accept='image/*,.pdf,.doc,.docx,.txt'
//             />
//             <button
//               type='button'
//               onClick={() => fileInputRef.current?.click()}
//               className='hidden sm:block p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0'
//               title='Attach file'
//             >
//               <Paperclip className='w-5 h-5 text-gray-600' />
//             </button>

//             <div className='flex-1 relative'>
//               <input
//                 type='text'
//                 placeholder={`Message ${selectedUser?.name || 'User'}...`}
//                 value={message}
//                 onChange={(e) => setMessage(e.target.value)}
//                 className='w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-100 rounded-2xl border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10 sm:pr-12 text-sm sm:text-base'
//                 disabled={!user || isLoadingUsers}
//               />

//               {/* Emoji Picker */}
//               <div className='absolute right-2 sm:right-3 top-1/2 -translate-y-1/2'>
//                 <button
//                   type='button'
//                   onClick={() => setShowEmojiPicker(!showEmojiPicker)}
//                   className='p-1 hover:bg-gray-200 rounded-lg transition-colors'
//                   title='Add emoji'
//                 >
//                   <Smile className='w-4 h-4 sm:w-5 sm:h-5 text-gray-600' />
//                 </button>

//                 {showEmojiPicker && (
//                   <div className='absolute bottom-full right-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg p-2 sm:p-3 grid grid-cols-4 sm:grid-cols-6 gap-1 sm:gap-2 z-10 max-w-[200px] sm:max-w-none'>
//                     {commonEmojis.map((emoji) => (
//                       <button
//                         key={emoji}
//                         type='button'
//                         onClick={() => handleEmojiClick(emoji)}
//                         className='text-base sm:text-lg hover:bg-gray-100 rounded p-1 transition-colors'
//                       >
//                         {emoji}
//                       </button>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             </div>

//             <button
//               type='submit'
//               className='bg-blue-500 text-white p-2 sm:p-3 rounded-xl sm:rounded-2xl hover:bg-blue-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0'
//               disabled={!user || !message.trim()}
//             >
//               <Send className='w-4 h-4 sm:w-5 sm:h-5' />
//             </button>
//           </div>
//         </form>
//       )}
//     </div>
//   );
// }

'use client';

import type React from 'react';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Send,
  Phone,
  Video,
  Info,
  Smile,
  Paperclip,
  FileText,
} from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { getAllUsers } from '@/services/users';
import { getUserConversation, sendResponse } from '@/services/chats';
import { BroadcastWindow } from './BroadcastWindow';
import type { User } from '@/types';
import type { ChatMessage } from '@/services/chats';

interface ChatAreaProps {
  selectedUserId: string | null;
  currentUserRole: 'ADMIN' | 'MASTER' | 'STAFF';
  onToggleSidebar?: () => void;
}

export function ChatArea({
  selectedUserId,
  currentUserRole,
  onToggleSidebar,
}: ChatAreaProps) {
  console.log('selectedUserId:', selectedUserId);

  // Handle broadcast room
  if (selectedUserId === 'broadcast-room') {
    return <BroadcastWindow currentUserRole={currentUserRole} />;
  }

  const { user, addChatMessage, getChatMessages, getStaffOwnConversations } =
    useUserStore();
  const markMessagesAsRead = useUserStore((state) => state.markMessagesAsRead);

  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [backendMessages, setBackendMessages] = useState<ChatMessage[]>([]);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);
  const [useBackendConversation, setUseBackendConversation] = useState(true);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch users from backend
  const fetchUsers = useCallback(async () => {
    setIsLoadingUsers(true);
    setUsersError(null);
    try {
      const response = await getAllUsers();
      if (response.success) {
        setAllUsers(response.data || []);
        console.log('Users loaded in ChatArea:', response.data?.length || 0);
      } else {
        setUsersError('Failed to load users');
        console.error('Failed to load users:', response.message);
      }
    } catch (error) {
      setUsersError('Error fetching users');
      console.error('Error fetching users:', error);
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  // Load specific staff conversation dari backend
  const loadStaffConversation = useCallback(
    async (staffUserId: string) => {
      if (
        !user ||
        (currentUserRole !== 'ADMIN' && currentUserRole !== 'MASTER')
      )
        return;

      setIsLoadingConversation(true);
      try {
        const response = await getUserConversation(staffUserId);
        if (response.success && response.data) {
          setBackendMessages(response.data.messages);
          console.log(
            'Loaded staff conversation:',
            response.data.messages.length,
            'messages'
          );
          setUseBackendConversation(true);
        } else {
          console.warn('Backend conversation failed:', response.message);
          setUseBackendConversation(false);
        }
      } catch (error) {
        console.error('Error loading staff conversation:', error);
        setUseBackendConversation(false);
      } finally {
        setIsLoadingConversation(false);
      }
    },
    [user, currentUserRole]
  );

  useEffect(() => {
    fetchUsers();
  }, []); // Only fetch once when component mounts

  // Load conversation saat selectedUserId berubah
  useEffect(() => {
    if (selectedUserId?.startsWith('staff-')) {
      const staffUserId = selectedUserId.replace('staff-', '');
      loadStaffConversation(staffUserId);
    }
  }, [selectedUserId, loadStaffConversation]);

  const allMessages = getChatMessages();

  const isStaffConversation = selectedUserId?.startsWith('staff-');
  const actualStaffUserId = isStaffConversation
    ? selectedUserId?.replace('staff-', '')
    : null;
  const selectedUser = allUsers.find(
    (u: User) => u.id === (actualStaffUserId || selectedUserId)
  );

  // Common emojis for quick access
  const commonEmojis = [
    '😀',
    '😂',
    '😊',
    '😍',
    '🤔',
    '👍',
    '👎',
    '❤️',
    '🎉',
    '🔥',
    '💯',
    '😎',
  ];

  const getConversationMessages = useCallback(() => {
    if (selectedUserId === 'all') {
      return allMessages;
    }
    if (!selectedUserId || !user) return [];

    if (isStaffConversation && actualStaffUserId) {
      // Gunakan backend messages untuk staff conversation jika tersedia
      if (useBackendConversation && backendMessages.length > 0) {
        return backendMessages.map((msg) => ({
          id: msg.id,
          senderId: msg.isFromUser ? actualStaffUserId : user.id,
          senderName: msg.isFromUser
            ? selectedUser?.name || 'Staff'
            : user.name,
          recipientId: msg.isFromUser ? user.id : actualStaffUserId,
          message: msg.message,
          chatChannel: `staff-${actualStaffUserId}-${user.id}`,
          timestamp: msg.createdAt,
          read: false,
          type: 'text' as const,
        }));
      } else {
        // Fallback ke local store
        const chatChannel = `staff-${actualStaffUserId}-${user.id}`;
        return allMessages.filter((msg) => msg.chatChannel === chatChannel);
      }
    }

    // Regular admin/master conversation
    return allMessages.filter(
      (msg) =>
        (msg.senderId === user.id && msg.recipientId === selectedUserId) ||
        (msg.senderId === selectedUserId && msg.recipientId === user.id)
    );
  }, [
    selectedUserId,
    user,
    allMessages,
    isStaffConversation,
    actualStaffUserId,
    useBackendConversation,
    backendMessages,
    selectedUser?.name,
  ]);

  const conversationMessages = getConversationMessages();

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [conversationMessages]); // Use entire array instead of length

  useEffect(() => {
    if (isStaffConversation && actualStaffUserId && user) {
      const chatChannel = `staff-${actualStaffUserId}-${user.id}`;
      markMessagesAsRead(chatChannel, user.id);
    }
  }, [
    selectedUserId,
    user,
    isStaffConversation,
    actualStaffUserId,
    markMessagesAsRead,
  ]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !user || !selectedUserId || selectedUserId === 'all')
      return;

    const messageText = message.trim();
    setMessage(''); // Clear immediately for better UX
    setShowEmojiPicker(false);

    try {
      if (isStaffConversation && actualStaffUserId && useBackendConversation) {
        // Admin manapun sekarang bisa membalas chat staff dengan menggunakan chat ID yang benar
        const staffMessages = backendMessages.filter((msg) => msg.isFromUser);
        if (staffMessages.length === 0) {
          throw new Error('No staff messages found to reply to');
        }

        // Gunakan chat ID dari pesan staff terakhir
        const lastStaffMessage = staffMessages[staffMessages.length - 1];
        const chatId = lastStaffMessage.id;

        console.log('[v0] Sending response to staff chat:', {
          chatId,
          actualStaffUserId,
          messageText,
        });

        const response = await sendResponse(chatId, messageText);

        if (response.success && response.data) {
          await loadStaffConversation(actualStaffUserId);
          console.log(
            '[v0] Response sent to staff successfully, conversation reloaded'
          );
        } else {
          throw new Error('Failed to send response via backend');
        }
      } else if (isStaffConversation && actualStaffUserId) {
        // Fallback to local store
        addChatMessage({
          senderId: user.id,
          senderName: user.name,
          message: messageText,
          recipientId: actualStaffUserId,
          type: 'text',
          chatChannel: `staff-${actualStaffUserId}-${user.id}`,
        });
      } else {
        // Regular admin/master message
        addChatMessage({
          senderId: user.id,
          senderName: user.name,
          message: messageText,
          recipientId: selectedUserId,
          type: 'text',
        });
      }
    } catch (error) {
      console.error('[v0] Error sending message:', error);

      // Fallback to local store on error
      if (isStaffConversation && actualStaffUserId) {
        addChatMessage({
          senderId: user.id,
          senderName: user.name,
          message: messageText,
          recipientId: actualStaffUserId,
          type: 'text',
          chatChannel: `staff-${actualStaffUserId}-${user.id}`,
        });
      } else {
        addChatMessage({
          senderId: user.id,
          senderName: user.name,
          message: messageText,
          recipientId: selectedUserId,
          type: 'text',
        });
      }
    }
  };

  const handleEmojiClick = (emoji: string) => {
    setMessage((prev) => prev + emoji);
    setShowEmojiPicker(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && user && selectedUserId && selectedUserId !== 'all') {
      const fileMessage = {
        senderId: user.id,
        senderName: user.name,
        message: `📎 ${file.name}`,
        recipientId:
          isStaffConversation && actualStaffUserId
            ? actualStaffUserId
            : selectedUserId,
        type: 'file' as const,
        fileName: file.name,
      };

      if (isStaffConversation && actualStaffUserId) {
        addChatMessage({
          ...fileMessage,
          chatChannel: `staff-${actualStaffUserId}-${user.id}`,
        });
      } else {
        addChatMessage(fileMessage);
      }
    }
  };

  // Memoized user lookup functions untuk performance
  const userLookupMap = useMemo(() => {
    const map = new Map<string, User>();
    allUsers.forEach((user) => map.set(user.id, user));
    return map;
  }, [allUsers]);

  const getUserAvatar = useCallback(
    (senderId: string) => {
      const sender = userLookupMap.get(senderId);
      return sender?.avatar || '/placeholder.svg';
    },
    [userLookupMap]
  );

  const getUserName = useCallback(
    (senderId: string) => {
      const sender = userLookupMap.get(senderId);
      return sender?.name || 'Unknown User';
    },
    [userLookupMap]
  );

  const getSenderRole = useCallback(
    (senderId: string) => {
      const sender = userLookupMap.get(senderId);
      return sender?.role?.name || 'unknown';
    },
    [userLookupMap]
  );

  // Simulate typing indicator
  useEffect(() => {
    if (selectedUser) {
      const interval = setInterval(() => {
        setIsTyping(Math.random() > 0.8);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [selectedUser]); // Use entire selectedUser object instead of id

  // Show loading state while users are being fetched
  if (isLoadingUsers) {
    return (
      <div className='flex-1 flex items-center justify-center bg-gray-50'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4'></div>
          <p className='text-gray-500'>Loading users...</p>
        </div>
      </div>
    );
  }

  // Show error state if users failed to load
  if (usersError) {
    return (
      <div className='flex-1 flex items-center justify-center bg-gray-50'>
        <div className='text-center'>
          <div className='w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4'>
            <Info className='w-8 h-8 text-red-600' />
          </div>
          <h3 className='text-lg font-medium text-gray-900 mb-2'>
            Failed to load users
          </h3>
          <p className='text-gray-500 mb-4'>{usersError}</p>
          <button
            onClick={fetchUsers}
            className='px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors'
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!selectedUserId) {
    return (
      <div className='flex-1 flex items-center justify-center bg-gray-50'>
        <div className='text-center'>
          <div className='w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4'>
            <Send className='w-8 h-8 text-blue-600' />
          </div>
          <h3 className='text-lg font-medium text-gray-900 mb-2'>
            Select a conversation
          </h3>
          <p className='text-gray-500'>
            Choose a user from the sidebar to start chatting
          </p>
        </div>
      </div>
    );
  }

  if (selectedUserId === 'all') {
    return (
      <div className='flex-1 flex flex-col bg-white'>
        <div className='flex items-center justify-between p-4 border-b border-gray-200 bg-white'>
          <div className='flex items-center'>
            <div className='w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center mr-3'>
              <span className='text-gray-600 font-semibold text-sm'>ALL</span>
            </div>
            <div>
              <h3 className='text-lg font-semibold text-gray-900'>
                All Conversations
              </h3>
              <p className='text-sm text-gray-500'>
                Monitoring all chat activity
              </p>
            </div>
          </div>
        </div>

        <div
          ref={chatContainerRef}
          className='flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50'
        >
          {conversationMessages.length === 0 ? (
            <div className='text-center text-gray-500 py-10'>
              No messages to monitor
            </div>
          ) : (
            conversationMessages.map((msg) => (
              <div key={msg.id} className='bg-white rounded-lg p-4 shadow-sm'>
                <div className='flex items-start space-x-3'>
                  <img
                    src={getUserAvatar(msg.senderId) || '/placeholder.svg'}
                    alt={msg.senderName}
                    className='w-8 h-8 rounded-full object-cover mr-3'
                  />
                  <div className='flex-1'>
                    <div className='flex items-center space-x-2 mb-1'>
                      <span className='font-semibold text-sm text-gray-900'>
                        {msg.senderName}
                      </span>
                      <span className='text-xs text-gray-500 uppercase bg-gray-100 px-2 py-1 rounded'>
                        {getSenderRole(msg.senderId)}
                      </span>
                      <span className='text-xs text-gray-500'>
                        {new Date(msg.timestamp).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className='text-sm text-gray-700'>{msg.message}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className='flex-1 flex flex-col bg-white'>
      {/* Chat Header */}
      <div className='flex items-center justify-between p-4 border-b border-gray-200 bg-white'>
        <div className='flex items-center'>
          {/* Mobile menu button */}
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className='lg:hidden p-2 hover:bg-gray-100 rounded-md mr-2'
            >
              <svg
                className='w-5 h-5'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M4 6h16M4 12h16M4 18h16'
                />
              </svg>
            </button>
          )}

          <div className='relative'>
            <img
              src={selectedUser?.avatar || '/placeholder.svg'}
              alt={selectedUser?.name || 'User'}
              className='w-10 h-10 rounded-full object-cover mr-3'
            />
            <div className='absolute bottom-0 right-3 w-3 h-3 bg-green-500 rounded-full border-2 border-white'></div>
          </div>
          <div className='min-w-0 flex-1'>
            <h3 className='text-base lg:text-lg font-semibold text-gray-900 truncate'>
              {selectedUser?.name ||
                (isLoadingUsers ? 'Loading...' : 'Unknown User')}
              {isStaffConversation && (
                <span className='text-sm text-blue-600 ml-2'>(Staff)</span>
              )}
            </h3>
            <p className='text-xs lg:text-sm text-green-500'>
              {isTyping
                ? `${selectedUser?.name || 'User'} is typing...`
                : 'Online'}
            </p>
          </div>
        </div>

        <div className='flex items-center space-x-2'>
          <button className='p-2 hover:bg-gray-100 rounded-lg transition-colors'>
            <Phone className='w-5 h-5 text-gray-600' />
          </button>
          <button className='p-2 hover:bg-gray-100 rounded-lg transition-colors'>
            <Video className='w-5 h-5 text-gray-600' />
          </button>
          <button className='p-2 hover:bg-gray-100 rounded-lg transition-colors'>
            <Info className='w-5 h-5 text-gray-600' />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={chatContainerRef}
        className='flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50'
      >
        <div className='flex items-center justify-center'>
          <div className='bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full'>
            Today,{' '}
            {new Date().toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
            })}
          </div>
        </div>

        {conversationMessages.length === 0 ? (
          <div className='text-center text-gray-500 py-10'>
            {isLoadingUsers ? (
              <>
                <div className='animate-spin rounded-full h-6 w-6 border-b-2 border-gray-400 mx-auto mb-2'></div>
                <p>Loading conversation...</p>
              </>
            ) : (
              <>
                Start a conversation with {selectedUser?.name || 'this user'}
                {isStaffConversation && (
                  <p className='text-sm mt-2'>
                    This is a staff support conversation
                  </p>
                )}
              </>
            )}
          </div>
        ) : (
          conversationMessages.map((msg) => {
            const isOwnMessage = msg.senderId === user?.id;
            return (
              <div
                key={msg.id}
                className={`flex ${
                  isOwnMessage ? 'justify-end' : 'justify-start'
                }`}
              >
                <div className='flex items-end space-x-2 max-w-xs lg:max-w-md'>
                  {!isOwnMessage && (
                    <img
                      src={getUserAvatar(msg.senderId) || '/placeholder.svg'}
                      alt={msg.senderName}
                      className='w-8 h-8 rounded-full object-cover'
                    />
                  )}
                  <div>
                    {!isOwnMessage && (
                      <div className='text-xs text-gray-500 mb-1 ml-2'>
                        {msg.senderName}
                      </div>
                    )}
                    <div
                      className={`px-4 py-2 rounded-2xl ${
                        isOwnMessage
                          ? 'bg-blue-500 text-white rounded-br-md'
                          : 'bg-white text-gray-800 rounded-bl-md shadow-sm'
                      }`}
                    >
                      {msg.type === 'file' ? (
                        <div className='flex items-center space-x-2'>
                          <FileText className='w-4 h-4' />
                          <span className='text-sm'>{msg.message}</span>
                        </div>
                      ) : (
                        <p className='text-sm'>{msg.message}</p>
                      )}
                    </div>
                    <div
                      className={`text-xs text-gray-500 mt-1 ${
                        isOwnMessage ? 'text-right' : 'text-left'
                      }`}
                    >
                      {new Date(msg.timestamp).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                  {isOwnMessage && (
                    <img
                      src={getUserAvatar(msg.senderId) || '/placeholder.svg'}
                      alt={msg.senderName}
                      className='w-8 h-8 rounded-full object-cover'
                    />
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Message Input */}
      {selectedUserId !== 'all' && (
        <form
          onSubmit={handleSendMessage}
          className='p-3 sm:p-4 border-t border-gray-200 bg-white'
        >
          <div className='flex items-end space-x-2 sm:space-x-3'>
            {/* File Upload - Hidden on very small screens */}
            <input
              ref={fileInputRef}
              type='file'
              onChange={handleFileUpload}
              className='hidden'
              accept='image/*,.pdf,.doc,.docx,.txt'
            />
            <button
              type='button'
              onClick={() => fileInputRef.current?.click()}
              className='hidden sm:block p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0'
              title='Attach file'
            >
              <Paperclip className='w-5 h-5 text-gray-600' />
            </button>

            <div className='flex-1 relative'>
              <input
                type='text'
                placeholder={`Message ${selectedUser?.name || 'User'}...`}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className='w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-100 rounded-2xl border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10 sm:pr-12 text-sm sm:text-base'
                disabled={!user || isLoadingUsers}
              />

              {/* Emoji Picker */}
              <div className='absolute right-2 sm:right-3 top-1/2 -translate-y-1/2'>
                <button
                  type='button'
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className='p-1 hover:bg-gray-200 rounded-lg transition-colors'
                  title='Add emoji'
                >
                  <Smile className='w-4 h-4 sm:w-5 sm:h-5 text-gray-600' />
                </button>

                {showEmojiPicker && (
                  <div className='absolute bottom-full right-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg p-2 sm:p-3 grid grid-cols-4 sm:grid-cols-6 gap-1 sm:gap-2 z-10 max-w-[200px] sm:max-w-none'>
                    {commonEmojis.map((emoji) => (
                      <button
                        key={emoji}
                        type='button'
                        onClick={() => handleEmojiClick(emoji)}
                        className='text-base sm:text-lg hover:bg-gray-100 rounded p-1 transition-colors'
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type='submit'
              className='bg-blue-500 text-white p-2 sm:p-3 rounded-xl sm:rounded-2xl hover:bg-blue-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0'
              disabled={!user || !message.trim()}
            >
              <Send className='w-4 h-4 sm:w-5 sm:h-5' />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
