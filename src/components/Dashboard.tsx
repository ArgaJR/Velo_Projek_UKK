import { 
  Rocket, 
  UserSearch, 
  MessageSquare, 
  MoreVertical, 
  ArrowRight,
  PlusCircle,
  Bolt,
  X,
  CheckCircle2,
  Clock,
  ExternalLink,
  Download,
  Check,
  Bell,
  CreditCard,
  MessageSquareText,
  Paperclip,
  Star,
  Palette,
  Trash2
} from 'lucide-react';
import Sidebar from './Sidebar';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { useUser } from '../App';
import { useSettings } from '../contexts/SettingsContext';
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
  getDoc,
  getDocs,
  deleteDoc,
  limit
} from 'firebase/firestore';

interface DashboardProps {
  onNavigate: (view: any) => void;
  onNavigateToWorkspace: (projectId: string) => void;
}

export default function Dashboard({ onNavigate, onNavigateToWorkspace }: DashboardProps) {
  const { user, userData, role } = useUser();
  const { t } = useSettings();
  const [projects, setProjects] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showApplicantsModal, setShowApplicantsModal] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState<string | null>(null);
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [paymentUploadData, setPaymentUploadData] = useState({ type: 'file', value: '', note: '' });
  const [isUploadingPayment, setIsUploadingPayment] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState<{projectId: string, designerId: string} | null>(null);
  const [rating, setRating] = useState(5);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Create Project Form State
  const [newProject, setNewProject] = useState({
    title: '',
    category: 'Logo Design',
    description: '',
    budget: '',
    deadline: '',
    urgent: false
  });

  const [topDesigners, setTopDesigners] = useState<any[]>([]);
  const [showUploadModal, setShowUploadModal] = useState<string | null>(null);
  const [uploadData, setUploadData] = useState({ type: 'link', value: '', note: '' });
  const [isUploadingWork, setIsUploadingWork] = useState(false);
  const [selectedWorkFile, setSelectedWorkFile] = useState<File | null>(null);
  const [portfolioCount, setPortfolioCount] = useState(0);

  useEffect(() => {
    if (!user || !role) return;

    // Fetch Top Designers
    const qDesigners = query(
      collection(db, 'users'), 
      where('role', '==', 'designer'),
      orderBy('rating', 'desc'),
      limit(3)
    );
    const unsubDesigners = onSnapshot(qDesigners, (snapshot) => {
      setTopDesigners(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    let unsubPortfolio = () => {};
    let q;
    if (role === 'umkm') {
      q = query(collection(db, 'projects'), where('ownerId', '==', user.uid), orderBy('createdAt', 'desc'));
    } else {
      // For designers, we show projects they are assigned to
      q = query(collection(db, 'projects'), where('assignedDesignerId', '==', user.uid), orderBy('createdAt', 'desc'));
      
      // Also fetch portfolio count (completed projects)
      const qPortfolio = query(
        collection(db, 'projects'), 
        where('assignedDesignerId', '==', user.uid), 
        where('status', '==', 'completed')
      );
      unsubPortfolio = onSnapshot(qPortfolio, (snapshot) => {
        setPortfolioCount(snapshot.size);
      });
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projectsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setProjects(projectsData);
      setLoading(false);
    });

    // Fetch Applications for UMKM
    let unsubApps = () => {};
    if (role === 'umkm') {
      const qApps = query(collection(db, 'applications'), where('ownerId', '==', user.uid), where('status', '==', 'pending'));
      unsubApps = onSnapshot(qApps, (snapshot) => {
        setApplications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
    }

    // Fetch Notifications
    const qNotifs = query(collection(db, 'notifications'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'), limit(10));
    const unsubNotifs = onSnapshot(qNotifs, (snapshot) => {
      setNotifications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribe();
      unsubApps();
      unsubNotifs();
      unsubDesigners();
      unsubPortfolio();
    };
  }, [user, role]);

  const downloadFile = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    if (!showPaymentModal) {
      setPaymentFile(null);
    }
  }, [showPaymentModal]);

  const handleRateDesigner = async () => {
    if (!showRatingModal || !user) return;
    setIsSubmittingRating(true);
    try {
      const designerRef = doc(db, 'users', showRatingModal.designerId);
      const designerDoc = await getDoc(designerRef);
      const designerData = designerDoc.data();
      
      const currentRating = designerData?.rating || 0;
      const currentReviewsCount = designerData?.reviewsCount || 0;
      
      const newReviewsCount = currentReviewsCount + 1;
      const newRating = Number(((currentRating * currentReviewsCount + rating) / newReviewsCount).toFixed(1));
      
      await updateDoc(designerRef, {
        rating: newRating,
        reviewsCount: newReviewsCount
      });
      
      // Mark project as rated to prevent multiple ratings
      await updateDoc(doc(db, 'projects', showRatingModal.projectId), {
        isRated: true
      });
      
      alert('Terima kasih atas penilaian Anda!');
      setShowRatingModal(null);
      setRating(5);
    } catch (error) {
      console.error('Error rating designer:', error);
      alert('Gagal memberikan penilaian.');
    } finally {
      setIsSubmittingRating(false);
    }
  };

  const handleAcceptApplication = async (app: any) => {
    try {
      // 1. Update application status
      await updateDoc(doc(db, 'applications', app.id), { status: 'accepted' });

      // 2. Update project status and assign designer
      await updateDoc(doc(db, 'projects', app.projectId), {
        status: 'in-progress',
        assignedDesignerId: app.designerId,
        assignedDesignerName: app.designerName,
        assignedDesignerPhoto: app.designerPhoto,
        progress: 0,
        tasks: [
          { id: '1', title: 'Initial Concept', completed: false },
          { id: '2', title: 'First Revision', completed: false },
          { id: '3', title: 'Final Delivery', completed: false }
        ]
      });

      // 3. Create conversation
      const otherUserDoc = await getDoc(doc(db, 'users', app.designerId));
      const otherUserData = otherUserDoc.data();

      await addDoc(collection(db, 'conversations'), {
        participants: [user.uid, app.designerId],
        participantDetails: [
          { uid: user.uid, displayName: user.displayName, photoURL: user.photoURL },
          { uid: app.designerId, displayName: app.designerName, photoURL: app.designerPhoto }
        ],
        projectId: app.projectId,
        projectTitle: app.projectTitle,
        lastMessage: 'Application accepted! Let\'s start collaborating.',
        updatedAt: serverTimestamp()
      });

      // 4. Create notification for designer
      await addDoc(collection(db, 'notifications'), {
        userId: app.designerId,
        title: t('dashboard.application_accepted') || 'Lamaran Diterima!',
        message: t('dashboard.application_accepted_msg')?.replace('{title}', app.projectTitle) || `Selamat! Lamaran Anda untuk "${app.projectTitle}" telah diterima.`,
        type: 'acceptance',
        read: false,
        createdAt: serverTimestamp()
      });

      alert(t('dashboard.accept_application_success'));
      setShowApplicantsModal(null);
      onNavigate('messages');
    } catch (error) {
      console.error('Error accepting application:', error);
      alert(t('dashboard.accept_application_error'));
    }
  };

  const handleRejectApplication = async (app: any) => {
    try {
      await updateDoc(doc(db, 'applications', app.id), { status: 'rejected' });
      
      // Notify designer
      await addDoc(collection(db, 'notifications'), {
        userId: app.designerId,
        title: t('marketplace.application_rejected') || 'Lamaran Ditolak',
        message: t('marketplace.application_rejected_msg')?.replace('{title}', app.projectTitle) || `Maaf, lamaran Anda untuk project "${app.projectTitle}" telah ditolak oleh pemilik UMKM.`,
        type: 'rejection',
        read: false,
        createdAt: serverTimestamp()
      });

      alert(t('dashboard.reject_application_success'));
    } catch (error) {
      console.error('Error rejecting application:', error);
    }
  };

  const handleToggleTask = async (projectId: string, tasks: any[], taskId: string) => {
    if (role !== 'designer') return;
    
    const updatedTasks = tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t);
    const progress = Math.round((updatedTasks.filter(t => t.completed).length / updatedTasks.length) * 100);
    
    try {
      await updateDoc(doc(db, 'projects', projectId), {
        tasks: updatedTasks,
        progress: progress
      });
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'projects', projectId));
      
      // Also delete related applications to save more space
      const qApps = query(collection(db, 'applications'), where('projectId', '==', projectId));
      const appsSnapshot = await getDocs(qApps);
      const deleteAppsPromises = appsSnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deleteAppsPromises);

      // Also delete related conversations
      const qConversations = query(collection(db, 'conversations'), where('projectId', '==', projectId));
      const convSnapshot = await getDocs(qConversations);
      const deleteConvPromises = convSnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deleteConvPromises);

      setShowDeleteConfirm(null);
    } catch (error) {
      console.error('Error deleting project:', error);
      alert('Gagal menghapus project.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleFinishProject = async (projectId: string) => {
    try {
      await updateDoc(doc(db, 'projects', projectId), {
        paymentStatus: 'waiting_payment'
      });

      // Notify UMKM
      const project = projects.find(p => p.id === projectId);
      if (project?.ownerId) {
        await addDoc(collection(db, 'notifications'), {
          userId: project.ownerId,
          title: 'Project Selesai!',
          message: `Desainer telah menyelesaikan project "${project.title}". Silakan lakukan pembayaran untuk mendapatkan akses penuh ke aset.`,
          type: 'completion_request',
          read: false,
          createdAt: serverTimestamp()
        });
      }
      alert('Project berhasil diselesaikan! Menunggu pembayaran dari klien.');
    } catch (error) {
      console.error('Error finishing project:', error);
      alert('Gagal menyelesaikan project.');
    }
  };

  const handleUploadWork = async (projectId: string) => {
    if (uploadData.type !== 'link' && !selectedWorkFile) {
      alert('Silakan pilih file.');
      return;
    }
    if (uploadData.type === 'link' && !uploadData.value.trim()) {
      alert('Silakan masukkan link.');
      return;
    }

    setIsUploadingWork(true);
    try {
      let finalUrl = uploadData.value;

      if (uploadData.type !== 'link' && selectedWorkFile) {
        // Convert to base64 for demo persistence
        finalUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(selectedWorkFile);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = error => reject(error);
        });
      }
      
      await updateDoc(doc(db, 'projects', projectId), {
        finalAssetUrl: finalUrl,
        finalAssetType: uploadData.type,
        finalAssetNote: uploadData.note,
        lastSubmissionAt: serverTimestamp()
      });

      // Notify UMKM
      const project = projects.find(p => p.id === projectId);
      if (project?.ownerId) {
        await addDoc(collection(db, 'notifications'), {
          userId: project.ownerId,
          title: 'Hasil Pengerjaan Diunggah',
          message: `Desainer telah mengunggah hasil pengerjaan untuk project "${project.title}".`,
          type: 'submission',
          read: false,
          createdAt: serverTimestamp()
        });
      }

      alert('Hasil pengerjaan berhasil diunggah!');
      setShowUploadModal(null);
      setUploadData({ type: 'link', value: '', note: '' });
      setSelectedWorkFile(null);
    } catch (error) {
      console.error('Error uploading work:', error);
      alert('Gagal mengunggah hasil pengerjaan.');
    } finally {
      setIsUploadingWork(false);
    }
  };

  const handleUploadPayment = async (projectId: string) => {
    if (!paymentUploadData.value) {
      alert(t('dashboard.payment_proof_required'));
      return;
    }

    setIsUploadingPayment(true);
    try {
      let finalUrl = paymentUploadData.value;

      if (paymentUploadData.type !== 'link' && paymentFile) {
        // Check file size (Firestore limit is 1MB for the whole document)
        if (paymentFile.size > 800 * 1024) { // 800KB to be safe
          alert('Ukuran file terlalu besar. Maksimal 800KB untuk bukti pembayaran.');
          setIsUploadingPayment(false);
          return;
        }

        // Convert to base64 for demo persistence in Firestore
        finalUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(paymentFile);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = error => reject(error);
        });
      }
      
      await updateDoc(doc(db, 'projects', projectId), {
        paymentProofUrl: finalUrl,
        paymentAssetType: paymentUploadData.type,
        paymentFileName: paymentUploadData.type !== 'link' ? paymentFile?.name : null,
        paymentNote: paymentUploadData.note,
        paymentStatus: 'pending_verification'
      });

      // Notify designer
      const project = projects.find(p => p.id === projectId);
      if (project?.assignedDesignerId) {
        await addDoc(collection(db, 'notifications'), {
          userId: project.assignedDesignerId,
          title: t('dashboard.payment_proof_sent'),
          message: t('dashboard.payment_proof_sent_msg'),
          type: 'payment',
          read: false,
          createdAt: serverTimestamp()
        });
      }

      alert(t('dashboard.payment_upload_success'));
      setShowPaymentModal(null);
      setPaymentFile(null);
      setPaymentUploadData({ type: 'file', value: '', note: '' });
    } catch (error) {
      console.error('Error uploading payment:', error);
      alert(t('dashboard.payment_upload_error'));
    } finally {
      setIsUploadingPayment(false);
    }
  };

  const handleAcceptPayment = async (projectId: string) => {
    try {
      await updateDoc(doc(db, 'projects', projectId), {
        status: 'completed',
        paymentStatus: 'verified'
      });

      // Notify UMKM
      const project = projects.find(p => p.id === projectId);
      if (project?.ownerId) {
        await addDoc(collection(db, 'notifications'), {
          userId: project.ownerId,
          title: t('dashboard.project_completed_notif') || 'Project Selesai!',
          message: t('dashboard.project_completed_notif_msg')?.replace('{title}', project.title) || `Desainer telah memverifikasi pembayaran untuk project "${project.title}". Project kini telah selesai.`,
          type: 'completion',
          read: false,
          createdAt: serverTimestamp()
        });
      }

      alert(t('dashboard.payment_accept_success'));
    } catch (error) {
      console.error('Error accepting payment:', error);
      alert(t('dashboard.payment_accept_error'));
    }
  };

  const handleRejectPayment = async (projectId: string) => {
    try {
      await updateDoc(doc(db, 'projects', projectId), {
        paymentStatus: 'rejected'
      });

      // Notify UMKM
      const project = projects.find(p => p.id === projectId);
      if (project?.ownerId) {
        await addDoc(collection(db, 'notifications'), {
          userId: project.ownerId,
          title: t('dashboard.payment_rejected') || 'Pembayaran Ditolak',
          message: t('dashboard.payment_rejected_msg')?.replace('{title}', project.title) || `Desainer menolak bukti pembayaran untuk project "${project.title}". Silakan unggah ulang bukti yang valid.`,
          type: 'payment_rejection',
          read: false,
          createdAt: serverTimestamp()
        });
      }

      alert(t('dashboard.reject_application_success'));
    } catch (error) {
      console.error('Error rejecting payment:', error);
    }
  };

  const markNotificationRead = async (notifId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
    } catch (error) {
      console.error('Error marking notification read:', error);
    }
  };

  const handleCreateProject = async () => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'projects'), {
        ...newProject,
        ownerId: user.uid,
        ownerName: user.displayName,
        status: 'open',
        createdAt: serverTimestamp(),
        deadline: newProject.deadline ? new Date(newProject.deadline) : null
      });
      setShowCreateModal(false);
      setNewProject({
        title: '',
        category: 'Logo Design',
        description: '',
        budget: '',
        deadline: '',
        urgent: false
      });
      alert(t('dashboard.project_create_success'));
    } catch (error) {
      console.error('Error creating project:', error);
      alert(t('dashboard.project_create_error'));
    }
  };

  const stats = [
    { label: t('dashboard.active_projects'), value: projects.length.toString(), icon: Rocket, color: 'primary', badge: 'Live Now' },
    role === 'umkm' 
      ? { label: t('dashboard.new_applicants'), value: applications.length.toString(), icon: UserSearch, color: 'secondary', avatars: applications.length > 0 }
      : { label: 'Jumlah Portofolio', value: portfolioCount.toString(), icon: Palette, color: 'secondary', onClick: () => onNavigate('profile') },
    { label: t('dashboard.unread_messages'), value: '0', icon: MessageSquareText, color: 'tertiary', pulse: true },
  ];

  return (
    <div className="flex">
      <Sidebar activeTab="dashboard" onNavigate={onNavigate} />
      
      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-surface-container-lowest rounded-[2rem] p-8 w-full max-w-sm shadow-2xl text-center"
            >
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 size={32} />
              </div>
              <h2 className="text-xl font-bold text-on-surface mb-2">Hapus Project?</h2>
              <p className="text-sm text-outline mb-8">
                Apakah Anda yakin ingin menghapus project ini? Semua data terkait termasuk aplikasi dan percakapan akan dihapus secara permanen.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowDeleteConfirm(null)}
                  className="flex-1 py-3 bg-surface-container-high text-on-surface font-bold rounded-xl hover:bg-surface-container-highest transition-all"
                >
                  Batal
                </button>
                <button 
                  onClick={() => handleDeleteProject(showDeleteConfirm)}
                  disabled={isDeleting}
                  className="flex-1 py-3 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isDeleting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    'Hapus'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Project Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-0 md:p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-surface-container-lowest rounded-none md:rounded-[2.5rem] p-6 md:p-10 w-full max-w-2xl h-full md:h-auto overflow-y-auto shadow-2xl"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-extrabold text-primary">{t('dashboard.create_project')}</h2>
                <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 rounded-full transition-all">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">{t('marketplace.project_title')}</label>
                    <input 
                      type="text"
                      value={newProject.title}
                      onChange={(e) => setNewProject({...newProject, title: e.target.value})}
                      className="w-full bg-surface-container-high border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 font-medium text-on-surface"
                      placeholder={t('marketplace.project_title_placeholder')}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">{t('marketplace.category')}</label>
                    <select 
                      value={newProject.category}
                      onChange={(e) => setNewProject({...newProject, category: e.target.value})}
                      className="w-full bg-surface-container-high border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 font-medium text-on-surface"
                    >
                      <option value="">{t('marketplace.select_category')}</option>
                      <option value="Logo Design">Logo Design</option>
                      <option value="Banner">Banner</option>
                      <option value="Social Media">Social Media</option>
                      <option value="Packaging">Packaging</option>
                      <option value="Web Design">Web Design</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">{t('marketplace.description')}</label>
                  <textarea 
                    value={newProject.description}
                    onChange={(e) => setNewProject({...newProject, description: e.target.value})}
                    className="w-full bg-surface-container-high border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 h-32 font-medium text-on-surface"
                    placeholder={t('marketplace.description_placeholder')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">{t('marketplace.budget')} (IDR)</label>
                    <input 
                      type="text"
                      value={newProject.budget}
                      onChange={(e) => setNewProject({...newProject, budget: e.target.value})}
                      className="w-full bg-surface-container-high border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 font-medium text-on-surface"
                      placeholder="Contoh: Rp 2.000.000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">{t('marketplace.deadline')}</label>
                    <input 
                      type="date"
                      value={newProject.deadline}
                      onChange={(e) => setNewProject({...newProject, deadline: e.target.value})}
                      className="w-full bg-surface-container-high border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 font-medium text-on-surface"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-secondary/5 rounded-2xl border border-secondary/10">
                  <input 
                    type="checkbox"
                    id="urgent"
                    checked={newProject.urgent}
                    onChange={(e) => setNewProject({...newProject, urgent: e.target.checked})}
                    className="w-5 h-5 rounded border-secondary text-secondary focus:ring-secondary"
                  />
                  <label htmlFor="urgent" className="text-sm font-bold text-secondary uppercase tracking-wider cursor-pointer">{t('marketplace.urgent')}</label>
                </div>

                <button 
                  onClick={handleCreateProject}
                  className="w-full py-4 bg-primary text-white font-extrabold rounded-2xl shadow-xl shadow-primary/20 hover:opacity-90 transition-all text-lg mt-4"
                >
                  {t('marketplace.publish')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Upload Work Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-surface-container-lowest rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-extrabold text-primary">Upload Hasil Project</h2>
                <button onClick={() => setShowUploadModal(null)} className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 rounded-full transition-all">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">Tipe Aset</label>
                  <div className="flex gap-2">
                    {['link', 'file', 'zip'].map(type => (
                      <button 
                        key={type}
                        onClick={() => setUploadData({ ...uploadData, type })}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${
                          uploadData.type === type ? 'bg-primary text-white' : 'bg-surface-container-high text-outline'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">
                    {uploadData.type === 'link' ? 'Link Aset (Google Drive/Figma/Behance)' : 'Pilih File'}
                  </label>
                  {uploadData.type === 'link' ? (
                    <input 
                      type="text"
                      value={uploadData.value}
                      onChange={(e) => setUploadData({ ...uploadData, value: e.target.value })}
                      placeholder="https://..."
                      className="w-full bg-surface-container-high border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 font-medium text-on-surface"
                    />
                  ) : (
                    <div className="relative">
                      <input 
                        type="file"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setSelectedWorkFile(file);
                            setUploadData({ ...uploadData, value: file.name });
                          }
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer z-10"
                        accept={uploadData.type === 'zip' ? '.zip,.rar,.7z' : 'image/*'}
                      />
                      <div className="w-full bg-surface-container-high border-2 border-dashed border-outline/20 rounded-2xl p-8 flex flex-col items-center justify-center gap-2">
                        <Paperclip className="text-outline" size={32} />
                        <p className="text-sm font-bold text-outline uppercase tracking-widest">
                          {uploadData.value || 'Klik untuk pilih file'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">Catatan Tambahan</label>
                  <textarea 
                    value={uploadData.note}
                    onChange={(e) => setUploadData({ ...uploadData, note: e.target.value })}
                    placeholder="Berikan instruksi atau catatan untuk klien..."
                    className="w-full bg-surface-container-high border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 h-24 font-medium text-on-surface"
                  />
                </div>

                <button 
                  onClick={() => handleUploadWork(showUploadModal)}
                  disabled={isUploadingWork || !uploadData.value}
                  className="w-full py-4 bg-primary text-white font-bold rounded-2xl hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isUploadingWork ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <CheckCircle2 size={20} />
                      Kirim Hasil Project
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Payment Modal */}
      <AnimatePresence>
        {showPaymentModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-surface-container-lowest rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-extrabold text-primary">{t('marketplace.upload_payment')}</h2>
                <button onClick={() => setShowPaymentModal(null)} className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 rounded-full transition-all">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">Tipe Bukti</label>
                  <div className="flex gap-2">
                    {['link', 'file', 'zip'].map(type => (
                      <button 
                        key={type}
                        onClick={() => setPaymentUploadData({ ...paymentUploadData, type })}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${
                          paymentUploadData.type === type ? 'bg-primary text-white' : 'bg-surface-container-high text-outline'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">
                    {paymentUploadData.type === 'link' ? 'Link Bukti (Google Drive/Dropbox)' : 'Pilih File'}
                  </label>
                  {paymentUploadData.type === 'link' ? (
                    <input 
                      type="text"
                      value={paymentUploadData.value}
                      onChange={(e) => setPaymentUploadData({ ...paymentUploadData, value: e.target.value })}
                      placeholder="https://..."
                      className="w-full bg-surface-container-high border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 font-medium text-on-surface"
                    />
                  ) : (
                    <div className="relative">
                      <input 
                        type="file"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setPaymentFile(file);
                            setPaymentUploadData({ ...paymentUploadData, value: file.name });
                          }
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer z-10"
                        accept={paymentUploadData.type === 'zip' ? '.zip,.rar,.7z' : 'image/*,.pdf'}
                      />
                      <div className="w-full bg-surface-container-high border-2 border-dashed border-outline/20 rounded-2xl p-8 flex flex-col items-center justify-center gap-2">
                        <CreditCard className="text-outline" size={32} />
                        <p className="text-sm font-bold text-outline uppercase tracking-widest">
                          {paymentUploadData.value || 'Klik untuk pilih file'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-bold text-outline mb-2 uppercase tracking-wider">Catatan Pembayaran</label>
                  <textarea 
                    value={paymentUploadData.note}
                    onChange={(e) => setPaymentUploadData({ ...paymentUploadData, note: e.target.value })}
                    placeholder="Contoh: Pembayaran lunas via Bank Mandiri..."
                    className="w-full bg-surface-container-high border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 h-24 font-medium text-on-surface"
                  />
                </div>

                <button 
                  onClick={() => handleUploadPayment(showPaymentModal)}
                  disabled={isUploadingPayment || !paymentUploadData.value}
                  className="w-full py-4 bg-primary text-white font-bold rounded-2xl hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isUploadingPayment ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <CheckCircle2 size={20} />
                      Kirim Bukti Pembayaran
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Rating Modal */}
      <AnimatePresence>
        {showRatingModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-surface-container-lowest rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-extrabold text-primary">Beri Rating</h2>
                <button onClick={() => setShowRatingModal(null)} className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 rounded-full transition-all">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-8">
                <div className="flex flex-col items-center gap-4">
                  <p className="text-sm font-bold text-outline uppercase tracking-widest">Bagaimana hasil pengerjaannya?</p>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setRating(star)}
                        className="p-1 transition-transform hover:scale-110"
                      >
                        <Star 
                          size={40} 
                          className={star <= rating ? 'text-yellow-500' : 'text-outline/20'} 
                          fill={star <= rating ? 'currentColor' : 'none'}
                        />
                      </button>
                    ))}
                  </div>
                  <p className="text-2xl font-black text-primary">{rating}.0</p>
                </div>

                <button 
                  onClick={handleRateDesigner}
                  disabled={isSubmittingRating}
                  className="w-full py-4 bg-primary text-white font-bold rounded-2xl hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmittingRating ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <CheckCircle2 size={20} />
                      Simpan Penilaian
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      <main className="flex-1 lg:ml-72 p-4 md:p-12 pb-24 lg:pb-12 w-full">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl"
          >
            <h1 className="text-3xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-2">{t('dashboard.welcome')}, {(userData?.displayName || user?.displayName)?.split(' ')[0]}!</h1>
            <p className="text-lg md:text-xl text-outline leading-relaxed">{t('dashboard.welcome_subtitle')}</p>
          </motion.div>
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:flex-none">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-4 bg-surface-container-lowest rounded-2xl shadow-sm border border-black/5 dark:border-white/5 text-outline hover:text-primary transition-all relative flex-1 md:flex-none justify-center flex"
                >
                  <Bell size={24} />
                  {notifications.some(n => !n.read) && (
                    <span className="absolute top-3 right-3 w-3 h-3 bg-red-500 border-2 border-surface-container-lowest rounded-full"></span>
                  )}
                </button>
                
                {/* Mobile Profile Icon */}
                <button 
                  onClick={() => onNavigate('profile')}
                  className="lg:hidden p-1 bg-surface-container-lowest rounded-2xl shadow-sm border border-black/5 dark:border-white/5 hover:border-primary/50 transition-all overflow-hidden"
                >
                  <img 
                    src={userData?.photoURL || user?.photoURL || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200&h=200"} 
                    className="w-12 h-12 object-cover rounded-xl"
                    alt="Profile"
                    referrerPolicy="no-referrer"
                  />
                </button>
              </div>
              
              <AnimatePresence>
                {showNotifications && (
                  <>
                    {/* Backdrop for mobile */}
                    <div 
                      className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60] md:hidden"
                      onClick={() => setShowNotifications(false)}
                    />
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="fixed inset-x-4 top-24 md:absolute md:inset-auto md:right-0 md:top-full md:mt-4 w-auto md:w-80 bg-surface-container-lowest rounded-3xl shadow-2xl border border-black/5 dark:border-white/5 z-[70] overflow-hidden"
                    >
                      <div className="p-6 border-b border-black/5 dark:border-white/5 flex justify-between items-center">
                        <h3 className="font-bold text-primary">{t('dashboard.notifications')}</h3>
                        <button onClick={() => setShowNotifications(false)} className="text-outline hover:text-red-500">
                          <X size={18} />
                        </button>
                      </div>
                      <div className="max-h-[60vh] md:max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-10 text-center text-outline text-sm">{t('dashboard.no_notifications')}</div>
                        ) : (
                          notifications.map(notif => (
                              <div 
                                key={notif.id} 
                                onClick={() => {
                                  markNotificationRead(notif.id);
                                  if (notif.type === 'message') {
                                    onNavigate('messages');
                                  }
                                  setShowNotifications(false);
                                }}
                                className={`p-4 border-b border-black/5 dark:border-white/5 hover:bg-surface-container-low transition-colors cursor-pointer ${!notif.read ? 'bg-primary/5' : ''}`}
                              >
                                <h4 className="font-bold text-sm text-on-surface mb-1">{notif.title}</h4>
                                <p className="text-xs text-outline leading-relaxed">{notif.message}</p>
                                <span className="text-[10px] text-outline/40 mt-2 block">{t('dashboard.just_now')}</span>
                              </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {role === 'umkm' && (
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowCreateModal(true)}
                className="group flex-1 md:flex-none flex items-center gap-3 px-6 md:px-8 py-3 md:py-4 bg-primary text-white rounded-2xl font-bold shadow-xl shadow-primary/20 transition-all justify-center"
              >
                <PlusCircle size={20} />
                <span>{t('dashboard.create_new_project')}</span>
              </motion.button>
            )}
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mb-12">
          {stats.map((stat, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.1 }}
              onClick={stat.onClick}
              className={`bg-surface-container-lowest p-6 md:p-8 rounded-2xl flex flex-col gap-4 shadow-sm border border-transparent hover:border-primary/10 transition-colors ${(stat as any).onClick ? 'cursor-pointer hover:shadow-md' : ''}`}
            >
              <div className="flex justify-between items-start">
                <div className={`p-3 rounded-xl ${
                  stat.color === 'primary' ? 'bg-primary/10 text-primary' :
                  stat.color === 'secondary' ? 'bg-secondary/10 text-secondary' :
                  'bg-tertiary-fixed/30 text-tertiary'
                }`}>
                  <stat.icon size={24} />
                </div>
                {stat.badge && (
                  <span className="text-xs font-bold text-primary px-2 py-1 bg-primary/10 rounded-full uppercase tracking-tighter">
                    {stat.badge}
                  </span>
                )}
                {stat.avatars && (
                  <div className="flex -space-x-2">
                    {applications.slice(0, 3).map((app, i) => (
                      <img 
                        key={app.id}
                        className="w-8 h-8 rounded-full border-2 border-surface-container-lowest object-cover" 
                        src={app.designerPhoto || `https://i.pravatar.cc/100?img=${i + 10}`} 
                        alt="Avatar"
                        referrerPolicy="no-referrer"
                      />
                    ))}
                  </div>
                )}
                {stat.pulse && (
                  <div className="w-2 h-2 bg-tertiary rounded-full animate-pulse"></div>
                )}
              </div>
              <div>
                <h3 className="text-4xl font-extrabold text-on-surface">{stat.value}</h3>
                <p className="text-outline font-medium">{stat.label}</p>
              </div>
            </motion.div>
          ))}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 space-y-8">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-on-surface">{t('dashboard.active_projects')}</h2>
              <button className="text-sm font-semibold text-primary flex items-center gap-1 hover:underline underline-offset-4">
                {t('dashboard.view_all')} <ArrowRight size={16} />
              </button>
            </div>
            <div className="flex flex-col gap-6">
              {loading ? (
                <div className="flex justify-center py-10">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : projects.length === 0 ? (
                <div className="text-center py-10 bg-surface-container-low rounded-2xl border-2 border-dashed border-black/5 dark:border-white/5">
                  <p className="text-outline font-medium">{t('dashboard.no_active_projects')}</p>
                </div>
              ) : (
                projects.map((project) => (
                  <motion.div 
                    key={project.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-surface-container-lowest p-6 rounded-[2rem] shadow-sm hover:shadow-xl transition-all duration-300 border border-black/5 dark:border-white/5"
                  >
                    <div className="flex flex-col md:flex-row justify-between gap-6 relative">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <span className="px-3 py-1 bg-primary/5 text-primary text-[10px] font-bold rounded-full uppercase tracking-widest">
                              {project.category}
                            </span>
                            <span className="text-xs text-outline font-medium flex items-center gap-1">
                              <Clock size={14} />
                              {project.deadline ? new Date(project.deadline.seconds * 1000).toLocaleDateString() : t('marketplace.no_deadline')}
                            </span>
                          </div>
                          {role === 'umkm' && (
                            <button 
                              onClick={() => setShowDeleteConfirm(project.id)}
                              className="p-2 text-outline hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-all"
                              title="Hapus Project"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>
                        <h4 className="text-xl font-extrabold text-on-surface mb-2">{project.title}</h4>
                        <p className="text-sm text-outline mb-6 line-clamp-2">{project.description}</p>
                        
                        {project.tasks && (
                          <div className="space-y-3 mb-6">
                            <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider text-outline mb-2">
                              <span>{t('dashboard.progress')}</span>
                              <span>{project.progress || 0}%</span>
                            </div>
                            <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                              <div 
                                className="bg-primary h-full transition-all duration-500" 
                                style={{ width: `${project.progress || 0}%` }}
                              ></div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4">
                              {project.tasks.map((task: any) => (
                                <button 
                                  key={task.id}
                                  onClick={() => handleToggleTask(project.id, project.tasks, task.id)}
                                  disabled={role !== 'designer'}
                                  className={`flex items-center gap-2 p-2 rounded-lg text-[10px] font-bold transition-all ${
                                    task.completed ? 'bg-green-500/10 text-green-600' : 'bg-surface-container-high text-outline'
                                  } ${role !== 'designer' ? 'cursor-default' : 'hover:opacity-80'}`}
                                >
                                  <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                                    task.completed ? 'bg-green-500 border-green-500 text-white' : 'border-outline/30'
                                  }`}>
                                    {task.completed && <Check size={10} />}
                                  </div>
                                  {task.title}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col justify-between items-end gap-4 min-w-full md:min-w-[200px] md:w-auto">
                        <div className="flex items-center gap-3 bg-surface-container-low p-3 rounded-2xl w-full">
                          <img 
                            src={project.assignedDesignerPhoto || "https://i.pravatar.cc/100?img=5"} 
                            className="w-10 h-10 rounded-full object-cover bg-surface-container-lowest"
                            alt="Designer"
                            referrerPolicy="no-referrer"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-bold text-outline uppercase tracking-tighter">{t('dashboard.designer')}</p>
                            <p className="text-xs font-bold text-on-surface truncate">{project.assignedDesignerName || t('dashboard.designer_searching')}</p>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 w-full">
                          {/* Project Results for UMKM (Final) */}
                          {role === 'umkm' && project.finalAssetUrl && (
                            <div className="w-full p-3 bg-primary/5 rounded-xl border border-primary/10 mb-2">
                              <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-2">Hasil Project Final</p>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 overflow-hidden">
                                  <Paperclip size={14} className="text-primary flex-shrink-0" />
                                  <span className="text-[10px] font-medium text-on-surface truncate">
                                    {project.finalAssetType === 'link' ? 'Link Aset' : 'File Aset'}
                                  </span>
                                </div>
                                <a 
                                  href={project.finalAssetUrl} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  download={project.finalAssetUrl.startsWith('data:') ? `final_asset_${project.id}.png` : undefined}
                                  className="p-1.5 bg-primary text-white rounded-lg hover:opacity-90 transition-all"
                                >
                                  {project.finalAssetUrl.startsWith('data:') ? <Download size={12} /> : <ExternalLink size={12} />}
                                </a>
                              </div>
                              {project.finalAssetNote && (
                                <p className="text-[9px] text-outline mt-2 italic">"{project.finalAssetNote}"</p>
                              )}
                            </div>
                          )}

                          {/* Intermediate Submission for UMKM */}
                          {role === 'umkm' && project.currentDesignUrl && project.status === 'review' && (
                            <div className="w-full p-3 bg-orange-500/5 rounded-xl border border-orange-500/10 mb-2">
                              <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest mb-2">Review Desain</p>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 overflow-hidden">
                                  <Paperclip size={14} className="text-orange-600 flex-shrink-0" />
                                  <span className="text-[10px] font-medium text-on-surface truncate">
                                    {project.currentDesignUrl.startsWith('http') ? 'Link Desain' : 'File Desain'}
                                  </span>
                                </div>
                                <a 
                                  href={project.currentDesignUrl} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  download={project.currentDesignUrl.startsWith('data:') ? `design_review_${project.id}.png` : undefined}
                                  className="p-1.5 bg-orange-500 text-white rounded-lg hover:opacity-90 transition-all"
                                >
                                  {project.currentDesignUrl.startsWith('data:') ? <Download size={12} /> : <ExternalLink size={12} />}
                                </a>
                              </div>
                            </div>
                          )}

                          {project.progress === 100 && project.status !== 'completed' && (
                            <>
                              {role === 'umkm' ? (
                                project.paymentStatus === 'pending_verification' ? (
                                  <div className="flex flex-col gap-2 w-full">
                                    <div className="w-full py-3 bg-yellow-500/10 text-yellow-600 rounded-xl font-bold text-[10px] text-center uppercase tracking-widest border border-yellow-500/20">
                                      {t('dashboard.waiting_verification')}
                                    </div>
                                    <a 
                                      href={project.paymentProofUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      download={project.paymentProofUrl.startsWith('data:') ? `payment_proof_${project.id}.png` : undefined}
                                      className="w-full py-2 bg-surface-container-high text-primary rounded-lg font-bold text-[10px] text-center flex items-center justify-center gap-1"
                                    >
                                      {project.paymentProofUrl.startsWith('data:') ? <Download size={12} /> : <ExternalLink size={12} />}
                                      {t('dashboard.view_proof')}
                                    </a>
                                    {project.paymentNote && (
                                      <p className="text-[9px] text-outline mt-1 italic text-center">"{project.paymentNote}"</p>
                                    )}
                                  </div>
                                ) : project.paymentStatus === 'verified' ? (
                                  <div className="flex flex-col gap-2 w-full">
                                    <div className="w-full py-3 bg-green-500/10 text-green-600 rounded-xl font-bold text-[10px] text-center uppercase tracking-widest border border-green-500/20">
                                      {t('dashboard.payment_verified')}
                                    </div>
                                    {project.paymentProofUrl && (
                                      <div className="w-full">
                                        <a 
                                          href={project.paymentProofUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          download={project.paymentProofUrl.startsWith('data:') ? `payment_proof_${project.id}.png` : undefined}
                                          className="w-full py-2 bg-surface-container-high text-primary rounded-lg font-bold text-[10px] text-center flex items-center justify-center gap-1"
                                        >
                                          {project.paymentProofUrl.startsWith('data:') ? <Download size={12} /> : <ExternalLink size={12} />}
                                          {t('dashboard.view_proof')}
                                        </a>
                                        {project.paymentNote && (
                                          <p className="text-[9px] text-outline mt-1 italic text-center">"{project.paymentNote}"</p>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                ) : project.paymentStatus === 'waiting_payment' ? (
                                  <button 
                                    onClick={() => setShowPaymentModal(project.id)}
                                    className="w-full py-3 bg-primary text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-primary/20"
                                  >
                                    <CreditCard size={16} />
                                    {t('dashboard.complete_project')}
                                  </button>
                                ) : (
                                  <div className="w-full py-3 bg-surface-container-high text-outline rounded-xl font-bold text-[10px] text-center uppercase tracking-widest border border-black/5">
                                    Menunggu Desainer Selesai
                                  </div>
                                )
                              ) : (
                                project.paymentStatus === 'pending_verification' ? (
                                  <div className="flex flex-col gap-2 w-full">
                                    <a 
                                      href={project.paymentProofUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      download={project.paymentProofUrl.startsWith('data:') ? `payment_proof_${project.id}.png` : undefined}
                                      className="w-full py-2 bg-surface-container-high text-primary rounded-lg font-bold text-[10px] text-center flex items-center justify-center gap-1"
                                    >
                                      {project.paymentProofUrl.startsWith('data:') ? <Download size={12} /> : <ExternalLink size={12} />}
                                      {t('dashboard.view_proof')}
                                    </a>
                                    {project.paymentNote && (
                                      <p className="text-[9px] text-outline mt-1 italic text-center">"{project.paymentNote}"</p>
                                    )}
                                    <div className="flex gap-2">
                                      <button 
                                        onClick={() => handleAcceptPayment(project.id)}
                                        className="flex-1 py-2 bg-green-500 text-white rounded-lg font-bold text-[10px] hover:bg-green-600 transition-all"
                                      >
                                        {t('common.accept')}
                                      </button>
                                      <button 
                                        onClick={() => handleRejectPayment(project.id)}
                                        className="flex-1 py-2 bg-red-500 text-white rounded-lg font-bold text-[10px] hover:bg-red-600 transition-all"
                                      >
                                        {t('common.reject')}
                                      </button>
                                    </div>
                                  </div>
                                ) : project.paymentStatus === 'waiting_payment' ? (
                                  <div className="w-full py-3 bg-blue-500/10 text-blue-600 rounded-xl font-bold text-[10px] text-center uppercase tracking-widest border border-blue-500/20">
                                    {t('dashboard.waiting_payment')}
                                  </div>
                                ) : (
                                  <button 
                                    onClick={() => handleFinishProject(project.id)}
                                    className="w-full py-3 bg-green-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-green-600 transition-all shadow-lg shadow-green-500/20"
                                  >
                                    <CheckCircle2 size={16} />
                                    Selesaikan Project
                                  </button>
                                )
                              )}
                            </>
                          )}

                          {project.status === 'completed' && role === 'umkm' && !project.isRated && (
                            <button 
                              onClick={() => setShowRatingModal({ projectId: project.id, designerId: project.assignedDesignerId })}
                              className="w-full py-3 bg-yellow-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-yellow-600 transition-all shadow-lg shadow-yellow-500/20 mt-2"
                            >
                              <Star size={16} fill="currentColor" />
                              Beri Rating Desainer
                            </button>
                          )}
                          
                          {project.status === 'completed' && (
                            <div className="flex flex-col gap-2 w-full">
                              <div className="w-full py-3 bg-green-500/10 text-green-600 rounded-xl font-bold text-[10px] text-center uppercase tracking-widest border border-green-500/20 flex items-center justify-center gap-2">
                                <CheckCircle2 size={14} />
                                {t('dashboard.project_completed')}
                              </div>
                              {project.paymentProofUrl && (
                              <div className="w-full">
                                <a 
                                  href={project.paymentProofUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  download={project.paymentProofUrl.startsWith('data:') ? `payment_proof_${project.id}.png` : undefined}
                                  className="w-full py-2 bg-surface-container-high text-primary rounded-lg font-bold text-[10px] text-center flex items-center justify-center gap-1"
                                >
                                  {project.paymentProofUrl.startsWith('data:') ? <Download size={12} /> : <ExternalLink size={12} />}
                                  {t('dashboard.view_proof')}
                                </a>
                                {project.paymentNote && (
                                  <p className="text-[9px] text-outline mt-1 italic text-center">"{project.paymentNote}"</p>
                                )}
                              </div>
                            )}
                            </div>
                          )}

                          <div className="flex flex-col gap-3 w-full">
                            {role === 'designer' && project.status === 'in-progress' && (
                              <button 
                                onClick={() => setShowUploadModal(project.id)}
                                className="w-full py-3 bg-primary text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-primary/20"
                              >
                                <PlusCircle size={16} />
                                <span>Upload Project</span>
                              </button>
                            )}
                            <div className="flex gap-2 w-full">
                              <button 
                                onClick={() => onNavigate('messages')}
                                className="flex-1 py-3 bg-secondary-container text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:opacity-90 transition-all"
                              >
                                <MessageSquareText size={16} />
                                <span className="hidden sm:inline">{t('dashboard.chat')}</span>
                              </button>
                              <button 
                                disabled={project.status === 'in-progress'}
                                onClick={() => onNavigateToWorkspace(project.id)}
                                className={`p-3 rounded-xl transition-all ${
                                  project.status === 'in-progress' 
                                    ? 'bg-surface-container-high text-outline/30 cursor-not-allowed' 
                                    : 'bg-surface-container-high text-primary hover:bg-primary hover:text-white'
                                }`}
                              >
                                <ExternalLink size={18} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* New Applicants Section for UMKM */}
            {role === 'umkm' && applications.length > 0 && (
              <div className="mt-12 space-y-6">
                <h2 className="text-2xl font-bold text-on-surface flex items-center gap-3">
                  {t('dashboard.new_applicants')}
                  <span className="px-2 py-0.5 bg-red-500 text-white text-[10px] rounded-full">{applications.length}</span>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {applications.map((app) => (
                    <motion.div 
                      key={app.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-surface-container-lowest p-6 rounded-[2rem] border border-black/5 dark:border-white/5 shadow-sm hover:shadow-md transition-all"
                    >
                      <div className="flex items-center gap-4 mb-6">
                        <img 
                          src={app.designerPhoto || "https://i.pravatar.cc/100?img=10"} 
                          className="w-14 h-14 rounded-2xl object-cover shadow-sm bg-white"
                          alt={app.designerName}
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <h4 className="font-bold text-on-surface">{app.designerName}</h4>
                          <p className="text-xs text-primary font-bold uppercase tracking-widest">{app.projectTitle}</p>
                        </div>
                      </div>
                      <p className="text-sm text-outline mb-4 line-clamp-3 italic">"{app.coverLetter}"</p>
                      
                      {app.portfolioUrl && (
                        <div className="mb-6">
                          <a 
                            href={app.portfolioUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-xs font-bold text-primary hover:underline bg-primary/5 p-3 rounded-xl w-fit"
                          >
                            <ExternalLink size={14} />
                            Lihat Portofolio
                          </a>
                        </div>
                      )}

                      <div className="flex gap-3">
                        <button 
                          onClick={() => handleAcceptApplication(app)}
                          className="flex-1 py-3 bg-primary text-white rounded-xl font-bold text-xs hover:opacity-90 transition-all"
                        >
                          Terima
                        </button>
                        <button 
                          onClick={() => handleRejectApplication(app)}
                          className="flex-1 py-3 bg-surface-container-high text-outline rounded-xl font-bold text-xs hover:bg-red-50 hover:text-red-500 transition-all"
                        >
                          Tolak
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-on-surface">Top Designers</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
              {topDesigners.length === 0 ? (
                <div className="p-10 text-center bg-surface-container-lowest rounded-3xl border border-dashed border-black/5">
                  <p className="text-outline text-sm">Mencari desainer terbaik...</p>
                </div>
              ) : (
                topDesigners.map((designer, idx) => (
                  <motion.div 
                    key={designer.id}
                    whileHover={{ y: -5 }}
                    className="bg-surface-container-lowest p-6 rounded-3xl shadow-sm border border-transparent hover:border-primary/20 transition-all group"
                  >
                    <div className="relative mb-6">
                      <img className="w-full h-40 object-cover rounded-2xl shadow-inner" src={designer.portfolioCover || `https://picsum.photos/seed/${designer.id}/400/200`} alt="Portfolio" referrerPolicy="no-referrer" />
                      <div className="absolute -bottom-4 right-6 w-14 h-14 rounded-full border-4 border-white overflow-hidden">
                        <img className="w-full h-full object-cover" src={designer.photoURL || `https://i.pravatar.cc/150?u=${designer.id}`} alt={designer.displayName} referrerPolicy="no-referrer" />
                      </div>
                      <span className={`absolute top-4 left-4 px-3 py-1 text-[10px] font-bold uppercase rounded-lg shadow-sm ${
                        designer.rating >= 4.8 ? 'bg-tertiary-fixed text-on-tertiary-fixed' : 'bg-primary text-white'
                      }`}>
                        {designer.rating >= 4.8 ? 'Trending' : 'Verified'}
                      </span>
                    </div>
                    <h4 className="font-bold text-lg text-on-surface leading-tight">{designer.displayName}</h4>
                    <p className="text-sm text-outline mb-4">{designer.specialization || 'Creative Designer'}</p>
                    <div className="flex flex-wrap gap-2 mb-6">
                      {(designer.skills || ['LOGO', 'BRANDING']).slice(0, 2).map((tag: string) => (
                        <span key={tag} className="px-2 py-1 bg-surface-container-high text-outline text-[10px] font-bold rounded uppercase">{tag}</span>
                      ))}
                    </div>
                    <button 
                      onClick={() => onNavigate({ view: 'profile', userId: designer.id })}
                      className="w-full py-3 bg-surface-container-low text-primary font-bold rounded-xl transition-all hover:bg-primary hover:text-white"
                    >
                      View Profile
                    </button>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>

        <section className="mt-16 p-6 md:p-8 bg-surface-container-high rounded-2xl flex flex-col md:flex-row items-center justify-between overflow-hidden relative gap-8">
          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-6 md:gap-8 text-center sm:text-left">
            <div className="flex -space-x-4">
              <img className="w-12 h-12 md:w-16 md:h-16 rounded-full border-4 border-surface-container-high" src="https://i.pravatar.cc/150?u=1" alt="User" referrerPolicy="no-referrer" />
              <div className="w-12 h-12 md:w-16 md:h-16 rounded-full border-4 border-surface-container-high bg-tertiary-fixed flex items-center justify-center">
                <Bolt className="text-on-tertiary-fixed" size={24} />
              </div>
              <img className="w-12 h-12 md:w-16 md:h-16 rounded-full border-4 border-surface-container-high" src="https://i.pravatar.cc/150?u=2" alt="Designer" referrerPolicy="no-referrer" />
            </div>
            <div>
              <h3 className="text-lg md:text-xl font-bold text-on-surface flex items-center justify-center sm:justify-start gap-3">
                Digital Atelier Collaboration
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-tertiary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-tertiary"></span>
                </span>
              </h3>
              <p className="text-sm md:text-base text-outline">Kelola project Anda dengan mudah melalui workspace terintegrasi.</p>
            </div>
          </div>
          <button 
            onClick={() => onNavigate('marketplace')}
            className="relative z-10 w-full md:w-auto px-6 py-3 bg-white/50 dark:bg-white/10 backdrop-blur-md border border-white/50 dark:border-white/10 rounded-xl font-bold text-on-surface hover:bg-white/80 dark:hover:bg-white/20 transition-all"
          >
            Browse Projects
          </button>
          <div className="absolute right-0 top-0 w-64 h-64 bg-tertiary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        </section>
      </main>
    </div>
  );
}
