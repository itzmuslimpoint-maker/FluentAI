/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect } from 'react';
import { UserProfile, PracticeSession, SpeakingAnalytics, Message } from './types';
import { PRACTICE_SESSIONS } from './data/sessions';
import AuthScreen from './components/AuthScreen';
import HomeSection from './components/HomeSection';
import PracticeSection from './components/PracticeSection';
import ProgressSection from './components/ProgressSection';
import CoachSection from './components/CoachSection';
import ProfileSection from './components/ProfileSection';
import AdminPanel from './components/AdminPanel';

import { 
  Home, Mic, TrendingUp, HelpCircle, User, Settings, Sparkles, 
  Flame, Moon, Sun, Bell, Star, CheckCircle, ShieldAlert, Award, Grid 
} from 'lucide-react';

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currentSection, setCurrentSection] = useState<'home' | 'practice' | 'progress' | 'coach' | 'profile'>('home');
  const [lastAnalytics, setLastAnalytics] = useState<SpeakingAnalytics | null>(null);
  const [lastTranscript, setLastTranscript] = useState<Message[]>([]);
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  
  // Modals & UI states
  const [showAdmin, setShowAdmin] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info' | 'reward'>('info');

  // Load profile from localStorage if present
  useEffect(() => {
    const stored = localStorage.getItem('fluentora_user_profile');
    if (stored) {
      try {
        setProfile(JSON.parse(stored));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Sync profile to localStorage
  const saveProfile = (newProfile: UserProfile) => {
    setProfile(newProfile);
    localStorage.setItem('fluentora_user_profile', JSON.stringify(newProfile));
  };

  const showToast = (message: string, type: 'success' | 'info' | 'reward' = 'info') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleAuthComplete = (newProfile: UserProfile) => {
    saveProfile(newProfile);
    showToast(`Welcome to Fluentora AI, ${newProfile.displayName}!`, 'success');
  };

  const handleFinishSession = (analytics: SpeakingAnalytics, transcript: Message[], session: PracticeSession) => {
    if (!profile) return;
    
    setLastAnalytics(analytics);
    setLastTranscript(transcript);
    
    // Add rewards points & increment progress
    const updatedProfile: UserProfile = {
      ...profile,
      xp: profile.xp + session.xpReward,
      sessionsCompleted: profile.sessionsCompleted + 1,
      streak: profile.streak === 0 ? 1 : profile.streak // Lock streak
    };

    saveProfile(updatedProfile);
    showToast(`Practice finished! Earned +${session.xpReward} XP Points.`, 'reward');
    setCurrentSection('progress');
  };

  const handleUpgradeSubscription = (planId: 'free' | 'pro-monthly' | 'pro-yearly') => {
    if (!profile) return;
    const updatedProfile: UserProfile = {
      ...profile,
      membershipPlan: planId
    };
    saveProfile(updatedProfile);
    setShowUpgradeModal(false);
    showToast(`Stripe Account upgraded securely to ${planId === 'pro-monthly' ? 'Pro Monthly' : 'Pro Yearly'}! 🎙️ All 100+ sessions unlocked.`, 'success');
  };

  const handleClearData = () => {
    if (!profile) return;
    const cleaned: UserProfile = {
      ...profile,
      xp: 120,
      sessionsCompleted: 0,
      streak: 1,
      membershipPlan: 'free'
    };
    saveProfile(cleaned);
    setLastAnalytics(null);
    setLastTranscript([]);
    showToast("Learning history and offline data erased.", "info");
  };

  const handleLogout = () => {
    localStorage.removeItem('fluentora_user_profile');
    setProfile(null);
    setCurrentSection('home');
    setLastAnalytics(null);
    showToast("Logged out successfully from Fluentora.", "info");
  };

  if (!profile) {
    return <AuthScreen onComplete={handleAuthComplete} theme={theme} setTheme={setTheme} />;
  }

  return (
    <div className={`min-h-screen font-sans transition-all duration-300 ${theme === 'dark' ? 'bg-slate-950 text-white' : 'bg-[#F8FAFC] text-slate-800'}`}>
      
      {/* Background radial decorations */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {theme === 'dark' ? (
          <>
            <div className="absolute top-[5%] right-[-10%] w-[50%] h-[50%] bg-emerald-900/10 rounded-full blur-[140px]" />
            <div className="absolute bottom-[5%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/10 rounded-full blur-[140px]" />
          </>
        ) : (
          <>
            <div className="absolute top-[5%] right-[-10%] w-[50%] h-[50%] bg-indigo-100/40 rounded-full blur-[140px]" />
            <div className="absolute bottom-[2%] left-[-10%] w-[40%] h-[40%] bg-orange-100/30 rounded-full blur-[140px]" />
          </>
        )}
      </div>

      {/* Floating interactive rewards toasts */}
      {toastMessage && (
        <div id="toast-banner" className="fixed top-5 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-sm px-4 animate-fade-in">
          <div className={`p-3.5 rounded-2xl shadow-2xl flex items-center justify-between border ${theme === 'dark' ? 'border-emerald-500/20 bg-slate-900/95 text-white' : 'border-indigo-100 bg-white/95 text-slate-800'}`}>
            <div className="flex items-center gap-2.5">
              {toastType === 'success' ? (
                <span className="text-indigo-600 font-bold">✓</span>
              ) : toastType === 'reward' ? (
                <span className="text-amber-500">🏆</span>
              ) : (
                <span className="text-indigo-500">ℹ</span>
              )}
              <span className="text-xs font-semibold">{toastMessage}</span>
            </div>
          </div>
        </div>
      )}

      {/* Responsive layout wrapper */}
      <div className="flex flex-col min-h-screen relative z-10 w-full max-w-5xl mx-auto md:flex-row pb-20 md:pb-0">
        
        {/* =============== DESKTOP VISUAL SIDEBAR =============== */}
        <aside className={`hidden md:flex flex-col justify-between w-64 p-6 border-r h-screen sticky top-0 shrink-0 backdrop-blur-md ${theme === 'dark' ? 'bg-slate-950/40 border-slate-900' : 'bg-white/80 border-slate-200'}`}>
          <div className="space-y-8">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-xs ${theme === 'dark' ? 'bg-linear-to-tr from-emerald-400 to-indigo-505' : 'bg-indigo-600'}`}>
                <Mic className={`w-4.5 h-4.5 ${theme === 'dark' ? 'text-slate-950' : 'text-white'}`} />
              </div>
              <div>
                <h1 className="font-display font-bold text-lg tracking-tight">
                  {theme === 'dark' ? (
                    <span className="bg-linear-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">Fluentora AI</span>
                  ) : (
                    <span className="text-slate-800">Fluentora<span className="text-indigo-600">AI</span></span>
                  )}
                </h1>
                <span className="text-[9px] uppercase font-mono text-slate-400 tracking-wider font-bold block">English Companion</span>
              </div>
            </div>

            {/* Sidebar items */}
            <nav className="space-y-1.5">
              {[
                { id: 'home', label: 'Home Feed', icon: <Home className="w-4 h-4" /> },
                { id: 'practice', label: 'Practice Scenarios', icon: <Mic className="w-4 h-4" /> },
                { id: 'progress', label: 'CEFR Analytics', icon: <TrendingUp className="w-4 h-4" /> },
                { id: 'coach', label: 'AI Language Specialist', icon: <HelpCircle className="w-4 h-4" /> },
                { id: 'profile', label: 'Settings & Pay', icon: <User className="w-4 h-4" /> }
              ].map((menu) => {
                const isActive = currentSection === menu.id;
                let activeBtnStyle = '';
                if (theme === 'dark') {
                  activeBtnStyle = isActive ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-505/10' : 'text-slate-400 hover:text-white hover:bg-slate-900/40';
                } else {
                  activeBtnStyle = isActive ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-100/85';
                }

                return (
                  <button
                    key={menu.id}
                    onClick={() => setCurrentSection(menu.id as any)}
                    className={`w-full p-3 rounded-2xl text-xs font-bold flex items-center gap-3 transition-colors ${activeBtnStyle}`}
                  >
                    {menu.icon}
                    <span>{menu.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-4">
            {/* Quick streak and settings tool */}
            <div className={`p-3 border rounded-2xl flex items-center justify-between ${theme === 'dark' ? 'bg-slate-950 border-slate-900' : 'bg-white border-slate-200 shadow-xs'}`}>
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
                <span className={`text-xs font-bold font-mono ${theme === 'dark' ? 'text-white' : 'text-slate-700'}`}>{profile.streak} Days</span>
              </div>
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className={`transition-colors p-1 ${theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-indigo-600'}`}
                title="Toggle Theme"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            {/* Admin Console Shortcut */}
            <button
              onClick={() => setShowAdmin(true)}
              className={`w-full p-3 border rounded-2xl flex items-center justify-between text-xs transition-colors ${theme === 'dark' ? 'bg-slate-950 border-slate-900 text-slate-400 hover:text-white hover:border-slate-800' : 'bg-white border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-slate-300 shadow-xs'}`}
            >
              <span className="font-mono">Work Control Center</span>
              <Settings className="w-4 h-4 animate-spin [animation-duration:15s]" />
            </button>
          </div>
        </aside>

        {/* =============== MOBILE HEADER BAR =============== */}
        <header className={`flex md:hidden items-center justify-between p-4 border-b sticky top-0 z-40 backdrop-blur-md ${theme === 'dark' ? 'bg-slate-950/80 border-slate-900' : 'bg-white/80 border-slate-200'}`}>
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${theme === 'dark' ? 'bg-linear-to-tr from-emerald-400 to-indigo-500' : 'bg-indigo-600'}`}>
              <Mic className={`w-4.5 h-4.5 ${theme === 'dark' ? 'text-slate-950' : 'text-white'}`} />
            </div>
            <h1 className="font-display font-bold text-base">
              {theme === 'dark' ? (
                <span className="bg-linear-to-r from-emerald-400 to-indigo-400 bg-clip-text text-transparent">Fluentora AI</span>
              ) : (
                <span className="text-slate-800">Fluentora<span className="text-indigo-600">AI</span></span>
              )}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Theme switcher */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className={`${theme === 'dark' ? 'text-slate-400' : 'text-slate-500 hover:text-indigo-600'} p-1`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            
            {/* Console toggle icon */}
            <button
              onClick={() => setShowAdmin(true)}
              className={`${theme === 'dark' ? 'text-slate-400' : 'text-slate-500 hover:text-indigo-600'} p-1`}
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* =============== CENTRAL DISPLAY SECTION CONTENT =============== */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto min-h-0">
          
          {/* Active section controller */}
          {currentSection === 'home' && (
            <HomeSection 
              userProfile={profile}
              theme={theme}
              sessions={PRACTICE_SESSIONS}
              onStartSession={(sess) => {
                // start session takes user to speaking page directly
                setCurrentSection('practice');
              }}
              onNavigateToSection={(sec) => setCurrentSection(sec as any)}
            />
          )}

          {currentSection === 'practice' && (
            <PracticeSection 
              userProfile={profile}
              theme={theme}
              sessions={PRACTICE_SESSIONS}
              onStartSession={() => {}}
              onSessionFinish={handleFinishSession}
              onTriggerUpgrade={() => setShowUpgradeModal(true)}
            />
          )}

          {currentSection === 'progress' && (
            <ProgressSection 
              userProfile={profile}
              theme={theme}
              lastAnalytics={lastAnalytics}
              onNavigateToSection={(s) => setCurrentSection(s as any)}
            />
          )}

          {currentSection === 'coach' && (
            <CoachSection userProfile={profile} theme={theme} />
          )}

          {currentSection === 'profile' && (
            <ProfileSection 
              userProfile={profile}
              theme={theme}
              onChangePlan={(newPlan) => handleUpgradeSubscription(newPlan)}
              onClearData={handleClearData}
              onLogout={handleLogout}
            />
          )}

        </main>

        {/* =============== STICKY BOTTOM MOBILE NAVIGATION =============== */}
        <nav className={`fixed bottom-0 left-0 right-0 md:hidden backdrop-blur-md border-t flex items-center justify-around py-3 z-40 shadow-[0_-4px_24px_rgba(0,0,0,0.03)] ${theme === 'dark' ? 'bg-slate-950/95 border-slate-900' : 'bg-[#FFFFFF]/95 border-slate-150'}`}>
          {[
            { id: 'home', icon: <Home className="w-5 h-5 animate-pulse" style={{ animationDuration: '4s' }} />, label: "Home" },
            { id: 'practice', icon: <Mic className="w-5 h-5" />, label: "Practice" },
            { id: 'progress', icon: <TrendingUp className="w-5 h-5" />, label: "Cap CEFR" },
            { id: 'coach', icon: <HelpCircle className="w-5 h-5" />, label: "Ask Coach" },
            { id: 'profile', icon: <User className="w-5 h-5" />, label: "Pay" }
          ].map((item) => {
            const isSelected = currentSection === item.id;
            let textAccent = '';
            if (theme === 'dark') {
              textAccent = isSelected ? 'text-emerald-400' : 'text-slate-500 hover:text-white';
            } else {
              textAccent = isSelected ? 'text-indigo-650 font-bold' : 'text-slate-450 hover:text-indigo-600';
            }
            return (
              <button
                key={item.id}
                onClick={() => setCurrentSection(item.id as any)}
                className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors ${textAccent}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

      </div>

      {/* =============== INLINE WORK CONTROL MONITOR OPERATIONAL (Admin ConsoleOverlay) =============== */}
      {showAdmin && (
        <AdminPanel onClose={() => setShowAdmin(false)} />
      )}

      {/* =============== CHEAP STRIPE UPGRADE POPUP MODAL =============== */}
      {showUpgradeModal && (
        <div id="stripe-checkout-modal" className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl p-6 bg-slate-900 border border-slate-850 space-y-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="text-[10px] bg-amber-500/10 text-amber-400 font-mono font-bold px-2.5 py-0.5 rounded-full uppercase">
                  UNLIMITED PASS REQUIRED
                </span>
                <h3 className="font-display font-bold text-lg text-white">Unlock All Curated Practices</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="text-slate-500 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              You clicked a premium IELTS/interview roleplay session. Upgrade to our top-tier plan to unlock all 100+ standard situational practices today with unlimited corrections!
            </p>

            <div className="space-y-3 pt-2">
              <button
                onClick={() => handleUpgradeSubscription('pro-monthly')}
                className="w-full p-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold text-xs text-white transition-all flex justify-between items-center"
              >
                <span>Upgrade to Pro Monthly</span>
                <span className="font-black">$19 / month</span>
              </button>

              <button
                onClick={() => handleUpgradeSubscription('pro-yearly')}
                className="w-full p-4 rounded-xl bg-linear-to-r from-emerald-500 to-indigo-500 text-slate-950 font-black text-xs transition-all flex justify-between items-center"
              >
                <span>Upgrade to Pro Yearly (Best value)</span>
                <span className="font-black">$99 / year</span>
              </button>

              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="w-full text-center text-[11px] text-slate-550 hover:text-slate-300 font-medium cursor-pointer"
              >
                Maybe later, continue on free sessions
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
