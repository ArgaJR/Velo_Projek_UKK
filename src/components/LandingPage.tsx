import { 
  Bell, 
  ArrowRight, 
  CheckCircle2, 
  Zap, 
  ShieldCheck,
  Quote,
  Globe,
  Share2,
  Briefcase,
  X,
  UserSearch,
  MessageSquareText,
  Clock,
  Star,
  Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useUser } from '../App';
import { useSettings } from '../contexts/SettingsContext';
import React, { useState, useEffect } from 'react';
import { collection, query, where, limit, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

interface LandingPageProps {
  onNavigate: (view: any) => void;
}

export default function LandingPage({ onNavigate }: LandingPageProps) {
  const { user, login, role, setRole, isLoggingIn } = useUser();
  const { t } = useSettings();
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [realProjects, setRealProjects] = useState<any[]>([]);

  useEffect(() => {
    if (user && !role && !isLoggingIn) {
      setShowRoleModal(true);
    }
  }, [user, role, isLoggingIn]);

  const scrollToHowItWorks = () => {
    const element = document.getElementById('how-it-works-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleProtectedAction = (action: () => void) => {
    if (!user) {
      alert('Silakan login terlebih dahulu untuk mengakses fitur ini.');
      onNavigate('auth');
    } else {
      action();
    }
  };

  useEffect(() => {
    const q = query(
      collection(db, 'projects'), 
      where('status', '==', 'open'), 
      orderBy('createdAt', 'desc'), 
      limit(3)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projects = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRealProjects(projects);
    }, (error) => {
      console.error("Error fetching projects for landing page:", error);
    });
    return () => unsubscribe();
  }, []);

  const handleStart = async () => {
    if (!user) {
      onNavigate('auth');
    } else if (!role) {
      setShowRoleModal(true);
    } else {
      onNavigate('dashboard');
    }
  };

  const handleRoleSelect = async (selectedRole: 'umkm' | 'designer') => {
    await setRole(selectedRole);
    setShowRoleModal(false);
  };

  const valueProps = [
    { title: t('landing.value_prop1_title'), desc: t('landing.value_prop1_desc'), icon: Briefcase, color: 'primary' },
    { title: t('landing.value_prop2_title'), desc: t('landing.value_prop2_desc'), icon: Zap, color: 'secondary' },
    { title: t('landing.value_prop3_title'), desc: t('landing.value_prop3_desc'), icon: CheckCircle2, color: 'tertiary' },
  ];

  const umkmSteps = [
    { id: '01', title: t('landing.how_it_works_step1_title'), desc: t('landing.how_it_works_step1_desc') },
    { id: '02', title: t('landing.how_it_works_step2_title'), desc: t('landing.how_it_works_step2_desc') },
    { id: '03', title: 'Done!', desc: 'Terima file desain final dengan hak milik penuh dan siap untuk meningkatkan bisnis Anda.' },
  ];

  const designerSteps = [
    { id: '01', title: 'Browse Briefs', desc: 'Temukan proyek menarik dari berbagai UMKM yang sesuai dengan gaya desain Anda.' },
    { id: '02', title: 'Apply & Pitch', desc: 'Kirimkan proposal terbaik Anda dan mulai bangun koneksi profesional dengan pelaku usaha.' },
    { id: '03', title: 'Create Magic', desc: 'Berkarya, kirimkan hasil, dan kembangkan portofolio Anda sambil membantu ekonomi lokal.' },
  ];

  const mockProjects = [
    { 
      id: 1, 
      title: 'Kopi Nusantara - Rebranding', 
      category: 'LOGO & PACKAGING', 
      price: 'Rp 5.500.000', 
      applicants: 7, 
      image: 'https://picsum.photos/seed/coffee/800/600',
      description: 'Mencari identitas visual modern namun tetap mempertahankan nuansa lokal tradisional.'
    },
    { 
      id: 2, 
      title: 'Terra Organic', 
      category: 'SOCIAL MEDIA KIT', 
      price: 'Rp 2.200.000', 
      applicants: 4, 
      image: 'https://picsum.photos/seed/organic/800/600' 
    },
    { 
      id: 3, 
      title: 'Mora Apparels', 
      category: 'UI/UX WEBSITE DESIGN', 
      price: 'Rp 8.900.000', 
      applicants: 12, 
      image: 'https://picsum.photos/seed/fashion/800/600' 
    },
  ];

  return (
    <div className="bg-[#F8F9FA]">
      {/* Role Selection Modal */}
      {showRoleModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
          >
            <h2 className="text-2xl font-bold text-[#005F6B] mb-2">{t('landing.welcome_title')}</h2>
            <p className="text-slate-500 mb-8">{t('landing.welcome_subtitle')}</p>
            
            <div className="grid grid-cols-1 gap-4">
              <button 
                onClick={() => handleRoleSelect('umkm')}
                className="flex items-center gap-4 p-6 rounded-2xl border-2 border-slate-100 hover:border-[#005F6B] hover:bg-[#005F6B]/5 transition-all text-left group"
              >
                <div className="h-12 w-12 rounded-xl bg-[#005F6B]/10 flex items-center justify-center text-[#005F6B] group-hover:bg-[#005F6B] group-hover:text-white transition-all">
                  <Briefcase size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">{t('landing.role_umkm_title')}</h4>
                  <p className="text-xs text-slate-500">{t('landing.role_umkm_desc')}</p>
                </div>
              </button>

              <button 
                onClick={() => handleRoleSelect('designer')}
                className="flex items-center gap-4 p-6 rounded-2xl border-2 border-slate-100 hover:border-[#005F6B] hover:bg-[#005F6B]/5 transition-all text-left group"
              >
                <div className="h-12 w-12 rounded-xl bg-[#F59E0B]/10 flex items-center justify-center text-[#F59E0B] group-hover:bg-[#F59E0B] group-hover:text-white transition-all">
                  <Zap size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">{t('landing.role_designer_title')}</h4>
                  <p className="text-xs text-slate-500">{t('landing.role_designer_desc')}</p>
                </div>
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md h-20 flex items-center border-b border-slate-100">
        <div className="flex justify-between items-center px-8 w-full max-w-screen-2xl mx-auto">
          <div className="flex items-center gap-12">
            <img 
              src="/logo/logonow.svg" 
              alt="Velo Logo" 
              className="h-8 w-auto cursor-pointer" 
              onClick={() => onNavigate('landing')} 
            />
            <div className="hidden md:flex items-center gap-8">
              <button onClick={() => handleProtectedAction(() => onNavigate('marketplace'))} className="text-slate-600 hover:text-[#005F6B] transition-all font-semibold text-sm">Marketplace</button>
              <button onClick={scrollToHowItWorks} className="text-slate-600 hover:text-[#005F6B] transition-all font-semibold text-sm">How It Works</button>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4">
              {user ? (
                <button 
                  onClick={() => onNavigate('dashboard')}
                  className="bg-[#005F6B] text-white px-6 py-2.5 rounded-xl font-bold transition-all hover:opacity-90 shadow-md text-sm"
                >
                  Dashboard
                </button>
              ) : (
                <>
                  <button onClick={() => onNavigate('auth')} className="text-slate-600 font-semibold hover:opacity-80 text-sm">Login</button>
                  <button 
                    onClick={handleStart}
                    className="bg-[#005F6B] text-white px-6 py-2.5 rounded-xl font-bold transition-all hover:opacity-90 shadow-md text-sm"
                  >
                    Join Velo
                  </button>
                </>
              )}
              {user && <Bell size={20} className="text-slate-400 cursor-pointer" />}
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-20">
        {/* Hero Section */}
        <section className="relative py-20 px-8 overflow-hidden">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              className="z-10"
            >
              <span className="inline-block bg-[#D4F15D] text-[#005F6B] px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest mb-8">
                ELEVATING LOCAL BRANDS
              </span>
              <h1 className="text-5xl md:text-7xl font-extrabold text-[#005F6B] leading-[1.1] mb-8 tracking-tight">
                Upgrade Brand<br />UMKM Anda,<br />Temukan<br />Desainer Terbaik
              </h1>
              <p className="text-lg text-slate-500 leading-relaxed mb-10 max-w-xl">
                Velo menghubungkan potensi kreatif desainer papan atas dengan usaha mikro, kecil, dan menengah untuk menciptakan identitas visual yang tak terlupakan.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={() => handleProtectedAction(() => onNavigate('designer-marketplace'))}
                  className="bg-[#005F6B] text-white px-10 py-4 rounded-xl font-bold text-lg shadow-xl shadow-[#005F6B]/20 transition-all hover:translate-y-[-2px]"
                >
                  Cari Desainer
                </button>
                <button 
                  onClick={() => handleProtectedAction(() => onNavigate('marketplace'))}
                  className="bg-[#F59E0B] text-white px-10 py-4 rounded-xl font-bold text-lg transition-all hover:bg-opacity-90"
                >
                  Mulai Jual Jasa
                </button>
              </div>
            </motion.div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative"
            >
              <div className="rounded-[2.5rem] overflow-hidden shadow-2xl relative z-10 aspect-[4/3] md:aspect-auto">
                <img 
                  alt="Creative Team" 
                  className="w-full h-full md:h-[600px] object-cover" 
                  src="/uploads/landingpagevelo.jpeg" 
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-2xl shadow-xl z-20 max-w-[240px] border border-slate-100">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">COLLABORATION PULSE</span>
                </div>
                <p className="text-xs font-semibold text-slate-900">124 Proyek sedang berlangsung saat ini.</p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Value Props */}
        <section className="py-24 px-8">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
            {valueProps.map((prop, idx) => (
              <div key={idx} className="bg-white p-12 rounded-[2rem] shadow-sm border border-slate-50">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-8 ${
                  prop.color === 'primary' ? 'bg-[#005F6B]/10 text-[#005F6B]' :
                  prop.color === 'secondary' ? 'bg-[#F59E0B]/10 text-[#F59E0B]' :
                  'bg-[#D4F15D] text-[#005F6B]'
                }`}>
                  <prop.icon size={28} />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-slate-900">{prop.title}</h3>
                <p className="text-slate-500 leading-relaxed">{prop.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* The Digital Atelier */}
        <section id="how-it-works-section" className="py-24 px-8 bg-white">
          <div className="max-w-7xl mx-auto text-center mb-20">
            <h2 className="text-5xl font-extrabold text-[#005F6B] mb-6">The Digital Atelier</h2>
            <p className="text-slate-500 text-lg">Proses kolaborasi yang dirancang untuk kemudahan dan kejelasan.</p>
          </div>
          
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* For UMKM */}
            <div className="bg-slate-50 rounded-[3rem] p-12 md:p-16 space-y-12">
              <span className="inline-block bg-[#005F6B] text-white px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest">FOR UMKM</span>
              {umkmSteps.map((step, idx) => (
                <div key={idx} className="flex gap-8 items-start group">
                  <span className="text-6xl font-black text-slate-200 group-hover:text-[#005F6B]/10 transition-colors">{step.id}</span>
                  <div>
                    <h4 className="text-2xl font-bold text-slate-900 mb-2">{step.title}</h4>
                    <p className="text-slate-500 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            
            {/* For Designers */}
            <div className="bg-slate-50 rounded-[3rem] p-12 md:p-16 space-y-12">
              <span className="inline-block bg-[#F59E0B] text-white px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest">FOR DESIGNERS</span>
              {designerSteps.map((step, idx) => (
                <div key={idx} className="flex gap-8 items-start group">
                  <span className="text-6xl font-black text-slate-200 group-hover:text-[#F59E0B]/10 transition-colors">{step.id}</span>
                  <div>
                    <h4 className="text-2xl font-bold text-slate-900 mb-2">{step.title}</h4>
                    <p className="text-slate-500 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Active Project Briefs */}
        <section className="py-16 md:py-24 px-4 md:px-8 bg-[#E9ECEF]">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-end mb-12 md:mb-16 gap-4">
            <div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#005F6B] mb-2 md:mb-4">Active Project Briefs</h2>
              <p className="text-slate-500 text-sm md:text-base">Kesempatan terbaru untuk para desainer di Velo.</p>
            </div>
            <button onClick={() => handleProtectedAction(() => onNavigate('marketplace'))} className="flex items-center gap-2 text-[#005F6B] font-bold hover:underline text-sm md:text-base">
              See All Marketplace <ArrowRight size={20} />
            </button>
          </div>

          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
            {(realProjects.length > 0 ? realProjects : mockProjects).slice(0, 3).map((project, idx) => {
              if (idx === 0) {
                return (
                  <div key={project.id} className="lg:col-span-2 relative group cursor-pointer overflow-hidden rounded-[2rem] md:rounded-[2.5rem] shadow-xl bg-white p-8 md:p-12 flex flex-col justify-center min-h-[400px]">
                    <span className="inline-block bg-[#D4F15D] text-[#005F6B] px-3 py-1 rounded-full text-[10px] font-bold mb-6 w-fit">{project.category || 'PROJECT'}</span>
                    <h3 className="text-3xl md:text-5xl font-bold text-[#005F6B] mb-6">{project.title}</h3>
                    <p className="text-slate-500 text-lg md:text-xl mb-8 max-w-2xl leading-relaxed">{project.description || 'Mencari partner kreatif untuk membantu mengembangkan identitas visual brand.'}</p>
                    <div className="flex flex-wrap items-center gap-6 text-[#005F6B] font-bold text-lg">
                      <span className="bg-[#005F6B]/5 px-4 py-2 rounded-xl">{project.budget ? `Rp ${Number(project.budget).toLocaleString('id-ID')}` : project.price}</span>
                      <span className="text-slate-300 hidden md:block">|</span>
                      <span className="flex items-center gap-2 text-slate-500"><Users size={20} /> {project.applicantsCount || project.applicants || 0} Pelamar</span>
                    </div>
                  </div>
                );
              }
              return null;
            })}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6 md:gap-8">
              {(realProjects.length > 0 ? realProjects : mockProjects).slice(1, 3).map((project) => (
                <div key={project.id} className="relative group cursor-pointer overflow-hidden rounded-[1.5rem] md:rounded-[2rem] shadow-lg bg-white p-6 md:p-8 flex flex-col justify-center min-h-[200px]">
                  <span className="inline-block bg-[#005F6B]/10 text-[#005F6B] px-2 py-0.5 rounded-full text-[8px] font-bold mb-4 w-fit">{project.category || 'PROJECT'}</span>
                  <h4 className="text-xl md:text-2xl font-bold text-[#005F6B] mb-3">{project.title}</h4>
                  <p className="text-[#F59E0B] font-bold text-base md:text-lg">{project.budget ? `Rp ${Number(project.budget).toLocaleString('id-ID')}` : project.price}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Success Stories & Stats */}
        <section className="py-16 md:py-24 px-4 md:px-8 bg-white">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 md:gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#005F6B] mb-8 md:mb-12">Kisah Sukses dari Komunitas Velo</h2>
              <div className="bg-white p-8 md:p-12 rounded-[2rem] md:rounded-[2.5rem] shadow-xl border-l-8 border-[#F59E0B] relative">
                <Quote className="absolute top-4 right-4 md:top-8 md:right-8 text-slate-100" size={48} md:size={64} />
                <p className="text-lg md:text-xl text-slate-600 italic leading-relaxed mb-8 relative z-10">
                  {t('landing.testimonial_text')}
                </p>
                <div className="flex items-center gap-4">
                  <img src="https://i.pravatar.cc/100?img=12" className="w-12 h-12 md:w-14 md:h-14 rounded-full object-cover" alt="" />
                  <div>
                    <h5 className="font-bold text-slate-900 text-sm md:text-base">{t('landing.testimonial_author')}</h5>
                    <p className="text-xs md:text-sm text-slate-500">{t('landing.testimonial_role')}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
              <div className="bg-[#1A1C1E] p-8 md:p-10 rounded-[1.5rem] md:rounded-[2rem] text-white flex flex-col justify-between h-48 md:h-64 relative overflow-hidden">
                <span className="text-6xl md:text-8xl font-black opacity-10 absolute -right-2 -bottom-2 md:-right-4 md:-bottom-4">1</span>
                <div className="relative z-10">
                  <h4 className="text-3xl md:text-4xl font-bold mb-2">1</h4>
                  <p className="text-[10px] md:text-xs text-white/60 font-medium uppercase tracking-widest leading-tight">Platform Kolaborasi Kreatif Terpercaya di Indonesia</p>
                </div>
              </div>
              <div className="bg-[#D4F15D] p-8 md:p-10 rounded-[1.5rem] md:rounded-[2rem] text-[#005F6B] flex flex-col justify-between h-48 md:h-64">
                <div>
                  <h4 className="text-3xl md:text-4xl font-bold mb-2">1.2k+</h4>
                  <p className="text-xs md:text-sm font-bold uppercase tracking-wider">{t('landing.stats_active_designers')}</p>
                </div>
              </div>
              <div className="bg-[#005F6B] p-8 md:p-10 rounded-[1.5rem] md:rounded-[2rem] text-white flex flex-col justify-between h-48 md:h-64">
                <div>
                  <h4 className="text-3xl md:text-4xl font-bold mb-2">95%</h4>
                  <p className="text-xs md:text-sm font-bold uppercase tracking-wider">{t('landing.stats_satisfaction')}</p>
                </div>
              </div>
              <div className="rounded-[1.5rem] md:rounded-[2rem] overflow-hidden h-48 md:h-64 hidden sm:block">
                <img src="https://picsum.photos/seed/tech/400/400" className="w-full h-full object-cover" alt="" />
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 md:py-24 px-4 md:px-8">
          <div className="max-w-7xl mx-auto bg-[#005F6B] rounded-[2rem] md:rounded-[3.5rem] p-8 md:p-24 text-center text-white relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-3xl md:text-6xl font-extrabold mb-6 md:mb-8 max-w-3xl mx-auto leading-tight">
                Siap Membawa Brand Anda ke Level Selanjutnya?
              </h2>
              <p className="text-base md:text-xl opacity-80 mb-8 md:mb-12 max-w-xl mx-auto font-medium">
                Bergabunglah dengan ribuan pengusaha dan desainer dalam ekosistem kreatif Digital Atelier.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4 md:gap-6">
                <button 
                  onClick={handleStart}
                  className="bg-white text-[#005F6B] px-8 md:px-10 py-4 md:py-5 rounded-xl md:rounded-2xl font-extrabold text-base md:text-lg transition-all hover:scale-105 shadow-2xl"
                >
                  Join the Velo Community
                </button>
                <button className="bg-transparent border-2 border-white/30 text-white px-8 md:px-10 py-4 md:py-5 rounded-xl md:rounded-2xl font-extrabold text-base md:text-lg transition-all hover:bg-white/10">
                  Pelajari Lebih Lanjut
                </button>
              </div>
            </div>
            <div className="absolute top-0 right-0 w-32 md:w-64 h-32 md:h-64 bg-white/10 rounded-full blur-[60px] md:blur-[100px] -translate-y-1/2 translate-x-1/2"></div>
            <div className="absolute bottom-0 left-0 w-40 md:w-80 h-40 md:h-80 bg-[#D4F15D]/20 rounded-full blur-[80px] md:blur-[120px] translate-y-1/2 -translate-x-1/2"></div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full py-20 px-8 border-t border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-16">
          <div>
            <span className="text-2xl font-bold text-[#005F6B] mb-8 block">Velo.</span>
            <p className="text-slate-500 leading-relaxed text-sm">
              Empowering Indonesia's UMKM through premium creative collaboration and digital excellence.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 mb-8">Marketplace</h4>
            <ul className="space-y-4 text-slate-500 text-sm">
              <li><button onClick={() => onNavigate('designer-marketplace')} className="hover:text-[#005F6B]">Cari Desainer</button></li>
              <li><button onClick={() => onNavigate('marketplace')} className="hover:text-[#005F6B]">Browse Proyek</button></li>
              <li><button className="hover:text-[#005F6B]">Success Stories</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 mb-8">Community</h4>
            <ul className="space-y-4 text-slate-500 text-sm">
              <li><button className="hover:text-[#005F6B]">Designer Guidelines</button></li>
              <li><button className="hover:text-[#005F6B]">Help Center</button></li>
              <li><button className="hover:text-[#005F6B]">About Velo</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 mb-8">Legal</h4>
            <ul className="space-y-4 text-slate-500 text-sm">
              <li><button className="hover:text-[#005F6B]">Privacy Policy</button></li>
              <li><button className="hover:text-[#005F6B]">Terms of Service</button></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-20 pt-10 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-slate-400 text-xs">© 2024 Velo. Built for the Digital Atelier.</p>
          <div className="flex gap-6 text-slate-400">
            <Globe size={18} className="cursor-pointer hover:text-[#005F6B]" />
            <Share2 size={18} className="cursor-pointer hover:text-[#005F6B]" />
          </div>
        </div>
      </footer>
    </div>
  );
}
