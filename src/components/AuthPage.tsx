import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Mail, 
  Lock, 
  ArrowRight, 
  Github, 
  Chrome, 
  ChevronLeft,
  User,
  Eye,
  EyeOff
} from 'lucide-react';
import { useUser } from '../App';
import { useSettings } from '../contexts/SettingsContext';
import { auth, db } from '../firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

interface AuthPageProps {
  onNavigate: (view: any) => void;
}

export default function AuthPage({ onNavigate }: AuthPageProps) {
  const { login, user, role } = useUser();
  const { t } = useSettings();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
        if (userDoc.exists()) {
          onNavigate('dashboard');
        } else {
          // If user exists in Auth but not in Firestore, they need to select a role
          // This will be handled by the App component's logic
        }
      } else {
        if (!name) throw new Error(t('auth.error_name_required'));
        if (password.length < 6) {
          setError(t('auth.error_password_min'));
          setLoading(false);
          return;
        }
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        // Role selection will be triggered in App.tsx because role will be null
      }
    } catch (err: any) {
      console.error("Auth Error:", err);
      if (err.code === 'auth/user-not-found') setError(t('auth.error_email_not_found'));
      else if (err.code === 'auth/wrong-password') setError(t('auth.error_wrong_password'));
      else if (err.code === 'auth/email-already-in-use') setError(t('auth.error_email_in_use'));
      else if (err.code === 'auth/weak-password') setError(t('auth.error_weak_password'));
      else if (err.code === 'auth/network-request-failed') {
        setError(t('auth.error_network'));
      } else if (err.code === 'auth/operation-not-allowed') {
        setError(t('auth.error_not_allowed'));
      } else setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await login();
      // Navigation is handled by App.tsx logic
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-4 md:p-6 transition-colors duration-300">
      <motion.button 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={() => onNavigate('landing')}
        className="absolute top-4 left-4 md:top-8 md:left-8 flex items-center gap-2 text-outline hover:text-primary transition-colors font-bold text-sm md:text-base"
      >
        <ChevronLeft size={20} />
        {t('common.back')}
      </motion.button>

      <div className="w-full max-w-md mt-12 md:mt-0">
        <div className="text-center mb-8 md:mb-10">
          <motion.div 
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-block p-3 md:p-4 bg-primary/10 rounded-3xl text-primary mb-4 md:mb-6"
          >
            <User size={32} className="md:w-10 md:h-10" />
          </motion.div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-primary tracking-tight mb-2">
            {isLogin ? t('auth.welcome_back') : t('auth.join_now')}
          </h1>
          <p className="text-sm md:text-base text-outline font-medium px-4">
            {isLogin ? t('auth.login_subtitle') : t('auth.register_subtitle')}
          </p>
        </div>

        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="bg-surface-container-lowest rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-10 shadow-2xl shadow-primary/5 border border-black/5 dark:border-white/5 transition-colors duration-300"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <div className="space-y-2">
                <label className="text-sm font-bold text-outline ml-1">{t('auth.full_name')}</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-outline" size={20} />
                  <input 
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('auth.full_name_placeholder')}
                    className="w-full bg-surface-container-high border-none rounded-2xl py-4 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/20 text-on-surface"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-bold text-outline ml-1">{t('auth.email')}</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-outline" size={20} />
                <input 
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.email_placeholder')}
                  className="w-full bg-surface-container-high border-none rounded-2xl py-4 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/20 text-on-surface"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-outline ml-1">{t('auth.password')}</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-outline" size={20} />
                <input 
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.password_placeholder')}
                  className="w-full bg-surface-container-high border-none rounded-2xl py-4 pl-12 pr-12 text-sm focus:ring-2 focus:ring-primary/20 text-on-surface"
                  required
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-outline hover:text-primary transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-red-500 text-xs font-bold text-center bg-red-50 py-2 rounded-lg border border-red-100">
                {error}
              </p>
            )}

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-primary text-white font-bold rounded-2xl shadow-xl shadow-primary/20 hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>{isLogin ? t('auth.login_now') : t('auth.register_now')}</span>
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>

          <div className="relative my-10">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-black/5 dark:border-white/5"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-surface-container-lowest px-4 text-outline font-bold transition-colors duration-300">{t('auth.or_continue_with')}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <button 
              onClick={handleGoogleLogin}
              className="flex items-center justify-center gap-3 py-4 bg-surface-container-lowest border-2 border-slate-100 dark:border-white/5 rounded-2xl font-bold text-sm hover:border-primary/30 transition-all text-on-surface"
            >
              <Chrome size={20} className="text-primary" />
              Google
            </button>
          </div>

          <p className="text-center mt-8 text-sm text-outline font-medium">
            {isLogin ? t('auth.no_account') : t('auth.have_account')}
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="ml-2 text-primary font-bold hover:underline"
            >
              {isLogin ? t('auth.register_here') : t('auth.login_here')}
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
