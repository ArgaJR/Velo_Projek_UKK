import { 
  Search, 
  Filter, 
  Star,
  MapPin,
  ArrowRight,
  ChevronDown,
  X,
  Palette,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useUser } from '../App';
import { useSettings } from '../contexts/SettingsContext';
import Sidebar from './Sidebar';

interface DesignerMarketplaceProps {
  onNavigate: (view: any, userId?: string) => void;
}

export default function DesignerMarketplace({ onNavigate }: DesignerMarketplaceProps) {
  const { user } = useUser();
  const { t } = useSettings();
  const [designers, setDesigners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    const q = query(collection(db, 'users'), where('role', '==', 'designer'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const designersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setDesigners(designersData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching designers:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredDesigners = designers.filter(designer => {
    const matchesSearch = designer.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         designer.bio?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || designer.specialization === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = [
    { id: 'All', label: t('marketplace.all_categories') },
    { id: 'Logo Design', label: t('marketplace.logo_design') },
    { id: 'Banner', label: t('marketplace.banner') },
    { id: 'Packaging', label: t('marketplace.packaging') },
    { id: 'UI/UX Design', label: t('marketplace.ui_ux_design') },
    { id: 'Illustration', label: t('marketplace.illustration') }
  ];

  return (
    <div className="flex min-h-screen bg-surface transition-colors duration-300">
      <Sidebar activeTab="designer-marketplace" onNavigate={onNavigate} />
      
      <main className="flex-1 lg:ml-72 p-4 md:p-12 pb-24 lg:pb-12 w-full">
        <header className="mb-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
            <div className="max-w-2xl">
              <h1 className="text-3xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-4">{t('marketplace.find_partner_title')}</h1>
              <p className="text-lg md:text-xl text-outline leading-relaxed">
                {t('marketplace.find_partner_subtitle')}
              </p>
            </div>
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="relative flex-1 md:w-80">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-outline" size={20} />
                <input 
                  type="text"
                  placeholder={t('marketplace.search_placeholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-surface-container-high dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary/20 font-medium text-on-surface"
                />
              </div>
            </div>
          </div>
        </header>

        <div className="flex flex-col lg:flex-row gap-12">
          <aside className="w-full lg:w-72 flex-shrink-0">
            <div className="bg-surface-container-low dark:bg-surface-container-lowest p-8 rounded-3xl sticky top-12 transition-colors duration-300 border border-black/5 dark:border-white/5">
              <h3 className="text-xl font-bold mb-8 text-primary flex items-center gap-2">
                <Filter size={20} />
                {t('marketplace.filter')}
              </h3>
              
              <div className="space-y-8">
                <div>
                  <label className="block text-sm font-bold uppercase tracking-wider text-outline mb-4">{t('marketplace.specialization')}</label>
                  <div className="space-y-3">
                    {categories.map(cat => (
                      <label key={cat.id} className="flex items-center gap-3 cursor-pointer group">
                        <input 
                          type="radio" 
                          name="category"
                          checked={selectedCategory === cat.id}
                          onChange={() => setSelectedCategory(cat.id)}
                          className="w-5 h-5 rounded-full border-none bg-surface-container-lowest dark:bg-white/10 text-primary focus:ring-primary" 
                        />
                        <span className={`font-medium transition-colors ${selectedCategory === cat.id ? 'text-primary' : 'text-on-surface group-hover:text-primary'}`}>
                          {cat.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-6 border-t border-outline/10">
                  <div className="bg-primary/5 p-4 rounded-2xl">
                    <p className="text-xs font-bold text-primary uppercase tracking-widest mb-2">{t('marketplace.pro_tip_title')}</p>
                    <p className="text-xs text-outline leading-relaxed">
                      {t('marketplace.pro_tip_desc')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <div className="flex-1">
            {loading ? (
              <div className="flex justify-center py-20">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredDesigners.length === 0 ? (
              <div className="text-center py-20 bg-surface-container-low dark:bg-surface-container-lowest rounded-[2.5rem] border-2 border-dashed border-outline/10 transition-colors duration-300">
                <div className="w-20 h-20 bg-surface-container-high dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 text-outline">
                  <Search size={40} />
                </div>
                <h3 className="text-xl font-bold text-on-surface mb-2">{t('marketplace.no_designers')}</h3>
                <p className="text-outline">{t('marketplace.no_designers_desc')}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {filteredDesigners.map((designer) => (
                  <motion.div 
                    key={designer.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -8 }}
                    className="bg-surface-container-lowest rounded-[2.5rem] overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group border border-black/5 dark:border-white/5 hover:border-primary/10"
                  >
                    <div className="relative aspect-video overflow-hidden">
                      <img 
                        src={designer.portfolioCover || `https://picsum.photos/seed/${designer.id}/800/400`} 
                        alt="Portfolio Cover" 
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                      <div className="absolute bottom-4 left-6 flex items-center gap-2">
                        <span className="px-3 py-1 bg-white/20 backdrop-blur-md border border-white/30 rounded-full text-[10px] font-bold text-white uppercase tracking-widest">
                          {designer.specialization || 'Creative Designer'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="p-8 relative">
                      <div className="absolute -top-12 right-8 w-20 h-20 rounded-3xl border-4 border-surface-container-lowest overflow-hidden shadow-lg bg-surface-container-lowest transition-colors duration-300">
                        <img 
                          src={designer.photoURL || `https://i.pravatar.cc/150?u=${designer.id}`} 
                          alt={designer.displayName} 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      <div className="mb-6">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-xl font-extrabold text-on-surface">{designer.displayName}</h4>
                          {designer.verified && <CheckCircle2 size={18} className="text-primary" />}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-outline font-medium">
                          <MapPin size={14} />
                          <span>{designer.location || 'Indonesia'}</span>
                        </div>
                      </div>

                      <p className="text-sm text-outline leading-relaxed mb-6 line-clamp-2">
                        {designer.bio || t('marketplace.default_bio')}
                      </p>

                      <div className="flex items-center justify-between pt-6 border-t border-outline/10">
                        <div className="flex items-center gap-1 text-primary">
                          <Star size={16} fill="currentColor" />
                          <span className="font-bold">{designer.rating || '4.9'}</span>
                          <span className="text-xs text-outline font-medium">({designer.reviewsCount || '24'} {t('marketplace.reviews')})</span>
                        </div>
                        <button 
                          onClick={() => onNavigate('profile', designer.id)}
                          className="flex items-center gap-2 text-primary font-bold hover:gap-3 transition-all"
                        >
                          {t('marketplace.view_profile')} <ArrowRight size={18} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
