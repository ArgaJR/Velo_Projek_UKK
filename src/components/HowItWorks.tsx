import { 
  Briefcase, 
  UserSearch, 
  MessageSquareText, 
  CheckCircle2, 
  ArrowRight,
  ChevronLeft,
  ShieldCheck,
  Zap,
  Globe,
  Users
} from 'lucide-react';
import { motion } from 'motion/react';

import { useSettings } from '../contexts/SettingsContext';

interface HowItWorksProps {
  onNavigate: (view: any) => void;
}

export default function HowItWorks({ onNavigate }: HowItWorksProps) {
  const { t } = useSettings();
  const steps = [
    {
      title: t('landing.how_it_works_step1_title'),
      desc: t('landing.how_it_works_step1_desc'),
      icon: Briefcase,
      color: 'bg-primary/10 text-primary'
    },
    {
      title: t('landing.how_it_works_step2_title'),
      desc: t('landing.how_it_works_step2_desc'),
      icon: UserSearch,
      color: 'bg-secondary/10 text-secondary'
    },
    {
      title: t('landing.how_it_works_step3_title'),
      desc: t('landing.how_it_works_step3_desc'),
      icon: MessageSquareText,
      color: 'bg-tertiary/10 text-tertiary'
    },
    {
      title: t('landing.how_it_works_step4_title'),
      desc: t('landing.how_it_works_step4_desc'),
      icon: CheckCircle2,
      color: 'bg-green-100 text-green-600'
    }
  ];

  const benefits = [
    { title: t('how_it_works.affordable'), desc: t('how_it_works.affordable_desc'), icon: ShieldCheck },
    { title: t('how_it_works.fast'), desc: t('how_it_works.fast_desc'), icon: Zap },
    { title: t('how_it_works.global'), desc: t('how_it_works.global_desc'), icon: Globe },
    { title: t('how_it_works.community'), desc: t('how_it_works.community_desc'), icon: Users },
  ];

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 dark:bg-surface-container-lowest/80 backdrop-blur-xl shadow-sm h-20 flex items-center">
        <div className="flex justify-between items-center px-4 md:px-8 w-full max-w-screen-2xl mx-auto">
          <div className="flex items-center gap-4 md:gap-12">
            <button 
              onClick={() => onNavigate('landing')}
              className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full transition-colors text-outline"
            >
              <ChevronLeft size={24} />
            </button>
            <img 
              src="/logo/logonow.svg" 
              alt="Velo Logo" 
              className="h-8 w-auto cursor-pointer" 
              onClick={() => onNavigate('landing')} 
            />
          </div>
          <button 
            onClick={() => onNavigate('auth')}
            className="bg-primary text-white px-4 md:px-6 py-2 rounded-xl font-bold text-sm md:text-base transition-all hover:opacity-90 shadow-md"
          >
            {t('how_it_works.register_now')}
          </button>
        </div>
      </nav>

      <main className="pt-32 pb-24 px-4 md:px-8 max-w-6xl mx-auto">
        {/* Hero Section */}
        <div className="text-center mb-20">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-extrabold text-primary mb-6 leading-tight"
          >
            {t('how_it_works.title')}
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg md:text-xl text-outline max-w-2xl mx-auto font-medium"
          >
            {t('how_it_works.subtitle')}
          </motion.p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-32">
          {steps.map((step, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * idx }}
              className="bg-white dark:bg-surface-container-lowest p-8 rounded-[2.5rem] shadow-xl shadow-primary/5 border border-black/5 dark:border-white/5 flex flex-col items-center text-center group hover:scale-105 transition-all"
            >
              <div className={`w-20 h-20 rounded-3xl ${step.color} flex items-center justify-center mb-8 group-hover:rotate-6 transition-transform`}>
                <step.icon size={40} />
              </div>
              <div className="mb-4 flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 dark:bg-white/5 text-xs font-bold text-slate-400">
                {idx + 1}
              </div>
              <h3 className="text-xl font-bold mb-4 text-on-surface">{step.title}</h3>
              <p className="text-sm text-outline leading-relaxed font-medium">{step.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Detailed Section */}
        <div className="bg-primary rounded-[3.5rem] p-8 md:p-20 text-white mb-32 relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
            <div>
              <h2 className="text-3xl md:text-5xl font-extrabold mb-8 leading-tight">{t('how_it_works.why_choose_velo')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                {benefits.map((benefit, idx) => (
                  <div key={idx} className="flex gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
                      <benefit.icon size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg mb-1">{benefit.title}</h4>
                      <p className="text-sm opacity-70">{benefit.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-[2.5rem] p-8 border border-white/20">
              <h3 className="text-2xl font-bold mb-6">{t('how_it_works.for_umkm')}</h3>
              <ul className="space-y-4 mb-10">
                <li className="flex items-center gap-3">
                  <CheckCircle2 size={20} className="text-green-400" />
                  <span>{t('how_it_works.umkm_benefit1')}</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 size={20} className="text-green-400" />
                  <span>{t('how_it_works.umkm_benefit2')}</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 size={20} className="text-green-400" />
                  <span>{t('how_it_works.umkm_benefit3')}</span>
                </li>
              </ul>
              <h3 className="text-2xl font-bold mb-6">{t('how_it_works.for_designer')}</h3>
              <ul className="space-y-4">
                <li className="flex items-center gap-3">
                  <CheckCircle2 size={20} className="text-green-400" />
                  <span>{t('how_it_works.designer_benefit1')}</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 size={20} className="text-green-400" />
                  <span>{t('how_it_works.designer_benefit2')}</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 size={20} className="text-green-400" />
                  <span>{t('how_it_works.designer_benefit3')}</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-secondary/20 rounded-full blur-[120px] translate-y-1/2 -translate-x-1/2"></div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <h2 className="text-3xl md:text-4xl font-extrabold text-primary mb-8">{t('how_it_works.ready_to_start')}</h2>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button 
              onClick={() => onNavigate('auth')}
              className="bg-primary text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-primary/20 hover:scale-105 transition-all"
            >
              {t('how_it_works.register_now')}
            </button>
            <button 
              onClick={() => onNavigate('marketplace')}
              className="bg-white dark:bg-surface-container-lowest text-primary border-2 border-primary/20 px-10 py-4 rounded-2xl font-bold text-lg hover:bg-primary/5 transition-all"
            >
              {t('how_it_works.view_marketplace')}
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-surface-container-lowest border-t border-black/5 dark:border-white/5 py-12 px-4 text-center">
        <p className="text-outline font-bold">{t('landing.copyright')}</p>
      </footer>
    </div>
  );
}
