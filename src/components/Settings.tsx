import { 
  Moon, 
  Sun, 
  Globe, 
  Bell, 
  Shield, 
  ChevronRight,
  User,
  CreditCard,
  HelpCircle,
  LogOut
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useUser } from '../App';
import { useSettings } from '../contexts/SettingsContext';
import Sidebar from './Sidebar';

interface SettingsProps {
  onNavigate: (view: any) => void;
}

export default function Settings({ onNavigate }: SettingsProps) {
  const { logout } = useUser();
  const { theme, language, toggleTheme, setLanguage, t } = useSettings();
  const [notifications, setNotifications] = useState(true);

  const sections = [
    {
      title: t('settings.theme'),
      items: [
        { 
          id: 'theme', 
          icon: theme === 'dark' ? Moon : Sun, 
          label: t('settings.dark_mode'), 
          value: theme === 'dark' ? t('common.apply') : t('profile.cancel'),
          action: toggleTheme,
          type: 'toggle'
        },
        { 
          id: 'language', 
          icon: Globe, 
          label: t('settings.language'), 
          value: language === 'id' ? 'Bahasa Indonesia' : 'English',
          action: () => setLanguage(language === 'id' ? 'en' : 'id'),
          type: 'select'
        }
      ]
    },
    {
      title: t('settings.account'),
      items: [
        { id: 'profile', icon: User, label: t('profile.edit'), action: () => onNavigate('profile'), type: 'link' },
        { id: 'notifications', icon: Bell, label: t('settings.push_notifications'), value: notifications ? t('settings.active') : t('settings.inactive'), action: () => setNotifications(!notifications), type: 'toggle' },
        { id: 'security', icon: Shield, label: t('settings.password_security'), action: () => {}, type: 'link' }
      ]
    },
    {
      title: t('settings.others'),
      items: [
        { id: 'billing', icon: CreditCard, label: t('settings.payment_methods'), action: () => {}, type: 'link' },
        { id: 'help', icon: HelpCircle, label: t('settings.help_center'), action: () => {}, type: 'link' },
        { id: 'logout', icon: LogOut, label: t('settings.logout'), action: logout, type: 'danger' }
      ]
    }
  ];

  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      <Sidebar activeTab="settings" onNavigate={onNavigate} />
      
      <main className="flex-1 lg:ml-72 p-4 md:p-12 pb-24 lg:pb-12 overflow-y-auto">
        <header className="mb-12">
          <h1 className="text-3xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-2">{t('nav.settings')}</h1>
          <p className="text-lg text-outline">{t('settings.subtitle')}</p>
        </header>

        <div className="max-w-3xl space-y-12">
          {sections.map((section, idx) => (
            <div key={idx} className="space-y-4">
              <h3 className="text-sm font-bold text-outline uppercase tracking-widest px-4">{section.title}</h3>
              <div className="bg-white dark:bg-surface-container-low rounded-[2rem] border border-black/5 dark:border-white/5 overflow-hidden shadow-sm">
                {section.items.map((item, itemIdx) => (
                  <button
                    key={item.id}
                    onClick={item.action}
                    className={`w-full flex items-center justify-between p-6 hover:bg-slate-50 dark:hover:bg-white/5 transition-all border-b border-black/5 dark:border-white/5 last:border-none ${
                      item.type === 'danger' ? 'text-red-500' : 'text-on-surface'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${
                        item.type === 'danger' ? 'bg-red-50 dark:bg-red-500/10' : 'bg-surface-container-low dark:bg-white/5'
                      }`}>
                        <item.icon size={20} />
                      </div>
                      <span className="font-bold">{item.label}</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      {item.value && (
                        <span className="text-sm font-medium text-outline">{item.value}</span>
                      )}
                      {item.type === 'toggle' ? (
                        <div className={`w-12 h-6 rounded-full p-1 transition-all ${
                          (item.id === 'theme' ? theme === 'dark' : notifications) ? 'bg-primary' : 'bg-slate-200 dark:bg-white/10'
                        }`}>
                          <div className={`w-4 h-4 bg-white rounded-full transition-all ${
                            (item.id === 'theme' ? theme === 'dark' : notifications) ? 'translate-x-6' : 'translate-x-0'
                          }`} />
                        </div>
                      ) : item.type !== 'danger' && (
                        <ChevronRight size={20} className="text-outline/40" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
