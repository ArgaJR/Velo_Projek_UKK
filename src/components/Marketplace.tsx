import { 
  Search, 
  Filter, 
  Clock, 
  ArrowRight,
  ChevronDown,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp, doc, getDoc, where } from 'firebase/firestore';
import { useUser } from '../App';
import { useSettings } from '../contexts/SettingsContext';

interface MarketplaceProps {
  onNavigate: (view: any) => void;
}

export default function Marketplace({ onNavigate }: MarketplaceProps) {
  const { user, role, login } = useUser();
  const { t } = useSettings();
  const [projects, setProjects] = useState<any[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState<string | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter states
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [budgetRange, setBudgetRange] = useState(10000000);
  const [deadlineFilter, setDeadlineFilter] = useState(t('marketplace.all_time'));

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const q = query(
      collection(db, 'projects'), 
      where('status', '==', 'open'),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projectsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setProjects(projectsData);
      setFilteredProjects(projectsData);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  const applyFilters = () => {
    let filtered = [...projects];

    if (selectedCategories.length > 0) {
      filtered = filtered.filter(p => selectedCategories.includes(p.category));
    }

    // Budget filtering (assuming budget is string like "Rp 2.000.000")
    // This is tricky with string budgets, but let's try a simple numeric conversion
    filtered = filtered.filter(p => {
      const numericBudget = parseInt(p.budget.replace(/[^0-9]/g, '')) || 0;
      return numericBudget <= budgetRange;
    });

    if (deadlineFilter !== t('marketplace.all_time')) {
      const now = new Date();
      const oneWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const twoWeeks = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

      filtered = filtered.filter(p => {
        if (!p.deadline) return false;
        const deadline = new Date(p.deadline.seconds * 1000);
        if (deadlineFilter === t('marketplace.less_than_week')) {
          return deadline <= oneWeek;
        } else if (deadlineFilter === t('marketplace.one_to_two_weeks')) {
          return deadline > oneWeek && deadline <= twoWeeks;
        }
        return true;
      });
    }

    setFilteredProjects(filtered);
  };

  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleApply = async (projectId: string) => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    if (role !== 'designer') {
      alert(t('marketplace.designer_only'));
      return;
    }
    setApplying(projectId);
  };

  const submitApplication = async () => {
    if (!applying || !user) return;
    setIsSubmitting(true);
    
    try {
      const projectDoc = await getDoc(doc(db, 'projects', applying));
      if (!projectDoc.exists()) throw new Error('Project not found');
      const projectData = projectDoc.data();

      await addDoc(collection(db, 'applications'), {
        projectId: applying,
        projectTitle: projectData.title,
        ownerId: projectData.ownerId,
        designerId: user.uid,
        designerName: user.displayName,
        designerPhoto: user.photoURL,
        coverLetter,
        portfolioUrl,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      
      // Create a notification for the owner
      await addDoc(collection(db, 'notifications'), {
        userId: projectData.ownerId,
        title: t('marketplace.new_application'),
        message: t('marketplace.new_application_msg')
          .replace('{name}', user.displayName || '')
          .replace('{title}', projectData.title),
        type: 'application',
        read: false,
        createdAt: serverTimestamp()
      });
      
      alert(t('marketplace.application_success'));
      setApplying(null);
      setCoverLetter('');
      setPortfolioUrl('');
    } catch (error) {
      console.error('Error applying:', error);
      alert(t('marketplace.application_error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-surface min-h-screen">
      <AnimatePresence>
        {applying && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-surface-container-lowest rounded-3xl p-8 max-w-lg w-full shadow-2xl transition-colors duration-300"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-primary">{t('marketplace.apply_project') || 'Lamar Project'}</h2>
                <button onClick={() => setApplying(null)} className="text-slate-400 hover:text-red-500">
                  <X size={24} />
                </button>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-outline mb-2">{t('marketplace.cover_letter')}</label>
                  <textarea 
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    className="w-full bg-surface-container-high dark:bg-white/5 border-none rounded-xl p-4 text-sm focus:ring-2 focus:ring-primary/20 h-32 text-on-surface"
                    placeholder={t('marketplace.cover_letter_placeholder')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-outline mb-2">{t('marketplace.portfolio_link')}</label>
                  <input 
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    className="w-full bg-surface-container-high dark:bg-white/5 border-none rounded-xl p-4 text-sm focus:ring-2 focus:ring-primary/20 text-on-surface"
                    placeholder={t('marketplace.portfolio_link_placeholder')}
                  />
                </div>
                <button 
                  onClick={submitApplication}
                  disabled={isSubmitting}
                  className="w-full py-4 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    t('marketplace.send_application')
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <nav className="fixed top-0 w-full z-50 bg-surface-container-lowest/80 backdrop-blur-xl shadow-sm h-20 flex items-center transition-colors duration-300">
        <div className="flex justify-between items-center px-8 w-full max-w-screen-2xl mx-auto">
          <div className="flex items-center gap-12">
            <img 
              src="/logo/logonow.svg" 
              alt="Velo Logo" 
              className="h-8 w-auto cursor-pointer" 
              onClick={() => onNavigate('landing')} 
            />
            <div className="hidden md:flex items-center gap-8">
              <button className="text-primary border-b-2 border-primary pb-1 font-semibold">{t('nav.marketplace')}</button>
              <button className="text-outline hover:text-primary transition-all" onClick={() => onNavigate('how-it-works')}>{t('nav.how_it_works')}</button>
            </div>
          </div>
          <div className="flex items-center gap-6">
            {user ? (
              <button 
                onClick={() => onNavigate('dashboard')}
                className="bg-primary text-white px-6 py-2.5 rounded-xl font-bold transition-all hover:opacity-90 shadow-md"
              >
                {t('nav.dashboard')}
              </button>
            ) : (
              <>
                <button onClick={() => onNavigate('auth')} className="text-outline font-medium hover:opacity-80">{t('settings.login')}</button>
                <button 
                  onClick={() => onNavigate('auth')}
                  className="bg-primary text-white px-6 py-2.5 rounded-xl font-bold transition-all hover:opacity-90 shadow-md"
                >
                  {t('marketplace.join_velo')}
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="pt-28 pb-16 px-4 md:px-8 max-w-screen-2xl mx-auto">
        <header className="mb-12">
          <h1 className="text-3xl md:text-6xl font-bold text-primary tracking-tight leading-tight max-w-3xl mb-4">
            {t('marketplace.title')}
          </h1>
          <p className="text-base md:text-lg text-outline max-w-xl leading-relaxed">
            {t('marketplace.subtitle')}
          </p>
        </header>

        <div className="flex flex-col lg:flex-row gap-8 md:gap-12">
          <aside className="w-full lg:w-72 flex-shrink-0">
            <div className="bg-surface-container-low dark:bg-surface-container-lowest p-6 md:p-8 rounded-xl lg:sticky lg:top-28 transition-colors duration-300">
              <h3 className="text-xl font-bold mb-6 md:mb-8 text-primary">{t('marketplace.filter_title')}</h3>
              <div className="space-y-6 md:space-y-8">
                <div>
                  <label className="block text-sm font-bold uppercase tracking-wider text-outline mb-4">{t('marketplace.category')}</label>
                  <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
                    {['Logo Design', 'Packaging', 'Social Media', 'Banner', 'Web Design'].map(cat => (
                      <label key={cat} className="flex items-center gap-3 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={selectedCategories.includes(cat)}
                          onChange={() => toggleCategory(cat)}
                          className="w-5 h-5 rounded border-none bg-surface-container-lowest text-primary focus:ring-primary" 
                        />
                        <span className="text-on-surface group-hover:text-primary transition-colors text-sm md:text-base">{cat}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold uppercase tracking-wider text-outline mb-4">{t('marketplace.budget')}: Rp {budgetRange.toLocaleString()}</label>
                  <div className="space-y-2">
                    <input 
                      type="range" 
                      min="500000"
                      max="20000000"
                      step="500000"
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(parseInt(e.target.value))}
                      className="w-full accent-primary bg-surface-container-lowest h-1.5 rounded-full appearance-none" 
                    />
                    <div className="flex justify-between text-xs font-semibold text-outline">
                      <span>Rp 500rb</span>
                      <span>Rp 20jt+</span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold uppercase tracking-wider text-outline mb-4">{t('marketplace.deadline')}</label>
                  <div className="relative">
                    <select 
                      value={deadlineFilter}
                      onChange={(e) => setDeadlineFilter(e.target.value)}
                      className="w-full bg-surface-container-lowest dark:bg-white/5 border-none rounded-lg p-3 text-on-surface focus:ring-2 focus:ring-primary appearance-none text-sm md:text-base"
                    >
                      <option>{t('marketplace.all_time')}</option>
                      <option>{t('marketplace.less_than_week')}</option>
                      <option>{t('marketplace.one_to_two_weeks')}</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none" size={18} />
                  </div>
                </div>
                <button 
                  onClick={applyFilters}
                  className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:opacity-90 transition-all active:scale-95"
                >
                  {t('marketplace.apply_filter')}
                </button>
              </div>
            </div>
          </aside>

          <div className="flex-1">
            {loading ? (
              <div className="flex justify-center py-20">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-20 bg-surface-container-lowest rounded-3xl border-2 border-dashed border-black/5 dark:border-white/5 transition-colors duration-300">
                <p className="text-outline font-medium">{t('marketplace.no_projects') || 'Belum ada project yang sesuai filter.'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredProjects.map((project) => (
                  <motion.div 
                    key={project.id}
                    whileHover={{ y: -4 }}
                    className={`group p-6 md:p-8 rounded-xl transition-all duration-300 relative overflow-hidden ${
                      project.urgent ? 'bg-primary text-white' : 'bg-surface-container-lowest hover:shadow-xl border border-black/5 dark:border-white/5'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-3 py-1 text-[10px] md:text-xs font-bold rounded-full w-fit ${
                            project.urgent ? 'bg-white/20 text-white' : 'bg-tertiary-fixed/30 text-tertiary'
                          }`}>
                            {project.category}
                          </span>
                          {project.urgent && (
                            <span className="px-3 py-1 text-[10px] md:text-xs font-bold rounded-full bg-red-500 text-white animate-pulse">
                              URGENT
                            </span>
                          )}
                        </div>
                        <span className={`text-[10px] font-bold ${project.urgent ? 'text-white/80' : 'text-outline'}`}>
                          {t('marketplace.by')}: {project.ownerName || 'UMKM Owner'}
                        </span>
                      </div>
                      <span className={`text-[10px] md:text-xs font-bold ${project.urgent ? 'text-white/60' : 'text-slate-400'}`}>
                        #{project.id.slice(0, 8)}
                      </span>
                    </div>
                    <h3 className={`text-xl md:text-2xl font-bold mb-3 ${project.urgent ? 'text-white' : 'text-on-surface group-hover:text-primary transition-colors'}`}>
                      {project.title}
                    </h3>
                    <p className={`text-sm md:text-base leading-relaxed mb-8 line-clamp-2 ${project.urgent ? 'text-white/80' : 'text-outline'}`}>
                      {project.description}
                    </p>
                    <div className="grid grid-cols-2 gap-4 mb-8">
                      <div className={`p-3 rounded-lg ${project.urgent ? 'bg-white/10' : 'bg-surface-container-low'}`}>
                        <span className={`block text-[10px] font-bold uppercase tracking-tighter ${project.urgent ? 'text-white/60' : 'text-slate-500'}`}>Budget</span>
                        <span className={`font-bold text-sm md:text-base ${project.urgent ? 'text-white' : 'text-primary'}`}>{project.budget}</span>
                      </div>
                      <div className={`p-3 rounded-lg ${project.urgent ? 'bg-white/10' : 'bg-surface-container-low'}`}>
                        <span className={`block text-[10px] font-bold uppercase tracking-tighter ${project.urgent ? 'text-white/60' : 'text-slate-500'}`}>Status</span>
                        <span className="font-bold uppercase tracking-widest text-[10px]">{project.status}</span>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className={`flex items-center gap-2 font-semibold text-xs md:text-sm ${
                        project.urgent ? 'text-white' : 'text-outline'
                      }`}>
                        <Clock size={16} />
                        <span>{project.deadline ? new Date(project.deadline.seconds * 1000).toLocaleDateString() : t('marketplace.no_deadline')}</span>
                      </div>
                      {role !== 'umkm' && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleApply(project.id);
                          }}
                          className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-bold transition-all relative z-10 ${
                            project.urgent ? 'bg-white text-primary hover:bg-opacity-90' : 'bg-primary text-white hover:opacity-90'
                          }`}
                        >
                          {t('marketplace.apply_now') || 'Lamar Sekarang'}
                        </button>
                      )}
                    </div>
                    {project.urgent && (
                      <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-primary-container rounded-full blur-3xl opacity-50 z-0 pointer-events-none"></div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
            <div className="mt-16 text-center">
              <button className="w-full sm:w-auto px-10 py-4 border-2 border-primary text-primary font-bold rounded-xl hover:bg-primary hover:text-white transition-all duration-300">
                {t('marketplace.view_more')}
              </button>
              <p className="mt-4 text-sm text-outline font-medium">
                {t('marketplace.showing_projects').replace('{count}', projects.length.toString())}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
