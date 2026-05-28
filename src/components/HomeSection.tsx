import React from 'react';
import { UserProfile, PracticeSession } from '../types';
import { Sparkles, Flame, Trophy, Award, ArrowRight, Quote, Check, Brain, BarChart2 } from 'lucide-react';

interface HomeSectionProps {
  userProfile: UserProfile;
  theme: 'dark' | 'light';
  sessions: PracticeSession[];
  onStartSession: (session: PracticeSession) => void;
  onNavigateToSection: (section: string) => void;
}

export default function HomeSection({ userProfile, theme, sessions, onStartSession, onNavigateToSection }: HomeSectionProps) {
  // Recommend 2-3 sessions personalized by diagnostic assessments when available!
  let recommended = sessions.filter(s => !s.isPremium);
  
  if (userProfile.assessmentPlan) {
    const plan = userProfile.assessmentPlan;
    
    // First, filter by difficulty matching userLevel if possible, or fallback to any
    const matchesLevel = recommended.filter(s => s.difficulty === plan.userLevel);
    const pool = matchesLevel.length > 0 ? matchesLevel : recommended;
    
    // Score matches based on weakness keyword pairing
    const weaknessLower = userProfile.weakness.toLowerCase();
    recommended = [...pool].sort((a, b) => {
      let scoreA = 0;
      let scoreB = 0;
      
      if (weaknessLower.includes('pronunciation')) {
        if (a.title.toLowerCase().includes('drill') || a.title.toLowerCase().includes('buying') || a.title.toLowerCase().includes('ordering')) scoreA += 5;
        if (b.title.toLowerCase().includes('drill') || b.title.toLowerCase().includes('buying') || b.title.toLowerCase().includes('ordering')) scoreB += 5;
      } else if (weaknessLower.includes('vocab')) {
        if (a.title.toLowerCase().includes('pitch') || a.title.toLowerCase().includes('future') || a.title.toLowerCase().includes('space')) scoreA += 5;
        if (b.title.toLowerCase().includes('pitch') || b.title.toLowerCase().includes('future') || b.title.toLowerCase().includes('space')) scoreB += 5;
      } else if (weaknessLower.includes('confidence') || weaknessLower.includes('hesitat')) {
        if (a.title.toLowerCase().includes('date') || a.title.toLowerCase().includes('yourself') || a.title.toLowerCase().includes('ordering')) scoreA += 5;
        if (b.title.toLowerCase().includes('date') || b.title.toLowerCase().includes('yourself') || b.title.toLowerCase().includes('ordering')) scoreB += 5;
      } else if (weaknessLower.includes('gramma')) {
        if (a.title.toLowerCase().includes('ielts') || a.title.toLowerCase().includes('behavioral') || a.title.toLowerCase().includes('plumbing')) scoreA += 5;
        if (b.title.toLowerCase().includes('ielts') || b.title.toLowerCase().includes('behavioral') || b.title.toLowerCase().includes('plumbing')) scoreB += 5;
      }
      return scoreB - scoreA;
    }).slice(0, 3);
  } else {
    recommended = recommended.slice(0, 3);
  }
  
  // Calculate stats progress
  const xpGoal = 1000;
  const progressRatio = Math.min((userProfile.xp / xpGoal) * 100, 100);

  // Motivational Quotes Pool
  const motivationalQuotes = [
    "To learn a new language is to have one more window from which to look at the world. – Chinese Proverb",
    "Language is the blood of the soul into which thoughts run and out of which they grow. – Oliver Wendell Holmes",
    "Speak with courage, practice with patience. Mistakes are just learning stepping stones.",
    "Confidence is not speaking perfectly. Confidence is continuing to speak despite imperfections."
  ];
  const currentQuote = motivationalQuotes[userProfile.displayName.charCodeAt(0) % motivationalQuotes.length];

  const isLight = theme === 'light';

  return (
    <div className="space-y-6 animate-fade-in p-1">
      
      {/* 1. Header Hero Welcome Section */}
      <div className={`p-6 rounded-[24px] border relative overflow-hidden transition-all ${
        isLight 
          ? 'bg-linear-to-tr from-slate-900 via-slate-850 to-indigo-950 text-white border-slate-800' 
          : 'bg-linear-to-tr from-slate-900 via-slate-900/90 to-emerald-950/40 border-slate-800/80 text-white'
      }`}>
        <div className={`absolute right-0 top-0 w-32 h-32 rounded-full blur-3xl pointer-events-none ${isLight ? 'bg-indigo-500/10' : 'bg-emerald-500/10'}`} />
        <div className="flex justify-between items-start z-10 relative">
          <div className="space-y-1">
            <h2 className="text-xl font-display font-black tracking-tight mb-0.5">
              Welcome back, {userProfile.displayName}!
            </h2>
            <p className="text-xs text-slate-350">
              Your Coach style is set to <span className={`${isLight ? 'text-indigo-400' : 'text-emerald-400'} font-semibold`}>{userProfile.coachStyle}</span>
            </p>
          </div>
          <div className="flex gap-2.5">
            {/* Streak Counter */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-bold shadow-xs border ${
              isLight 
                ? 'bg-orange-500/10 border-orange-500/25 text-orange-400' 
                : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
            }`}>
              <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
              <span>{userProfile.streak} {userProfile.streak === 1 ? 'Day' : 'Days'}</span>
            </div>
          </div>
        </div>

        {/* Quick Progression Info */}
        <div className={`mt-6 grid grid-cols-3 gap-3 border-t pt-5 ${isLight ? 'border-slate-800/60' : 'border-slate-800/65'}`}>
          <div className={`space-y-1 p-3 rounded-2xl border ${isLight ? 'bg-slate-950/30 border-slate-800/40' : 'bg-slate-950/40 border-slate-900/50'}`}>
            <span className="text-[10px] text-slate-400 font-mono block font-bold uppercase">CEFR Grade</span>
            <span className="text-sm font-black flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isLight ? 'bg-indigo-400' : 'bg-emerald-400'}`} />
              {userProfile.level === 'Beginner' ? 'A2' : userProfile.level === 'Intermediate' ? 'B2' : 'C1'}
            </span>
          </div>
          <div className={`space-y-1 p-3 rounded-2xl border ${isLight ? 'bg-slate-950/30 border-slate-800/40' : 'bg-slate-950/40 border-slate-900/50'}`}>
            <span className="text-[10px] text-slate-400 font-mono block font-bold uppercase">Cumulative XP</span>
            <span className={`text-sm font-black ${isLight ? 'text-indigo-400' : 'text-teal-400'}`}>{userProfile.xp} pts</span>
          </div>
          <div className={`space-y-1 p-3 rounded-2xl border ${isLight ? 'bg-slate-950/30 border-slate-800/40' : 'bg-slate-950/40 border-slate-900/50'}`}>
            <span className="text-[10px] text-slate-400 font-mono block font-bold uppercase">Badges Unlocks</span>
            <span className="text-sm font-black text-amber-400">{userProfile.achievements.length} Medals</span>
          </div>
        </div>
      </div>

      {/* 2. Today's Practice Goals Rings & Challenges */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Animated Progress Ring Card */}
        <div className={`p-5 rounded-[24px] border flex items-center justify-between gap-6 ${
          isLight 
            ? 'bg-white border-slate-150 shadow-[0_4px_20px_rgba(0,0,0,0.015)] text-slate-800' 
            : 'bg-slate-900/35 border-slate-850/80 text-white'
        }`}>
          <div className="space-y-2 flex-1">
            <h3 className="font-bold text-sm tracking-tight text-slate-900 dark:text-white">Daily Workout Strategy</h3>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-450'}`}>
              Practice speaking for <span className={`${isLight ? 'text-indigo-650' : 'text-emerald-400'} font-bold`}>{userProfile.dailyMinutes} mins</span> today to secure your consistency badge.
            </p>
            <div className={`text-[11px] font-mono flex items-center gap-1.5 ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
              <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isLight ? 'bg-indigo-600' : 'bg-emerald-400'}`} />
              Focused weakness: {userProfile.weakness}
            </div>
          </div>

          {/* SVG Circular Progression Ring */}
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="40"
                cy="40"
                r="34"
                className={isLight ? 'stroke-slate-100' : 'stroke-slate-800'}
                strokeWidth="5"
                fill="transparent"
              />
              <circle
                cx="40"
                cy="40"
                r="34"
                className={`${isLight ? 'stroke-indigo-600' : 'stroke-emerald-400'} transition-all duration-1000`}
                strokeWidth="6"
                fill="transparent"
                strokeDasharray="213.6"
                strokeDashoffset={213.6 - (213.6 * progressRatio) / 100}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs font-mono font-bold">{Math.round(progressRatio)}%</span>
              <span className="text-[7.5px] text-slate-500 font-mono font-bold uppercase">XP Cap</span>
            </div>
          </div>
        </div>

        {/* Daily Challenge Promo */}
        <div className={`p-5 rounded-[24px] border flex flex-col justify-between relative overflow-hidden ${
          isLight 
            ? 'bg-indigo-50/20 border-indigo-100 text-slate-800' 
            : 'bg-indigo-950/20 border-indigo-500/15 text-white'
        }`}>
          <div className="absolute right-0 bottom-0 text-7xl select-none opacity-[0.03] text-indigo-900 font-bold">💎</div>
          <div className="space-y-1">
            <div className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-md ${
              isLight ? 'bg-indigo-100/60 text-indigo-700' : 'bg-indigo-500/10 text-indigo-400'
            }`}>
              <Sparkles className="w-3 h-3" />
              <span className="font-bold">WEEKLY TARGET</span>
            </div>
            <h4 className={`font-display font-extrabold text-sm pt-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>The Cafe Conversation Challenge</h4>
            <p className={`text-[11px] leading-relaxed ${isLight ? 'text-slate-600' : 'text-indigo-200/60'}`}>
              Maintain a natural coffee roleplay dialogue with Ethan for 5 turns. Earn extra <span className={`${isLight ? 'text-indigo-700 font-bold' : 'text-amber-450 font-bold'}`}>+50 XP</span>.
            </p>
          </div>
          <button 
            type="button"
            onClick={() => onNavigateToSection('practice')}
            className={`mt-4 p-2 rounded-xl text-xs font-bold text-center transition-all flex items-center justify-center gap-1.5 border ${
              isLight 
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600 shadow-xs' 
                : 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border-indigo-500/15'
            }`}
          >
            <span>Activate Challenge NOW</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      {/* Personalized GenAI Speaking Assessment Roadmap block */}
      {userProfile.assessmentPlan && (
        <div className={`p-6 rounded-[24px] border relative overflow-hidden transition-all ${
          isLight 
            ? 'bg-linear-to-tr from-indigo-50/50 via-slate-50 to-emerald-50/35 border-indigo-100/90 text-slate-800' 
            : 'bg-linear-to-tr from-slate-900 via-indigo-950/20 to-slate-900 border-indigo-500/10 text-white'
        }`}>
          <div className="flex items-center gap-2 mb-4">
            <div className={`p-2 rounded-xl shrink-0 ${isLight ? 'bg-indigo-100 text-indigo-600' : 'bg-indigo-950/60 text-indigo-450'}`}>
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`font-display font-black text-sm leading-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>Your Personalized Fluency Roadmap</h3>
              <p className="text-[10px] text-slate-400">Compiled by AI Coach • Diagnostic Complete</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Column: Weaknesses list & Timetable */}
            <div className="space-y-3">
              <div className={`p-3 rounded-2xl border ${isLight ? 'bg-white border-slate-150' : 'bg-slate-950/40 border-slate-900/50'}`}>
                <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block tracking-wider">Estimated Milestones Timeline</span>
                <span className={`text-[11px] font-extrabold block mt-0.5 ${isLight ? 'text-indigo-700' : 'text-emerald-400'}`}>{userProfile.assessmentPlan.estimatedTimeline}</span>
              </div>

              <div className={`p-3 rounded-2xl border space-y-1.5 ${isLight ? 'bg-white border-slate-150' : 'bg-slate-950/40 border-slate-900/50'}`}>
                <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block tracking-wider">Identified Areas of Improvement</span>
                <ul className="space-y-1 text-[10px] font-semibold">
                  {userProfile.assessmentPlan.weaknesses.map((w, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 leading-snug">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                      <span className={isLight ? 'text-slate-650' : 'text-slate-300'}>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right Column: Mini score table */}
            <div className={`p-4 rounded-2xl border space-y-2.5 ${isLight ? 'bg-white border-slate-150' : 'bg-slate-950/40 border-slate-900/50'}`}>
              <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block tracking-wider">Assessed Skills Level Breakdown</span>
              
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[11px] font-medium text-slate-300">
                <div className="space-y-0.5">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>Pronunciation</span>
                    <span className={`font-mono font-bold ${isLight ? 'text-indigo-700' : 'text-white'}`}>{userProfile.assessmentPlan.scores.pronunciation}%</span>
                  </div>
                  <div className="h-1 bg-slate-950/40 rounded-full overflow-hidden"><div className="h-full bg-emerald-450" style={{ width: `${userProfile.assessmentPlan.scores.pronunciation}%` }} /></div>
                </div>

                <div className="space-y-0.5">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className={isLight ? 'text-slate-650' : 'text-slate-400'}>Grammar Accuracy</span>
                    <span className={`font-mono font-bold ${isLight ? 'text-indigo-700' : 'text-white'}`}>{userProfile.assessmentPlan.scores.grammar}%</span>
                  </div>
                  <div className="h-1 bg-slate-950/40 rounded-full overflow-hidden"><div className="h-full bg-emerald-450" style={{ width: `${userProfile.assessmentPlan.scores.grammar}%` }} /></div>
                </div>

                <div className="space-y-0.5">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className={isLight ? 'text-slate-650' : 'text-slate-400'}>Sentence Fluency</span>
                    <span className={`font-mono font-bold ${isLight ? 'text-indigo-700' : 'text-white'}`}>{userProfile.assessmentPlan.scores.fluency}%</span>
                  </div>
                  <div className="h-1 bg-slate-950/40 rounded-full overflow-hidden"><div className="h-full bg-emerald-450" style={{ width: `${userProfile.assessmentPlan.scores.fluency}%` }} /></div>
                </div>

                <div className="space-y-0.5">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className={isLight ? 'text-slate-650' : 'text-slate-400'}>Lexical Variety</span>
                    <span className={`font-mono font-bold ${isLight ? 'text-indigo-700' : 'text-white'}`}>{userProfile.assessmentPlan.scores.vocabulary}%</span>
                  </div>
                  <div className="h-1 bg-slate-950/40 rounded-full overflow-hidden"><div className="h-full bg-emerald-450" style={{ width: `${userProfile.assessmentPlan.scores.vocabulary}%` }} /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Recommended Starter Conversations */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className={`font-display font-extrabold text-sm flex items-center gap-1.5 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
            <Trophy className={`w-4 h-4 ${isLight ? 'text-indigo-600' : 'text-emerald-400'}`} />
            <span>Recommended Practices (Free)</span>
          </h3>
          <button 
            type="button"
            onClick={() => onNavigateToSection('practice')}
            className={`text-[10px] font-mono font-black uppercase tracking-wider ${isLight ? 'text-indigo-600 hover:underline' : 'text-slate-400 hover:text-emerald-400'}`}
          >
            See All 100+ Sessions
          </button>
        </div>

        <div className="space-y-2.5">
          {recommended.map((sess) => (
            <div
              key={sess.id}
              onClick={() => onStartSession(sess)}
              className={`p-4 rounded-[22px] border cursor-pointer transition-all flex items-center justify-between gap-4 ${
                isLight 
                  ? 'bg-white border-slate-150 hover:border-indigo-300 hover:scale-[1.005] hover:shadow-xs text-slate-800' 
                  : 'bg-slate-900/60 border-slate-850/80 hover:border-slate-700/80 text-white'
              }`}
            >
              <div className="space-y-1 max-w-[80%]">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[9px] px-2 py-0.5 rounded-md font-bold font-mono ${
                    isLight ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-950 text-emerald-300'
                  }`}>
                    {sess.category}
                  </span>
                  <span className="text-[9px] text-slate-405 font-mono">
                    {sess.difficulty}
                  </span>
                </div>
                <h4 className={`font-display font-extrabold text-xs leading-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {sess.title}
                </h4>
                <p className={`text-[10px] leading-snug truncate ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                  {sess.description}
                </p>
              </div>
              <div className={`p-2 px-3 text-[10px] font-black rounded-xl shrink-0 flex items-center gap-1 border ${
                isLight 
                  ? 'bg-slate-50 hover:bg-indigo-50 border-slate-200 text-indigo-700' 
                  : 'bg-slate-950 hover:bg-slate-900 border-slate-800 text-emerald-400'
              }`}>
                <span>Start</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Weekly Achievements Badges */}
      <div className={`p-5 rounded-[24px] border space-y-3 ${
        isLight ? 'bg-white border-slate-150 shadow-xs' : 'bg-slate-900/35 border-slate-850/80'
      }`}>
        <h4 className={`text-xs font-bold uppercase font-mono flex items-center gap-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
          <Award className="w-3.5 h-3.5 text-amber-500" />
          Selected Speaking Achievements
        </h4>
        <div className="flex flex-wrap gap-2.5 pt-1">
          {[
            { tag: 'Explorer Badge', won: true, icon: '🚀' },
            { tag: 'Starter Streak', won: true, icon: '🔥' },
            { tag: 'Fluency Titan', won: false, icon: '🎙️' },
            { tag: 'Mistake Free Hero', won: false, icon: '👑' },
          ].map((badge) => (
            <div 
              key={badge.tag}
              className={`flex items-center gap-1.5 p-1.5 px-3 rounded-full text-[10px] border font-sans ${
                badge.won 
                  ? 'bg-amber-500/10 border-amber-500/20 text-amber-600 font-semibold' 
                  : isLight ? 'bg-slate-50 border-slate-150 text-slate-400' : 'bg-slate-950/20 border-slate-900 text-slate-500'
              }`}
            >
              <span>{badge.icon}</span>
              <span className="font-semibold">{badge.tag}</span>
              {badge.won && <Check className="w-3 h-3 text-amber-500 stroke-[3]" />}
            </div>
          ))}
        </div>
      </div>

      {/* 5. Ambient AI Motivation Card */}
      <div className={`p-5 rounded-[24px] border italic text-xs text-center flex items-center justify-center gap-3 ${
        isLight ? 'bg-slate-100/50 border-slate-200 text-slate-600' : 'bg-slate-950 border-slate-900/80 text-slate-400'
      }`}>
        <Quote className={`w-5 h-5 shrink-0 ${isLight ? 'text-indigo-600/60' : 'text-emerald-500/60'}`} />
        <span className="leading-relaxed font-sans font-medium">"{currentQuote}"</span>
      </div>

    </div>
  );
}
