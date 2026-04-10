import { 
  Search, 
  MoreVertical, 
  Send, 
  Image as ImageIcon, 
  Smile, 
  Paperclip,
  ChevronLeft,
  User,
  Check,
  CheckCheck,
  Download,
  Trash2,
  Edit2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  orderBy, 
  doc, 
  updateDoc,
  limit,
  deleteDoc,
  getDoc
} from 'firebase/firestore';
import { useUser } from '../App';
import { useSettings } from '../contexts/SettingsContext';
import Sidebar from './Sidebar';

interface MessagesProps {
  onNavigate: (view: any) => void;
}

export default function Messages({ onNavigate }: MessagesProps) {
  const { user } = useUser();
  const { t } = useSettings();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [editingMessage, setEditingMessage] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const convs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setConversations(convs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!activeConversation) return;

    const q = query(
      collection(db, 'conversations', activeConversation.id, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(msgs);
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });

    return () => unsubscribe();
  }, [activeConversation]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation || !user) return;

    const messageText = newMessage;
    setNewMessage('');

    try {
      if (editingMessage) {
        await updateDoc(doc(db, 'conversations', activeConversation.id, 'messages', editingMessage.id), {
          text: messageText,
          edited: true,
          updatedAt: serverTimestamp()
        });
        setEditingMessage(null);
      } else {
        await addDoc(collection(db, 'conversations', activeConversation.id, 'messages'), {
          text: messageText,
          senderId: user.uid,
          senderName: user.displayName,
          createdAt: serverTimestamp()
        });

        await updateDoc(doc(db, 'conversations', activeConversation.id), {
          lastMessage: messageText,
          updatedAt: serverTimestamp()
        });

        // Create notification for recipient
        const other = getOtherParticipant(activeConversation);
        if (other.uid) {
          await addDoc(collection(db, 'notifications'), {
            userId: other.uid,
            title: t('marketplace.new_message').replace('{name}', user.displayName || 'Seseorang'),
            message: messageText.length > 50 ? messageText.substring(0, 50) + '...' : messageText,
            type: 'message',
            read: false,
            createdAt: serverTimestamp()
          });
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeConversation || !user) return;

    setIsUploading(true);
    try {
      // Mock upload
      const imageUrl = URL.createObjectURL(file);
      
      await addDoc(collection(db, 'conversations', activeConversation.id, 'messages'), {
        image: imageUrl,
        senderId: user.uid,
        senderName: user.displayName,
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'conversations', activeConversation.id), {
        lastMessage: '📷 Foto',
        updatedAt: serverTimestamp()
      });

      // Notify recipient
      const other = getOtherParticipant(activeConversation);
      if (other.uid) {
        await addDoc(collection(db, 'notifications'), {
          userId: other.uid,
          title: t('marketplace.new_message').replace('{name}', user.displayName || 'Seseorang'),
          message: '📷 Mengirim foto',
          type: 'message',
          read: false,
          createdAt: serverTimestamp()
        });
      }
    } catch (error) {
      console.error('Error uploading image:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!activeConversation) return;
    try {
      await deleteDoc(doc(db, 'conversations', activeConversation.id, 'messages', messageId));
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };

  const handleEditMessage = (msg: any) => {
    setEditingMessage(msg);
    setNewMessage(msg.text);
  };

  const getOtherParticipant = (conv: any) => {
    if (!user) return {};
    return conv.participantDetails?.find((p: any) => p.uid !== user.uid) || {};
  };

  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      <Sidebar activeTab="messages" onNavigate={onNavigate} />
      
      <main className="flex-1 lg:ml-72 flex flex-col h-full relative pb-[72px] lg:pb-0">
        <div className="flex h-full w-full relative">
          {/* Conversations Sidebar */}
          <div className={`absolute inset-0 z-20 lg:relative lg:z-0 w-full lg:w-96 border-r border-black/5 dark:border-white/5 flex flex-col bg-surface-container-lowest transition-transform duration-300 ${showMobileChat ? '-translate-x-full lg:translate-x-0' : 'translate-x-0'}`}>
            <div className="p-6 border-b border-black/5 dark:border-white/5">
              <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-extrabold text-primary">{t('nav.messages')}</h1>
                <button className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-all">
                  <MoreVertical size={20} className="text-outline" />
                </button>
              </div>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-outline" size={18} />
                <input 
                  type="text"
                  placeholder={t('messages.search_chats_placeholder')}
                  className="w-full bg-surface-container-high border-none rounded-2xl py-3 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/20 font-medium text-on-surface"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex justify-center py-10">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : conversations.length === 0 ? (
                <div className="text-center py-10 px-6">
                  <div className="w-16 h-16 bg-primary/5 rounded-full flex items-center justify-center mx-auto mb-4">
                    <User size={32} className="text-primary/30" />
                  </div>
                  <p className="text-outline font-medium">{t('messages.no_conversations')}</p>
                  <p className="text-xs text-outline/60 mt-2">{t('messages.no_conversations_desc')}</p>
                </div>
              ) : (
                conversations.map((conv) => {
                  const other = getOtherParticipant(conv);
                  const isActive = activeConversation?.id === conv.id;
                  return (
                    <button
                      key={conv.id}
                      onClick={() => {
                        setActiveConversation(conv);
                        setShowMobileChat(true);
                      }}
                      className={`w-full p-4 flex items-center gap-4 transition-all border-l-4 ${
                        isActive ? 'bg-primary/5 border-primary' : 'hover:bg-slate-50 dark:hover:bg-white/5 border-transparent'
                      }`}
                    >
                      <div className="relative flex-shrink-0">
                        <img 
                          src={other.photoURL || `https://i.pravatar.cc/150?u=${other.uid}`} 
                          className="w-12 h-12 rounded-full object-cover shadow-sm bg-white"
                          alt={other.displayName}
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                      </div>
                      <div className="flex-1 text-left min-w-0">
                        <div className="flex justify-between items-center mb-1">
                          <h4 className="font-bold text-on-surface truncate">{other.displayName}</h4>
                          <span className="text-[10px] text-outline/60 font-bold">{t('common.just_now')}</span>
                        </div>
                        <p className="text-xs text-outline truncate font-medium">
                          {conv.lastMessage || t('messages.no_messages')}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Chat Area */}
          <div className={`absolute inset-0 z-30 lg:relative lg:z-0 flex-1 flex flex-col bg-surface-container-lowest transition-transform duration-300 ${showMobileChat ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}`}>
            {activeConversation ? (
              <>
                {/* Chat Header */}
                <div className="p-4 md:p-6 border-b border-black/5 dark:border-white/5 bg-surface-container-lowest flex items-center justify-between flex-shrink-0">
                  <div className="flex items-center gap-2 md:gap-4 overflow-hidden">
                    <button 
                      onClick={() => setShowMobileChat(false)}
                      className="lg:hidden p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-all flex-shrink-0"
                    >
                      <ChevronLeft size={24} className="text-outline" />
                    </button>
                    <div className="flex items-center gap-3 overflow-hidden">
                      <img 
                        src={getOtherParticipant(activeConversation).photoURL || `https://i.pravatar.cc/150?u=${getOtherParticipant(activeConversation).uid}`} 
                        className="w-10 h-10 rounded-full object-cover shadow-sm flex-shrink-0 bg-white"
                        alt="User"
                        referrerPolicy="no-referrer"
                      />
                      <div className="truncate">
                        <h3 className="font-bold text-on-surface leading-tight truncate">
                          {getOtherParticipant(activeConversation).displayName}
                        </h3>
                        <p className="text-[10px] text-green-500 font-bold uppercase tracking-widest">{t('common.online')}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 md:gap-2 flex-shrink-0">
                    <button className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-all text-outline hidden sm:block">
                      <Paperclip size={20} />
                    </button>
                    <button className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-all text-outline">
                      <MoreVertical size={20} />
                    </button>
                  </div>
                </div>

                {/* Messages List */}
                <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-surface-container-low transition-colors duration-300">
                  {messages.map((msg, idx) => {
                    const isMe = msg.senderId === user?.uid;
                    return (
                      <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} group`}>
                        <div className={`max-w-[85%] md:max-w-[70%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                          <div className={`relative p-3 md:p-4 rounded-2xl text-sm font-medium shadow-sm ${
                            isMe ? 'bg-primary text-white rounded-tr-none' : 'bg-surface-container-lowest text-on-surface rounded-tl-none'
                          }`}>
                            {msg.image ? (
                              <div className="space-y-2">
                                <img src={msg.image} alt="Sent" className="max-w-full rounded-lg" referrerPolicy="no-referrer" />
                                <a 
                                  href={msg.image} 
                                  download 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className={`flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest ${isMe ? 'text-white/80' : 'text-primary'}`}
                                >
                                  <Download size={12} />
                                  Download
                                </a>
                              </div>
                            ) : (
                              <>
                                {msg.text}
                                {msg.edited && <span className="text-[10px] opacity-50 ml-2">(edited)</span>}
                              </>
                            )}
                            <div className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${isMe ? 'text-white/60' : 'text-outline/60'}`}>
                              <span>{t('common.just_now')}</span>
                              {isMe && <CheckCheck size={12} />}
                            </div>

                            {/* Message Actions */}
                            {isMe && (
                              <div className="absolute top-0 right-full mr-2 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1">
                                <button 
                                  onClick={() => handleEditMessage(msg)}
                                  className="p-2 bg-surface-container-lowest text-outline hover:text-primary rounded-lg shadow-sm"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button 
                                  onClick={() => handleDeleteMessage(msg.id)}
                                  className="p-2 bg-surface-container-lowest text-outline hover:text-red-500 rounded-lg shadow-sm"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={scrollRef} />
                </div>

                {/* Chat Input */}
                <div className="p-4 md:p-6 bg-surface-container-lowest border-t border-black/5 dark:border-white/5 flex-shrink-0 transition-colors duration-300">
                  {editingMessage && (
                    <div className="mb-4 p-3 bg-primary/5 rounded-xl flex justify-between items-center">
                      <div className="flex items-center gap-2 text-primary">
                        <Edit2 size={16} />
                        <span className="text-xs font-bold uppercase tracking-widest">Editing Message</span>
                      </div>
                      <button onClick={() => { setEditingMessage(null); setNewMessage(''); }} className="text-outline hover:text-red-500">
                        <X size={16} />
                      </button>
                    </div>
                  )}
                  <form onSubmit={handleSendMessage} className="flex items-center gap-2 md:gap-4">
                    <div className="flex items-center gap-1 md:gap-2">
                      <button type="button" className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-all text-outline hidden sm:block">
                        <Smile size={24} />
                      </button>
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleImageUpload} 
                      />
                      <button 
                        type="button" 
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-all text-outline hidden sm:block"
                      >
                        <ImageIcon size={24} />
                      </button>
                    </div>
                    <div className="flex-1 relative">
                      <input 
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder={t('messages.type_message_placeholder')}
                        className="w-full bg-surface-container-high border-none rounded-2xl py-3 md:py-4 px-4 md:px-6 text-sm focus:ring-2 focus:ring-primary/20 font-medium text-on-surface"
                      />
                    </div>
                    <button 
                      type="submit"
                      disabled={!newMessage.trim() || isUploading}
                      className="p-3 md:p-4 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50 flex-shrink-0"
                    >
                      {isUploading ? (
                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <Send size={20} className="md:w-6 md:h-6" />
                      )}
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-surface-container-lowest transition-colors duration-300">
                <div className="w-24 h-24 bg-primary/5 rounded-full flex items-center justify-center mb-6">
                  <MessageSquareText size={48} className="text-primary/20" />
                </div>
                <h2 className="text-2xl font-extrabold text-on-surface mb-2">{t('nav.select_conversation')}</h2>
                <p className="text-outline max-w-xs mx-auto">{t('messages.choose_chat_desc')}</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

const MessageSquareText = ({ size, className }: { size: number, className?: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    <path d="M8 9h8" />
    <path d="M8 13h6" />
  </svg>
);
