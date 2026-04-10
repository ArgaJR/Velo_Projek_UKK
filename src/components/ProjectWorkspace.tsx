import { 
  Send, 
  Paperclip, 
  MoreVertical, 
  CheckCircle2, 
  Clock, 
  FileText,
  ChevronLeft,
  Pencil,
  ClipboardCheck,
  Download,
  ExternalLink,
  PlusCircle,
  X,
  CreditCard
} from 'lucide-react';
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../firebase';
import { 
  doc, 
  onSnapshot, 
  collection, 
  query, 
  orderBy, 
  addDoc, 
  serverTimestamp, 
  updateDoc 
} from 'firebase/firestore';
import { useUser } from '../App';
import { useSettings } from '../contexts/SettingsContext';

interface ProjectWorkspaceProps {
  onNavigate: (view: any) => void;
  projectId: string | null;
}

export default function ProjectWorkspace({ onNavigate, projectId }: ProjectWorkspaceProps) {
  const { user, role } = useUser();
  const { t } = useSettings();
  const [project, setProject] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [designUrl, setDesignUrl] = useState('');
  const [designNote, setDesignNote] = useState('');
  const [submitType, setSubmitType] = useState<'link' | 'file'>('link');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!projectId || !user) {
      if (!projectId) onNavigate('dashboard');
      return;
    }

    // Fetch Project Details
    const unsubProject = onSnapshot(doc(db, 'projects', projectId), (docSnap) => {
      if (docSnap.exists()) {
        setProject({ id: docSnap.id, ...docSnap.data() });
      } else {
        alert(t('workspace.project_not_found'));
        onNavigate('dashboard');
      }
      setLoading(false);
    });

    // Fetch Messages
    const q = query(collection(db, 'projects', projectId, 'messages'), orderBy('createdAt', 'asc'));
    const unsubMessages = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
    });

    return () => {
      unsubProject();
      unsubMessages();
    };
  }, [projectId, user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !projectId) return;

    try {
      await addDoc(collection(db, 'projects', projectId, 'messages'), {
        text: newMessage,
        senderId: user.uid,
        senderName: user.displayName,
        senderPhoto: user.photoURL,
        createdAt: serverTimestamp()
      });
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleSubmitDesign = async () => {
    if (!projectId) return;
    if (submitType === 'link' && !designUrl) {
      alert(t('workspace.design_link_placeholder'));
      return;
    }
    if (submitType === 'file' && !selectedFile) {
      alert('Silakan pilih file.');
      return;
    }

    setIsSubmitting(true);
    try {
      let finalUrl = designUrl;

      if (submitType === 'file' && selectedFile) {
        finalUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(selectedFile);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = error => reject(error);
        });
      }

      await updateDoc(doc(db, 'projects', projectId), {
        status: 'review',
        currentDesignUrl: finalUrl,
        lastSubmissionNote: designNote,
        lastSubmissionAt: serverTimestamp()
      });
      
      // Add a system message
      await addDoc(collection(db, 'projects', projectId, 'messages'), {
        text: t('workspace.new_design_submitted').replace('{note}', designNote),
        senderId: 'system',
        senderName: 'System',
        createdAt: serverTimestamp(),
        isSystem: true
      });

      setShowSubmitModal(false);
      setDesignUrl('');
      setDesignNote('');
      setSelectedFile(null);
      alert(t('workspace.design_success'));
    } catch (error) {
      console.error('Error submitting design:', error);
      alert('Gagal mengirim desain.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!projectId) return;
    try {
      await updateDoc(doc(db, 'projects', projectId), {
        status: newStatus
      });
      
      await addDoc(collection(db, 'projects', projectId, 'messages'), {
        text: t('workspace.status_updated').replace('{status}', newStatus.toUpperCase()),
        senderId: 'system',
        senderName: 'System',
        createdAt: serverTimestamp(),
        isSystem: true
      });
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-surface flex flex-col overflow-hidden">
      <AnimatePresence>
        {showSubmitModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-surface-container-lowest rounded-3xl p-8 max-w-lg w-full shadow-2xl transition-colors duration-300"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-primary">{t('workspace.submit_design')}</h2>
                <button onClick={() => setShowSubmitModal(false)} className="text-slate-400 hover:text-red-500">
                  <X size={24} />
                </button>
              </div>
              
              <div className="space-y-6">
                <div className="flex gap-2 p-1 bg-surface-container-high rounded-2xl">
                  <button 
                    onClick={() => setSubmitType('link')}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${submitType === 'link' ? 'bg-primary text-white shadow-sm' : 'text-outline hover:bg-white/5'}`}
                  >
                    Link
                  </button>
                  <button 
                    onClick={() => setSubmitType('file')}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${submitType === 'file' ? 'bg-primary text-white shadow-sm' : 'text-outline hover:bg-white/5'}`}
                  >
                    File
                  </button>
                </div>

                {submitType === 'link' ? (
                  <div>
                    <label className="block text-sm font-bold text-outline mb-2">{t('workspace.design_link_label')}</label>
                    <input 
                      type="url"
                      value={designUrl}
                      onChange={(e) => setDesignUrl(e.target.value)}
                      className="w-full bg-surface-container-high dark:bg-white/5 border-none rounded-xl p-4 text-sm focus:ring-2 focus:ring-primary/20 text-on-surface"
                      placeholder={t('workspace.design_link_placeholder')}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-bold text-outline mb-2">Upload File Desain</label>
                    <input 
                      type="file"
                      ref={fileInputRef}
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="hidden"
                      accept="image/*"
                    />
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full bg-surface-container-high dark:bg-white/5 border-2 border-dashed border-outline/20 rounded-xl p-8 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary/50 transition-all"
                    >
                      <Paperclip className="text-outline" size={32} />
                      <p className="text-sm font-bold text-outline uppercase tracking-widest">
                        {selectedFile ? selectedFile.name : 'Klik untuk pilih file gambar'}
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-bold text-outline mb-2">{t('workspace.note_for_umkm')}</label>
                  <textarea 
                    value={designNote}
                    onChange={(e) => setDesignNote(e.target.value)}
                    className="w-full bg-surface-container-high dark:bg-white/5 border-none rounded-xl p-4 text-sm focus:ring-2 focus:ring-primary/20 h-32 text-on-surface"
                    placeholder={t('workspace.note_placeholder')}
                  />
                </div>
                <button 
                  onClick={handleSubmitDesign}
                  disabled={isSubmitting}
                  className="w-full py-4 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Send size={18} />
                      {t('workspace.send_design')}
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <header className="bg-surface-container-lowest border-b border-black/5 dark:border-white/5 px-8 h-20 flex items-center justify-between flex-shrink-0 transition-colors duration-300">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => onNavigate('dashboard')}
            className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-colors text-outline"
          >
            <ChevronLeft size={24} />
          </button>
          <div>
            <div className="flex items-center gap-3 mb-0.5">
              <h1 className="text-xl font-bold text-on-surface">{project?.title}</h1>
              <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-bold rounded-full uppercase tracking-widest">
                {project?.status}
              </span>
            </div>
            <p className="text-xs text-outline font-medium">Project ID: {project?.id?.slice(0, 8)} • {project?.category}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {role === 'designer' && project?.status !== 'completed' && (
            <button 
              onClick={() => setShowSubmitModal(true)}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
            >
              <PlusCircle size={18} />
              <span>{t('workspace.submit_design')}</span>
            </button>
          )}
          {role === 'umkm' && project?.status === 'review' && (
            <div className="flex gap-2">
              <button 
                onClick={() => handleUpdateStatus('in-progress')}
                className="px-4 py-2 border-2 border-orange-500 text-orange-500 rounded-xl font-bold hover:bg-orange-50 transition-colors"
              >
                {t('workspace.request_revision')}
              </button>
              <button 
                onClick={() => handleUpdateStatus('completed')}
                className="px-4 py-2 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700 transition-colors"
              >
                {t('workspace.approve_complete')}
              </button>
            </div>
          )}
          <button className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-outline">
            <MoreVertical size={20} />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col bg-surface-container-low transition-colors duration-300">
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-8 space-y-6 scroll-smooth"
          >
            <div className="flex justify-center mb-8">
              <span className="px-4 py-1.5 bg-surface-container-lowest rounded-full text-xs font-bold text-outline shadow-sm border border-black/5 dark:border-white/5">
                {t('workspace.project_started')} • {project?.createdAt ? new Date(project.createdAt.seconds * 1000).toLocaleDateString() : ''}
              </span>
            </div>

            {messages.map((msg) => (
              <motion.div 
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.isSystem ? 'justify-center' : msg.senderId === user?.uid ? 'justify-end' : 'justify-start'}`}
              >
                {msg.isSystem ? (
                  <div className="bg-tertiary-fixed/20 text-tertiary px-4 py-2 rounded-full text-xs font-bold border border-tertiary-fixed/30">
                    {msg.text}
                  </div>
                ) : (
                  <div className={`flex gap-3 max-w-[70%] ${msg.senderId === user?.uid ? 'flex-row-reverse' : ''}`}>
                    <img 
                      className="w-10 h-10 rounded-xl object-cover flex-shrink-0 shadow-sm" 
                      src={msg.senderPhoto || "https://i.pravatar.cc/100"} 
                      alt={msg.senderName} 
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <div className={`p-4 rounded-2xl shadow-sm ${
                        msg.senderId === user?.uid 
                          ? 'bg-primary text-white rounded-tr-none' 
                          : 'bg-surface-container-lowest text-on-surface rounded-tl-none'
                      }`}>
                        <p className="text-sm leading-relaxed">{msg.text}</p>
                      </div>
                      <p className={`text-[10px] mt-1 font-bold text-outline uppercase tracking-tighter ${
                        msg.senderId === user?.uid ? 'text-right' : 'text-left'
                      }`}>
                        {msg.senderName} • {msg.createdAt ? new Date(msg.createdAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </p>
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          <div className="p-6 bg-surface-container-lowest border-t border-black/5 dark:border-white/5 transition-colors duration-300">
            <form onSubmit={handleSendMessage} className="flex items-center gap-4 bg-surface-container-high p-2 rounded-2xl">
              <button type="button" className="p-3 text-outline hover:text-primary transition-colors">
                <Paperclip size={20} />
              </button>
              <input 
                type="text" 
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={t('nav.type_message') || 'Ketik pesan untuk kolaborator...'}
                className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-medium py-3 text-on-surface"
              />
              <button 
                type="submit"
                disabled={!newMessage.trim()}
                className="p-3 bg-primary text-white rounded-xl shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50"
              >
                <Send size={20} />
              </button>
            </form>
          </div>
        </div>

        <aside className="w-96 bg-surface-container-lowest border-l border-black/5 dark:border-white/5 overflow-y-auto p-8 space-y-10 transition-colors duration-300">
          <div>
            <h3 className="text-sm font-bold text-outline uppercase tracking-widest mb-6">Project Progress</h3>
            <div className="space-y-6">
              {[
                { label: 'Briefing', status: 'completed', icon: FileText },
                { label: 'Design Phase', status: project?.status === 'in-progress' ? 'active' : 'completed', icon: Pencil },
                { label: 'Review & Feedback', status: project?.status === 'review' ? 'active' : project?.status === 'completed' ? 'completed' : 'pending', icon: ClipboardCheck },
                { label: 'Final Delivery', status: project?.status === 'completed' ? 'active' : 'pending', icon: CheckCircle2 },
              ].map((step, idx) => (
                <div key={idx} className="flex items-center gap-4 group">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                    step.status === 'completed' ? 'bg-primary border-primary text-white' :
                    step.status === 'active' ? 'border-primary text-primary animate-pulse' :
                    'border-slate-200 dark:border-white/10 text-slate-300'
                  }`}>
                    <step.icon size={18} />
                  </div>
                  <span className={`font-bold text-sm ${
                    step.status === 'pending' ? 'text-slate-300' : 'text-on-surface'
                  }`}>{step.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-outline uppercase tracking-widest mb-6">Current Assets</h3>
            <div className="space-y-3">
              {project?.currentDesignUrl ? (
                <div className="p-4 bg-surface-container-low dark:bg-white/5 rounded-xl border border-black/5 dark:border-white/5 group hover:border-primary/30 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                        <FileText size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-on-surface truncate max-w-[140px]">Latest Submission</p>
                        <p className="text-[10px] text-outline font-bold uppercase">Revision v1.0</p>
                      </div>
                    </div>
                    <a 
                      href={project.currentDesignUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      download={project.currentDesignUrl.startsWith('data:') ? `design_revision_${project.id}.png` : undefined}
                      className="p-2 hover:bg-surface-container-lowest dark:hover:bg-white/10 rounded-lg text-primary transition-colors"
                    >
                      {project.currentDesignUrl.startsWith('data:') ? <Download size={18} /> : <ExternalLink size={18} />}
                    </a>
                  </div>
                </div>
              ) : null}

              {project?.paymentProofUrl && (
                <div className="p-4 bg-surface-container-low dark:bg-white/5 rounded-xl border border-black/5 dark:border-white/5 group hover:border-primary/30 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-yellow-500/10 rounded-lg flex items-center justify-center text-yellow-600">
                        <CreditCard size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-on-surface truncate max-w-[140px]">Payment Proof</p>
                        <p className="text-[10px] text-outline font-bold uppercase">{project.paymentStatus}</p>
                      </div>
                    </div>
                    <a 
                      href={project.paymentProofUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      download={project.paymentProofUrl.startsWith('data:') ? `payment_proof_${project.id}.png` : undefined}
                      className="p-2 hover:bg-surface-container-lowest dark:hover:bg-white/10 rounded-lg text-primary transition-colors"
                    >
                      {project.paymentProofUrl.startsWith('data:') ? <Download size={18} /> : <ExternalLink size={18} />}
                    </a>
                  </div>
                  {project.paymentNote && (
                    <p className="text-[10px] text-outline mt-2 italic">"{project.paymentNote}"</p>
                  )}
                </div>
              )}

              {!project?.currentDesignUrl && !project?.paymentProofUrl && (
                <p className="text-sm text-outline italic">{t('workspace.no_assets')}</p>
              )}
            </div>
          </div>

          <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10">
            <h4 className="font-bold text-primary mb-2 flex items-center gap-2">
              <Clock size={16} />
              Next Milestone
            </h4>
            <p className="text-sm text-primary/80 font-medium leading-relaxed">
              {project?.status === 'review' ? 'UMKM is reviewing your design. Please wait for feedback.' : 'Please submit your first design draft for review.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
