import { 
  LayoutDashboard, 
  Briefcase, 
  MessageSquare, 
  Palette, 
  Settings, 
  HelpCircle, 
  LogOut,
  PlusCircle
} from 'lucide-react';
import { useUser } from '../App';
import { useSettings } from '../contexts/SettingsContext';

interface SidebarProps {
  activeTab: string;
  onNavigate: (view: any) => void;
}

export default function Sidebar({ activeTab, onNavigate }: SidebarProps) {
  const { user, userData, logout, role } = useUser();
  const { t } = useSettings();
  
  const menuItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: t('nav.dashboard') },
    { id: 'marketplace', icon: Briefcase, label: t('nav.marketplace') },
    { id: 'designer-marketplace', icon: Palette, label: t('nav.designers') },
    { id: 'messages', icon: MessageSquare, label: t('nav.messages') },
    { id: 'settings', icon: Settings, label: t('nav.settings') },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <nav className="hidden lg:flex h-screen w-72 flex-col fixed left-0 top-0 bg-surface-container-low dark:bg-surface-container-lowest p-6 gap-2 overflow-y-auto z-40 border-r border-black/5 dark:border-white/5 transition-colors duration-300">
        <div className="mb-10 px-2">
          <img 
            src="/logo/logonow.svg" 
            alt="Velo Logo" 
            className="h-10 w-auto cursor-pointer" 
            onClick={() => onNavigate('landing')} 
          />
          <div 
            className="mt-8 flex items-center gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 p-2 rounded-2xl transition-all"
            onClick={() => onNavigate('profile')}
          >
            <img 
              className="w-12 h-12 rounded-xl object-cover shadow-sm bg-white" 
              src={userData?.photoURL || user?.photoURL || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200&h=200"} 
              alt="User Profile"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <p className="font-headline font-bold text-on-surface leading-tight truncate">{userData?.displayName || user?.displayName || 'User'}</p>
              <p className="text-[10px] text-outline uppercase tracking-wider truncate">{role === 'umkm' ? t('role.umkm') : t('role.designer')}</p>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-300 ${
                activeTab === item.id 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-outline hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-auto pt-6 border-t border-outline/10 flex flex-col gap-1">
          {role === 'umkm' && (
            <button 
              onClick={() => onNavigate('dashboard')}
              className="mb-4 w-full py-3 px-4 bg-secondary-container text-white rounded-xl font-bold transition-all active:scale-95 hover:opacity-90"
            >
              {t('dashboard.create_project')}
            </button>
          )}
          <button className="flex items-center gap-3 px-4 py-2 text-outline hover:text-primary transition-colors text-left">
            <HelpCircle size={20} />
            <span className="font-medium">{t('nav.help_center')}</span>
          </button>
          <button 
            onClick={logout}
            className="flex items-center gap-3 px-4 py-2 text-outline hover:text-red-600 transition-colors text-left"
          >
            <LogOut size={20} />
            <span className="font-medium">{t('settings.logout')}</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 w-full bg-surface-container-lowest border-t border-black/5 dark:border-white/5 px-4 py-3 flex justify-around items-center z-50 transition-colors duration-300">
        {menuItems.slice(0, 4).map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center gap-1 p-2 transition-all ${
              activeTab === item.id ? 'text-primary' : 'text-outline'
            }`}
          >
            <item.icon size={20} />
            <span className="text-[10px] font-bold uppercase tracking-tighter">{item.label}</span>
          </button>
        ))}
        <button
          onClick={logout}
          className="flex flex-col items-center gap-1 p-2 text-outline"
        >
          <LogOut size={20} />
          <span className="text-[10px] font-bold uppercase tracking-tighter">{t('settings.logout')}</span>
        </button>
      </nav>
    </>
  );
}
