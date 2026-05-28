import React, { useState } from 'react';
import { UserProfile, VoiceCharacter } from '../types';
import { VOICE_CHARACTERS } from '../data/sessions';
import { 
  User, Check, Lock, ShieldAlert, BadgeCheck, Bell, Eye, LogOut, 
  Trash2, Globe, Heart, Sparkles, CreditCard, Star, RefreshCw 
} from 'lucide-react';

interface ProfileSectionProps {
  userProfile: UserProfile;
  theme?: 'dark' | 'light';
  onChangePlan: (plan: 'free' | 'pro-monthly' | 'pro-yearly') => void;
  onClearData: () => void;
  onLogout: () => void;
}

export default function ProfileSection({ userProfile, theme = 'light', onChangePlan, onClearData, onLogout }: ProfileSectionProps) {
  
  const [selectedLg, setSelectedLg] = useState('English (Native)');
  const [notify, setNotify] = useState(true);
  const [accentGuide, setAccentGuide] = useState(true);
  const isLight = theme === 'light';

  // Selected Coach info
  const activeVoice = VOICE_CHARACTERS.find(c => c.id === userProfile.selectedVoiceId) || VOICE_CHARACTERS[0];

  return (
    <div className="space-y-6 animate-fade-in p-1">
      
      {/* 1. Profile Overview Card */}
      <div className={`p-5 rounded-3xl border flex items-center gap-4 relative overflow-hidden ${
        isLight ? 'bg-white border-slate-150 shadow-xs text-slate-800' : 'bg-slate-900/60 border-slate-850 text-white'
      }`}>
        <div className="absolute right-0 top-0 text-7xl select-none opacity-5">👑</div>
        <div className={`w-16 h-16 rounded-2xl text-slate-950 font-black text-2xl flex items-center justify-center shadow-xs ${
          isLight ? 'bg-linear-to-tr from-indigo-505 to-indigo-650 text-white' : 'bg-linear-to-tr from-emerald-400 to-indigo-500'
        }`}>
          {userProfile.displayName.charAt(0).toUpperCase()}
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className={`font-display font-extrabold text-base ${isLight ? 'text-slate-900' : 'text-white'}`}>{userProfile.displayName}</h3>
            {userProfile.membershipPlan !== 'free' ? (
              <span className="text-[9px] font-mono font-black bg-amber-400 text-slate-95.0 px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                <Star className="w-3 h-3 fill-slate-950 text-slate-950" /> PRO EXECUTIVE
              </span>
            ) : (
              <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-md ${
                isLight ? 'bg-slate-100 text-slate-600' : 'bg-slate-800 text-slate-450'
              }`}>
                Standard Trial
              </span>
            )}
          </div>
          <p className="text-xs text-slate-450 truncate max-w-xs">{userProfile.email}</p>
          <div className="text-[10px] text-slate-400 font-mono">Member since: {userProfile.joinedDate}</div>
        </div>
      </div>

      {/* 2. Premium Pricing & Plans (Stripe simulated gateway) */}
      <div className={`p-5 rounded-3xl border space-y-4 ${
        isLight 
          ? 'bg-linear-to-tr from-white to-indigo-50/15 border-slate-150 shadow-xs text-slate-800' 
          : 'bg-linear-to-tr from-slate-900/80 to-indigo-950/25 border-indigo-500/15 text-white'
      }`}>
        <div className="space-y-1">
          <div className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-md ${
            isLight ? 'bg-indigo-100 text-indigo-755 font-bold' : 'bg-indigo-500/10 text-indigo-400'
          }`}>
            <CreditCard className="w-3 h-3 text-indigo-400" />
            <span>Stripe Payment Integration Ready</span>
          </div>
          <h3 className={`font-display font-bold text-base ${isLight ? 'text-slate-900' : 'text-white'}`}>Select Your Premium Goal</h3>
          <p className={`text-[11px] leading-relaxed ${isLight ? 'text-slate-550' : 'text-slate-450'}`}>
            Unlock all 100+ simulated IELTS mock interview environments, priority neural synthesis speeds, and detailed CEFR corrections logs.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="space-y-2.5 pt-1.5">
          {[
            { id: 'free', title: 'Free Starter Trial', price: '$0', bill: 'Forever Free', desc: '5 conversations maximum, standard coaching analytics.' },
            { id: 'pro-monthly', title: 'Pro Monthly Coach', price: '$19', bill: 'Billed Monthly', desc: '100+ conversations unlocked, complete CEFR analysis reports, custom advisor voices.' },
            { id: 'pro-yearly', title: 'Pro Yearly Master', price: '$99', bill: 'Billed Yearly (Save 55%)', desc: 'Unlimited AI speech evaluations, priority response latency, dedicated academic assistance.' }
          ].map((plan) => {
            const isCurrent = userProfile.membershipPlan === plan.id;
            
            let planCardStyle = '';
            if (isLight) {
              planCardStyle = isCurrent 
                ? 'bg-indigo-50/30 border-indigo-550 shadow-2xs ring-1 ring-indigo-500/20' 
                : 'bg-white border-slate-150 hover:border-slate-300 hover:bg-slate-50/10';
            } else {
              planCardStyle = isCurrent 
                ? 'bg-slate-900 border-indigo-500/80 shadow-md' 
                : 'bg-slate-950/40 border-slate-850 hover:border-slate-800';
            }

            return (
              <div
                key={plan.id}
                onClick={() => onChangePlan(plan.id as any)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-4 ${planCardStyle}`}
              >
                <div className="space-y-1 max-w-[70%]">
                  <div className="flex items-center gap-2">
                    <span className={`font-black text-xs block ${isLight ? 'text-slate-800' : 'text-white'}`}>{plan.title}</span>
                    {isCurrent && (
                      <span className={`text-[8px] px-1.5 py-0.5 rounded-sm font-bold uppercase font-mono ${
                        isLight ? 'bg-indigo-600 text-white' : 'bg-emerald-500 text-slate-955'
                      }`}>
                        Active
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-405 block leading-tight">{plan.desc}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className={`text-lg font-black block ${isLight ? 'text-indigo-650' : 'text-white'}`}>{plan.price}</span>
                  <span className="text-[8px] text-slate-400 block uppercase font-mono">{plan.bill}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Speaking Coach Preferences */}
      <div className={`p-5 rounded-3xl border space-y-4 ${
        isLight ? 'bg-white border-slate-150 shadow-xs' : 'bg-slate-900/40 border-slate-850'
      }`}>
        <h3 className={`font-display font-bold text-sm flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
          <Globe className={`w-4 h-4 ${isLight ? 'text-indigo-650' : 'text-emerald-400'}`} />
          Offline-First Tuning Setup
        </h3>

        <div className={`space-y-3 pt-1 text-xs ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
          <div className="flex justify-between items-center py-1 font-semibold">
            <span>Primary Focus Voice Language</span>
            <select 
              value={selectedLg}
              onChange={(e) => setSelectedLg(e.target.value)}
              className={`border rounded-lg p-1.5 px-2.5 focus:outline-hidden font-medium text-xs ${
                isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <option>English (United States)</option>
              <option>English (United Kingdom)</option>
              <option>English (Australia)</option>
            </select>
          </div>

          <div className="flex justify-between items-center py-1 font-semibold">
            <span>Micro reminders on time block</span>
            <button 
              type="button"
              onClick={() => setNotify(!notify)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                notify 
                  ? (isLight ? 'bg-indigo-600' : 'bg-emerald-500') 
                  : (isLight ? 'bg-slate-250' : 'bg-slate-800')
              }`}
            >
              <div className={`w-5 h-5 rounded-full transition-transform shadow-2xs ${
                isLight ? 'bg-white' : 'bg-slate-950'
              } ${notify ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>

          <div className="flex justify-between items-center py-1 font-semibold">
            <span>Live native accent instructions</span>
            <button 
              type="button"
              onClick={() => setAccentGuide(!accentGuide)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                accentGuide 
                  ? (isLight ? 'bg-indigo-600' : 'bg-emerald-500') 
                  : (isLight ? 'bg-slate-250' : 'bg-slate-800')
              }`}
            >
              <div className={`w-5 h-5 rounded-full transition-transform shadow-2xs ${
                isLight ? 'bg-white' : 'bg-slate-950'
              } ${accentGuide ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Danger Controls and Clear metrics */}
      <div className={`p-5 rounded-3xl border space-y-3 ${
        isLight ? 'bg-white border-slate-150 shadow-2xs text-slate-805' : 'bg-slate-900/40 border-slate-850'
      }`}>
        <h4 className="text-[10px] font-bold font-mono text-slate-400 uppercase">Device Data & Logout Area</h4>
        
        <div className="pt-1.5 space-y-2">
          <button
            type="button"
            onClick={onClearData}
            className={`w-full p-3 border rounded-xl text-left text-xs font-bold transition-all flex items-center justify-between ${
              isLight 
                ? 'bg-red-50 hover:bg-red-105 border-red-100 text-red-650' 
                : 'bg-red-950/20 hover:bg-red-955/30 border-red-900/20 text-red-400'
            }`}
          >
            <span>Reset learning history & daily statistics</span>
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onLogout}
            className={`w-full p-3 border rounded-xl text-left text-xs font-bold transition-all flex items-center justify-between ${
              isLight 
                ? 'bg-slate-100 hover:bg-slate-150 border-slate-200 text-slate-700' 
                : 'bg-slate-955 hover:bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <span>Disconnect speech sessions (Log Out)</span>
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

    </div>
  );
}
