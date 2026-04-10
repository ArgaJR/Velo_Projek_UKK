import { 
  User, 
  MapPin, 
  Briefcase, 
  Globe, 
  Instagram, 
  Twitter, 
  Github, 
  Edit3, 
  Camera, 
  CheckCircle2, 
  Plus, 
  X,
  ChevronRight,
  ExternalLink,
  ArrowRight,
  Star
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect, useRef } from 'react';
import { useUser } from '../App';
import { useSettings } from '../contexts/SettingsContext';
import { db, auth } from '../firebase';
import { doc, getDoc, updateDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import Sidebar from './Sidebar';

interface ProfileProps {
  onNavigate: (view: any) => void;
  userId?: string | null;
}

export default function Profile({ onNavigate, userId }: ProfileProps) {
  const { user, role } = useUser();
  const { t } = useSettings();
  const [isEditing, setIsEditing] = useState(false);
  const [profileUser, setProfileUser] = useState<any>(null);
  const [activeProjects, setActiveProjects] = useState<any[]>([]);
  const [portfolio, setPortfolio] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Determine if we are viewing our own profile or someone else's
  const isOwnProfile = !userId || userId === user?.uid;
  const targetUserId = userId || user?.uid;

  const [formData, setFormData] = useState({
    displayName: '',
    bio: '',
    businessName: '',
    location: '',
    website: '',
    instagram: '',
    twitter: '',
    github: '',
    skills: [] as string[]
  });

  const [newSkill, setNewSkill] = useState('');

  useEffect(() => {
    if (!targetUserId) return;

    const fetchProfile = async () => {
      setLoading(true);
      try {
        const userDoc = await getDoc(doc(db, 'users', targetUserId));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setProfileUser(data);
          if (isOwnProfile) {
            setFormData({
              displayName: data.displayName || '',
              bio: data.bio || '',
              businessName: data.businessName || '',
              location: data.location || '',
              website: data.website || '',
              instagram: data.instagram || '',
              twitter: data.twitter || '',
              github: data.github || '',
              skills: data.skills || []
            });
          }
        } else {
          setLoading(false);
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
        setLoading(false);
      }
    };

    fetchProfile();
  }, [targetUserId, isOwnProfile]);

  useEffect(() => {
    if (!targetUserId || !profileUser?.role) {
      if (profileUser && !profileUser.role) setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'projects'), 
      where(profileUser.role === 'umkm' ? 'ownerId' : 'assignedDesignerId', '==', targetUserId)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projects = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setActiveProjects(projects.filter(p => p.status !== 'completed'));
      setPortfolio(projects.filter(p => p.status === 'completed'));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching profile projects:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [targetUserId, profileUser?.role]);

  const handleSave = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), formData);
      setProfileUser(prev => ({ ...prev, ...formData }));
      setIsEditing(false);
      alert(t('profile.save_success'));
    } catch (error) {
      console.error('Error updating profile:', error);
      alert(t('profile.save_error'));
    }
  };

  const handlePhotoUpload = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Check file size (limit to 1MB for base64 storage in Firestore)
    if (file.size > 1024 * 1024) {
      alert('Ukuran file terlalu besar. Maksimal 1MB.');
      return;
    }

    setIsUploading(true);
    try {
      // Convert to base64 for "persistent" storage in Firestore for this demo
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64Photo = reader.result as string;
        await updateDoc(doc(db, 'users', user.uid), { photoURL: base64Photo });
        setProfileUser(prev => ({ ...prev, photoURL: base64Photo }));
        alert(t('profile.photo_success'));
        setIsUploading(false);
      };
      reader.onerror = (error) => {
        console.error('Error reading file:', error);
        alert(t('profile.photo_error'));
        setIsUploading(false);
      };
    } catch (error) {
      console.error('Error uploading photo:', error);
      alert(t('profile.photo_error'));
      setIsUploading(false);
    }
  };

  const addSkill = () => {
    if (newSkill.trim() && !formData.skills.includes(newSkill.trim())) {
      setFormData(prev => ({
        ...prev,
        skills: [...prev.skills, newSkill.trim()]
      }));
      setNewSkill('');
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skillToRemove)
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-surface transition-colors duration-500">
      <Sidebar onNavigate={onNavigate} activeTab="profile" />
      
      <main className="flex-1 lg:ml-72 pb-20">
        {/* Modern Minimalist Profile Header */}
        <div className="relative pt-12 pb-24 px-4 md:px-12 bg-gradient-to-b from-primary/5 to-transparent">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center md:items-end gap-8">
            <div className="relative">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="relative group"
              >
                <img 
                  src={profileUser?.photoURL || "https://i.pravatar.cc/150?u=1"} 
                  className="w-40 h-40 md:w-48 md:h-48 rounded-[3rem] border-4 border-surface shadow-2xl object-cover bg-white ring-1 ring-black/5"
                  alt="Profile"
                  referrerPolicy="no-referrer"
                />
                {isOwnProfile && (
                  <>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      accept="image/*" 
                      onChange={handlePhotoUpload}
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="absolute -bottom-2 -right-2 p-4 bg-primary text-white rounded-2xl shadow-xl hover:scale-110 transition-all disabled:opacity-50"
                    >
                      {isUploading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <Camera size={20} />
                      )}
                    </button>
                  </>
                )}
              </motion.div>
            </div>

            <div className="flex-1 text-center md:text-left">
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
              >
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-3">
                  <span className="px-4 py-1.5 bg-primary/10 text-primary text-xs font-black uppercase tracking-widest rounded-full">
                    {profileUser?.role === 'umkm' ? t('profile.umkm_owner') : t('profile.creative_designer')}
                  </span>
                  {profileUser?.role === 'designer' && (
                    <div className="flex items-center gap-2 px-4 py-1.5 bg-yellow-500 text-white rounded-full text-xs font-black shadow-lg shadow-yellow-500/20">
                      <Star size={14} fill="currentColor" />
                      {profileUser?.rating || '0.0'}
                      <span className="opacity-60 ml-1 font-bold">({profileUser?.reviewsCount || 0} Reviews)</span>
                    </div>
                  )}
                  {profileUser?.verified && (
                    <span className="flex items-center gap-1 text-blue-500 font-bold text-xs uppercase tracking-widest">
                      <CheckCircle2 size={14} />
                      Verified
                    </span>
                  )}
                </div>
                <h1 className="text-4xl md:text-6xl font-black text-on-surface mb-4 tracking-tight">
                  {profileUser?.displayName}
                </h1>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-outline font-bold">
                  <div className="flex items-center gap-2">
                    <MapPin size={18} className="text-primary" />
                    {profileUser?.location || 'Indonesia'}
                  </div>
                  {profileUser?.role === 'umkm' && profileUser?.businessName && (
                    <div className="flex items-center gap-2">
                      <Briefcase size={18} className="text-secondary" />
                      {profileUser.businessName}
                    </div>
                  )}
                </div>
              </motion.div>
            </div>

            {isOwnProfile && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="flex gap-3"
              >
                <button 
                  onClick={() => setIsEditing(!isEditing)}
                  className={`px-8 py-4 rounded-2xl font-black transition-all flex items-center gap-3 shadow-lg ${
                    isEditing 
                    ? 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest' 
                    : 'bg-primary text-white hover:scale-105 shadow-primary/20'
                  }`}
                >
                  {isEditing ? <X size={20} /> : <Edit3 size={20} />}
                  {isEditing ? t('profile.cancel') : t('profile.edit')}
                </button>
              </motion.div>
            )}
          </div>
        </div>

        <div className="px-4 md:px-12 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Info & Socials (Bento Style) */}
          <div className="lg:col-span-4 space-y-8">
            <motion.section 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-surface-container-low p-8 rounded-[2.5rem] border border-outline/5 transition-all hover:shadow-xl hover:shadow-primary/5"
            >
              <h3 className="text-sm font-black text-primary mb-6 uppercase tracking-[0.2em] flex items-center gap-3">
                <User size={18} />
                {t('profile.bio')}
              </h3>
              {isEditing ? (
                <textarea 
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="w-full bg-surface-container-highest border-none rounded-2xl p-5 text-sm focus:ring-2 focus:ring-primary/20 h-40 text-on-surface font-medium leading-relaxed"
                  placeholder={t('profile.no_bio')}
                />
              ) : (
                <p className="text-on-surface/80 leading-relaxed font-medium">
                  {profileUser?.bio || t('profile.no_bio')}
                </p>
              )}
            </motion.section>

            <motion.section 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-surface-container-low p-8 rounded-[2.5rem] border border-outline/5 transition-all hover:shadow-xl hover:shadow-secondary/5"
            >
              <h3 className="text-sm font-black text-secondary mb-6 uppercase tracking-[0.2em]">{t('profile.socials')}</h3>
              <div className="space-y-4">
                {[
                  { icon: Globe, key: 'website', placeholder: t('profile.website_placeholder'), color: 'text-blue-500' },
                  { icon: Instagram, key: 'instagram', placeholder: t('profile.instagram_placeholder'), color: 'text-pink-500' },
                  { icon: Twitter, key: 'twitter', placeholder: t('profile.twitter_placeholder'), color: 'text-sky-500' },
                  { icon: Github, key: 'github', placeholder: t('profile.github_placeholder'), color: 'text-slate-900 dark:text-white' }
                ].map((social) => (
                  <div key={social.key} className="flex items-center gap-4 group">
                    <div className={`w-12 h-12 rounded-2xl bg-surface-container-highest flex items-center justify-center ${social.color} transition-transform group-hover:scale-110`}>
                      <social.icon size={20} />
                    </div>
                    {isEditing ? (
                      <input 
                        type="text"
                        value={(formData as any)[social.key]}
                        onChange={(e) => setFormData({ ...formData, [social.key]: e.target.value })}
                        className="flex-1 bg-surface-container-highest border-none rounded-xl p-3 text-sm text-on-surface font-bold"
                        placeholder={social.placeholder}
                      />
                    ) : (
                      <span className="text-sm font-bold text-on-surface truncate">
                        {(profileUser as any)?.[social.key] || '-'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </motion.section>

            {profileUser?.role === 'designer' && (
              <motion.section 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-surface-container-low p-8 rounded-[2.5rem] border border-outline/5"
              >
                <h3 className="text-sm font-black text-primary mb-6 uppercase tracking-[0.2em]">{t('profile.skills')}</h3>
                <div className="flex flex-wrap gap-2 mb-6">
                  {(isEditing ? formData.skills : profileUser?.skills || []).map((skill: string) => (
                    <span key={skill} className="px-4 py-2 bg-primary/5 text-primary rounded-xl text-xs font-black flex items-center gap-2 border border-primary/10">
                      {skill}
                      {isEditing && (
                        <button onClick={() => removeSkill(skill)} className="hover:text-red-500 transition-colors">
                          <X size={14} />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                {isEditing && (
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && addSkill()}
                      className="flex-1 bg-surface-container-highest border-none rounded-xl p-3 text-sm text-on-surface font-bold"
                      placeholder={t('profile.add_skill_prompt')}
                    />
                    <button 
                      onClick={addSkill}
                      className="p-3 bg-primary text-white rounded-xl hover:opacity-90 shadow-lg shadow-primary/20"
                    >
                      <Plus size={20} />
                    </button>
                  </div>
                )}
              </motion.section>
            )}
          </div>

          {/* Right Column: Projects & Portfolio */}
          <div className="lg:col-span-8 space-y-8">
            {isEditing && (
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-primary p-8 rounded-[2.5rem] flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl shadow-primary/20"
              >
                <div className="text-white">
                  <h4 className="text-xl font-black mb-1">{t('profile.edit_mode_active')}</h4>
                  <p className="text-white/80 font-medium">{t('profile.edit_mode_desc')}</p>
                </div>
                <button 
                  onClick={handleSave}
                  className="w-full md:w-auto px-12 py-4 bg-white text-primary rounded-2xl font-black shadow-xl hover:scale-105 transition-all"
                >
                  {t('profile.save')}
                </button>
              </motion.div>
            )}

            <section className="bg-surface-container-low p-8 md:p-12 rounded-[3rem] border border-outline/5">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
                <div>
                  <h3 className="text-3xl font-black text-on-surface mb-2 tracking-tight">{t('profile.active_projects')}</h3>
                  <p className="text-outline font-bold text-sm uppercase tracking-widest">Pekerjaan yang sedang berjalan</p>
                </div>
                <span className="px-6 py-2 bg-surface-container-highest text-primary rounded-full text-sm font-black border border-primary/10">
                  {activeProjects.length} Project
                </span>
              </div>
              
              {activeProjects.length === 0 ? (
                <div className="text-center py-20 bg-surface-container-highest rounded-[2.5rem] border-2 border-dashed border-outline/10">
                  <div className="w-16 h-16 bg-surface-container-low rounded-2xl flex items-center justify-center mx-auto mb-4 text-outline/30">
                    <Briefcase size={32} />
                  </div>
                  <p className="text-outline font-black uppercase tracking-widest text-xs">{t('profile.no_projects')}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {activeProjects.map((project) => (
                    <motion.div 
                      key={project.id} 
                      whileHover={{ y: -5 }}
                      className="p-8 bg-surface-container-highest rounded-[2rem] border border-outline/5 group transition-all hover:shadow-2xl hover:shadow-primary/5"
                    >
                      <div className="flex justify-between items-start mb-6">
                        <span className="px-4 py-1.5 bg-primary/10 text-primary text-[10px] font-black rounded-full uppercase tracking-widest">
                          {project.category}
                        </span>
                        <div className="p-2 bg-surface-container-low rounded-xl text-outline group-hover:text-primary transition-colors">
                          <ChevronRight size={20} />
                        </div>
                      </div>
                      <h4 className="text-xl font-black text-on-surface mb-4 group-hover:text-primary transition-colors leading-tight">{project.title}</h4>
                      <div className="flex items-center gap-3 text-xs font-black uppercase tracking-widest text-outline">
                        <div className="w-2 h-2 rounded-full bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)] animate-pulse"></div>
                        {project.status}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-surface-container-low p-8 md:p-12 rounded-[3rem] border border-outline/5">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
                <div>
                  <h3 className="text-3xl font-black text-on-surface mb-2 tracking-tight">{t('profile.portfolio')}</h3>
                  <p className="text-outline font-bold text-sm uppercase tracking-widest">Karya terbaik yang telah diselesaikan</p>
                </div>
                <button className="px-6 py-2 bg-primary text-white rounded-full text-sm font-black flex items-center gap-2 hover:scale-105 transition-all shadow-lg shadow-primary/20">
                  {t('dashboard.view_all')}
                  <ArrowRight size={16} />
                </button>
              </div>

              {portfolio.length === 0 ? (
                <div className="text-center py-20 bg-surface-container-highest rounded-[2.5rem] border-2 border-dashed border-outline/10">
                  <div className="w-16 h-16 bg-surface-container-low rounded-2xl flex items-center justify-center mx-auto mb-4 text-outline/30">
                    <Camera size={32} />
                  </div>
                  <p className="text-outline font-black uppercase tracking-widest text-xs">{t('profile.no_portfolio')}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {portfolio.map((item) => (
                    <motion.div 
                      key={item.id} 
                      whileHover={{ y: -8 }}
                      className="group relative aspect-[4/3] rounded-[2.5rem] overflow-hidden bg-surface-container-highest shadow-lg"
                    >
                      <img 
                        src={item.finalAssetUrl || `https://picsum.photos/seed/${item.id}/800/600`}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        alt={item.title}
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-500 flex flex-col justify-end p-8">
                        <span className="w-fit px-3 py-1 bg-white/20 backdrop-blur-md text-white text-[10px] font-black rounded-full uppercase tracking-widest mb-3">
                          {item.category}
                        </span>
                        <h4 className="text-white font-black text-2xl mb-2 tracking-tight">{item.title}</h4>
                        <button className="w-fit px-6 py-3 bg-white text-primary rounded-2xl text-xs font-black flex items-center gap-3 hover:scale-105 transition-all shadow-xl">
                          <ExternalLink size={16} />
                          View Project
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
