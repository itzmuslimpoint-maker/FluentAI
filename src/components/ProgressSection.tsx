import React from 'react';
import { UserProfile, SpeakingAnalytics } from '../types';
import { TrendingUp, Sparkles, BookOpen, Award, ArrowRight } from 'lucide-react';

interface ProgressSectionProps {
  userProfile: UserProfile;
  theme?: 'dark' | 'light';
  lastAnalytics: SpeakingAnalytics | null;
  onNavigateToSection: (section: string) => void;
}

export default function ProgressSection({ userProfile, theme = 'light', lastAnalytics, onNavigateToSection }: ProgressSectionProps) {
  const isLight = theme === 'light';

  // Custom mock progression history for robust aesthetic dashboard
  const historicalScores = [
    { label: 'Fluency & Flow', score: lastAnalytics?.fluencyScore || 84, color: isLight ? 'bg-indigo-650' : 'bg-emerald-400' },
    { label: 'Pronunciation Accuracy', score: lastAnalytics?.pronunciationScore || 78, color: isLight ? 'bg-indigo-500' : 'bg-indigo-400' },
    { label: 'Vocabulary Diversity', score: lastAnalytics?.vocabularyScore || 81, color: isLight ? 'bg-indigo-600' : 'bg-teal-400' },
    { label: 'Grammar Precision', score: lastAnalytics?.grammarScore || 85, color: isLight ? 'bg-indigo-550' : 'bg-indigo-450' },
    { label: 'Confidence Score', score: lastAnalytics?.confidenceScore || 90, color: isLight ? 'bg-indigo-700' : 'bg-amber-400' }
  ];

  return (
    <div className="space-y-6 animate-fade-in p-1">
      
      {/* 1. Summary Metrics Banner */}
      <div className="grid grid-cols-2 gap-3.5">
        <div className={`p-4 rounded-3xl border flex flex-col justify-between h-28 ${
          isLight ? 'bg-white border-slate-150 shadow-xs text-slate-800' : 'bg-slate-900/40 border-slate-850 text-white'
        }`}>
          <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Completed Scenarios</span>
          <div>
            <span className={`text-3xl font-display font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {userProfile.sessionsCompleted + (lastAnalytics ? 1 : 0) + 4}
            </span>
            <span className={`text-[10px] font-mono block mt-0.5 ${isLight ? 'text-indigo-650 font-semibold' : 'text-emerald-400'}`}>Active Scholar Standard</span>
          </div>
        </div>
        <div className={`p-4 rounded-3xl border flex flex-col justify-between h-28 ${
          isLight ? 'bg-white border-slate-150 shadow-xs text-slate-800' : 'bg-slate-900/40 border-slate-850 text-white'
        }`}>
          <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">Total Reward XP</span>
          <div>
            <span className={`text-3xl font-display font-black ${isLight ? 'text-indigo-600' : 'text-amber-500'}`}>{userProfile.xp}</span>
            <span className="text-[10px] text-slate-450 block mt-0.5">Rank: Daily Immersionist</span>
          </div>
        </div>
      </div>

      {/* 2. Interactive Speaking Performance Grid */}
      <div className={`p-5 rounded-3xl border space-y-4 ${
        isLight ? 'bg-white border-slate-150 shadow-xs text-slate-800' : 'bg-slate-900/45 border-slate-850 text-white'
      }`}>
        <div className="flex items-center justify-between">
          <h3 className={`font-display font-extrabold text-sm flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
            <TrendingUp className={`w-4 h-4 ${isLight ? 'text-indigo-650' : 'text-emerald-400'}`} />
            CEFR Fluency Matrix
          </h3>
          <span className="text-[10px] text-slate-400 font-mono">Synced live with Gemini Voice</span>
        </div>

        <div className="space-y-4 pt-1">
          {historicalScores.map((item) => (
            <div key={item.label} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className={`font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>{item.label}</span>
                <span className={`font-bold font-mono ${isLight ? 'text-indigo-600' : 'text-emerald-400'}`}>{item.score}%</span>
              </div>
              <div className={`w-full rounded-full h-2 border ${isLight ? 'bg-slate-100 border-slate-200/50' : 'bg-slate-950/60 border-slate-900'}`}>
                <div 
                  className={`h-full rounded-full transition-all duration-1000 ${item.color}`}
                  style={{ width: `${item.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Speaking Analytics Report */}
      {lastAnalytics ? (
        <div className="space-y-4">
          <div className={`p-5 rounded-3xl border space-y-3 ${
            isLight ? 'bg-indigo-50/15 border-indigo-100 text-slate-800' : 'bg-emerald-950/15 border-emerald-500/20 text-white'
          }`}>
            <div className="flex items-center justify-between">
              <span className={`inline-flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-full ${
                isLight ? 'bg-indigo-100 text-indigo-750 font-bold' : 'bg-emerald-900/50 text-emerald-300'
              }`}>
                <Sparkles className={`w-3.5 h-3.5 ${isLight ? 'text-indigo-650' : 'text-emerald-400'}`} />
                Live Coach Speech Assessment
              </span>
              <span className="text-[10px] text-slate-405 font-mono font-bold">{lastAnalytics.speakingSpeed} Words / Min</span>
            </div>
            
            <p className={`text-xs leading-relaxed font-sans ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              {lastAnalytics.overallFeedback}
            </p>

            {/* Micro details */}
            <div className={`grid grid-cols-2 gap-2 border-t pt-3 text-[10px] font-mono ${isLight ? 'border-indigo-100/55 text-slate-500' : 'border-slate-905/50 text-slate-400'}`}>
              <div>
                ⚠️ Redundant words noted: <span className={`font-semibold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{lastAnalytics.fillerWords.slice(0, 3).join(', ')}</span>
              </div>
              <div>
                ⏱️ Brief pause sequences: <span className={`font-semibold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{lastAnalytics.pauseCount}</span>
              </div>
            </div>
          </div>

          {/* Grammar comparisons (Red vs Green) */}
          <div className="space-y-2.5">
            <h4 className={`text-xs font-bold font-mono ${isLight ? 'text-slate-700' : 'text-slate-400'}`}>Sentence Corrections Breakdown:</h4>
            
            {lastAnalytics.sentenceEvaluations.length > 0 ? (
              lastAnalytics.sentenceEvaluations.map((evalItem, i) => (
                <div key={i} className={`p-4 rounded-3xl border space-y-3 ${
                  isLight ? 'bg-white border-slate-150 shadow-xs' : 'bg-slate-900/35 border-slate-855 text-white'
                }`}>
                  <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                    <span>EVALUATION BLOCK #{i + 1}</span>
                    <span className={`font-bold ${isLight ? 'text-indigo-650' : 'text-emerald-400'}`}>Accuracy match: {evalItem.score}%</span>
                  </div>
                  
                  <div className="space-y-1.5 text-xs">
                    {/* Red block: what user said */}
                    <div className={`p-2.5 rounded-xl font-mono leading-relaxed border ${
                      isLight ? 'text-red-700 bg-red-50/50 border-red-100' : 'text-red-400 bg-red-950/10 border-red-500/10'
                    }`}>
                      ❌ <span className="font-sans text-[11px] font-medium">{evalItem.original}</span>
                    </div>

                    {/* Green block: what user should say */}
                    <div className={`p-2.5 rounded-xl font-mono leading-relaxed border ${
                      isLight ? 'text-emerald-700 bg-emerald-50/50 border-emerald-100' : 'text-emerald-400 bg-emerald-950/10 border-emerald-500/10'
                    }`}>
                      ✅ <span className="font-sans text-[11px] font-bold">{evalItem.fixed}</span>
                    </div>
                  </div>

                  <p className={`text-[10px] leading-relaxed italic ${isLight ? 'text-slate-500' : 'text-slate-450'}`}>
                    💡 <span className={`font-semibold ${isLight ? 'text-indigo-700' : 'text-slate-300'}`}>Tip from Supervisor:</span> {evalItem.comment}
                  </p>
                </div>
              ))
            ) : (
              <div className={`text-center py-5 border rounded-3xl text-xs ${
                isLight ? 'bg-white border-slate-150 text-slate-505' : 'bg-slate-900/35 border-slate-850 text-slate-500'
              }`}>
                No typed responses submitted in last practice chat. Try typing custom responses to test real-time grammatical corrections!
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className={`p-8 rounded-3xl border text-center space-y-4 ${
          isLight ? 'bg-white border-slate-150 shadow-xs' : 'bg-slate-900/35 border-slate-850/80'
        }`}>
          <BookOpen className="w-10 h-10 text-slate-450 mx-auto" />
          <div className="space-y-1">
            <h4 className={`font-display font-extrabold text-sm ${isLight ? 'text-slate-900' : 'text-white'}`}>No active session completed yet</h4>
            <p className={`text-xs max-w-xs mx-auto ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Finish a speaking scenario in the PracticeScenarios category to unlock detailed CEFR correction matrices and interactive grammatical evaluations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToSection('practice')}
            className={`p-2.5 px-6 font-bold text-xs rounded-xl transition-all shadow-xs ${
              isLight ? 'bg-indigo-600 hover:bg-indigo-705 text-white' : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950'
            }`}
          >
            Launch Speaking Partner Scenarios
          </button>
        </div>
      )}

      {/* Calendar Habit tracking card */}
      <div className={`p-5 rounded-3xl border space-y-3.5 ${
        isLight ? 'bg-white border-slate-150 shadow-xs' : 'bg-slate-900/35 border-slate-850/80'
      }`}>
        <div>
          <h4 className={`text-xs font-bold font-mono uppercase ${isLight ? 'text-slate-700' : 'text-slate-400'}`}>Consistency Habit Radar</h4>
          <p className="text-[10px] text-slate-400">Lock your speaking calendar blocks every single day.</p>
        </div>
        
        {/* Simple visual calendar strip */}
        <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-mono">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
            const isToday = i === 6; // Sun represents today
            let dayBox = '';
            if (isLight) {
              dayBox = isToday ? 'bg-indigo-600 text-white border-indigo-650' : i < 4 ? 'bg-indigo-50/60 border-indigo-100 text-indigo-700 font-bold' : 'bg-slate-50 border-slate-150 text-slate-350';
            } else {
              dayBox = isToday ? 'bg-emerald-500 text-slate-950 border-emerald-450' : i < 4 ? 'bg-emerald-950/25 border-emerald-900/30 text-emerald-300' : 'bg-slate-955 text-slate-500 border-slate-900';
            }
            return (
              <div key={day} className="space-y-1.5 flex flex-col items-center">
                <span className="text-slate-400 text-[9px] font-bold uppercase">{day}</span>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center border font-bold ${dayBox}`}>
                  {i < 4 || isToday ? '✓' : ' '}
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
