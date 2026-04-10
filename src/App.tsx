/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, createContext, useContext } from 'react';
import Dashboard from './components/Dashboard';
import LandingPage from './components/LandingPage';
import ProjectWorkspace from './components/ProjectWorkspace';
import Marketplace from './components/Marketplace';
import AuthPage from './components/AuthPage';
import HowItWorks from './components/HowItWorks';
import DesignerMarketplace from './components/DesignerMarketplace';
import Messages from './components/Messages';
import Settings from './components/Settings';
import Profile from './components/Profile';
import { auth, db } from './firebase';
import { useSettings } from './contexts/SettingsContext';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';

interface UserContextType {
  user: any;
  userData: any;
  loading: boolean;
  isLoggingIn: boolean;
  login: () => Promise<any>;
  logout: () => Promise<void>;
  role: 'umkm' | 'designer' | null;
  setRole: (role: 'umkm' | 'designer') => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error('useUser must be used within a UserProvider');
  return context;
};

export type View = 'landing' | 'dashboard' | 'workspace' | 'marketplace' | 'designer-marketplace' | 'auth' | 'how-it-works' | 'messages' | 'settings' | 'profile';

export default function App() {
  const [currentView, setCurrentView] = useState<View>('landing');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRoleState] = useState<'umkm' | 'designer' | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const { t } = useSettings();

  const navigateToWorkspace = (projectId: string) => {
    setSelectedProjectId(projectId);
    setCurrentView('workspace');
  };

  const navigateToProfile = (userId?: string) => {
    setSelectedUserId(userId || null);
    setCurrentView('profile');
  };

  useEffect(() => {
    let unsubFirestore = () => {};
    
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Listen to Firestore user document for real-time updates (photo, role, etc)
        unsubFirestore = onSnapshot(doc(db, 'users', currentUser.uid), (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserData(data);
            setRoleState(data.role);
            // If we are on landing or auth, go to dashboard
            if (currentView === 'landing' || currentView === 'auth') {
              setCurrentView('dashboard');
            }
          } else {
            setUserData(null);
            setRoleState(null);
            if (currentView !== 'how-it-works') {
              setCurrentView('landing');
            }
          }
          setLoading(false);
        }, (error) => {
          console.error("Error listening to user doc:", error);
          setLoading(false);
        });
      } else {
        setUserData(null);
        setRoleState(null);
        if (currentView !== 'auth' && currentView !== 'how-it-works') {
          setCurrentView('landing');
        }
        setLoading(false);
      }
    });
    
    return () => {
      unsubscribe();
      unsubFirestore();
    };
  }, [currentView]);

  const login = async () => {
    if (isLoggingIn) return null;
    setIsLoggingIn(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      return result.user;
    } catch (error: any) {
      console.error("Error signing in:", error);
      if (error.code === 'auth/popup-blocked') {
        alert(t('auth.popup_blocked'));
      } else if (error.code === 'auth/popup-closed-by-user') {
        // User closed the popup
      } else if (error.code === 'auth/cancelled-popup-request') {
        // Previous request cancelled
      } else if (error.code === 'auth/operation-not-allowed') {
        alert(t('auth.google_not_enabled'));
      } else {
        alert(t('auth.login_failed').replace('{message}', error.message));
      }
      throw error;
    } finally {
      setIsLoggingIn(false);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setCurrentView('landing');
  };

  const setRole = async (newRole: 'umkm' | 'designer') => {
    if (!user) return;
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      displayName: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
      role: newRole,
      createdAt: serverTimestamp(),
    });
    setRoleState(newRole);
    setCurrentView('dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <UserContext.Provider value={{ user, userData, loading, isLoggingIn, login, logout, role, setRole }}>
      <div className="min-h-screen bg-surface text-on-surface font-sans transition-colors duration-300">
        {currentView === 'landing' && <LandingPage onNavigate={setCurrentView} />}
        {currentView === 'auth' && <AuthPage onNavigate={setCurrentView} />}
        {currentView === 'how-it-works' && <HowItWorks onNavigate={setCurrentView} />}
        {currentView === 'dashboard' && <Dashboard onNavigate={(view) => {
          if (typeof view === 'object' && view.view === 'profile') {
            navigateToProfile(view.userId);
          } else if (view === 'profile') {
            navigateToProfile();
          } else {
            setCurrentView(view as View);
          }
        }} onNavigateToWorkspace={navigateToWorkspace} />}
        {currentView === 'workspace' && <ProjectWorkspace onNavigate={setCurrentView} projectId={selectedProjectId} />}
        {currentView === 'marketplace' && <Marketplace onNavigate={setCurrentView} />}
        {currentView === 'designer-marketplace' && <DesignerMarketplace onNavigate={(view, userId) => {
          if (view === 'profile' && userId) navigateToProfile(userId);
          else setCurrentView(view as View);
        }} />}
        {currentView === 'messages' && <Messages onNavigate={setCurrentView} />}
        {currentView === 'settings' && <Settings onNavigate={setCurrentView} />}
        {currentView === 'profile' && <Profile onNavigate={setCurrentView} userId={selectedUserId} />}
      </div>
    </UserContext.Provider>
  );
}
