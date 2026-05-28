import React, { useState } from 'react';
import { UserProfile } from '../types';
import { Sparkles, ArrowRight, Check, BookOpen, Clock, Target, Shield, Heart, Zap, Mic, Play } from 'lucide-react';
import OnboardingAssessment from './OnboardingAssessment';

interface AuthScreenProps {
  onComplete: (profile: UserProfile) => void;
  theme?: 'dark' | 'light';
  setTheme?: (t: 'dark' | 'light') => void;
}

export default function AuthScreen({ onComplete, theme = 'dark', setTheme }: AuthScreenProps) {
  const [mode, setMode] = useState<'welcome' | 'login' | 'signup' | 'onboarding' | 'assessment'>('welcome');
  const [tempProfile, setTempProfile] = useState<UserProfile | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  
  // Onboarding states
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [goals, setGoals] = useState<string[]>(['Daily conversation']);
  const [dailyMinutes, setDailyMinutes] = useState(20);
  const [preferredTime, setPreferredTime] = useState<'Morning' | 'Afternoon' | 'Evening' | 'Night'>('Evening');
  const [weakness, setWeakness] = useState('Vocabulary');
  const [coachStyle, setCoachStyle] = useState<'Friendly' | 'Strict teacher' | 'Motivational' | 'Casual friend'>('Friendly');
  const [selectedVoiceId, setSelectedVoiceId] = useState('char-emma');

  const handleGuestEntry = () => {
    setFullName('Guest Explorer');
    setEmail('guest@fluentora.ai');
    setMode('onboarding');
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFullName(email.split('@')[0] || 'Learner');
    setMode('onboarding');
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMode('onboarding');
  };

  const toggleGoal = (goal: string) => {
    if (goals.includes(goal)) {
      setGoals(goals.filter(g => g !== goal));
    } else {
      setGoals([...goals, goal]);
    }
  };

  const finishOnboarding = () => {
    const mockProfile: UserProfile = {
      uid: 'uid_' + Math.random().toString(36).substr(2, 9),
      email: email || 'learner@fluentora.ai',
      displayName: fullName || 'Fluentora Star',
      isGuest: email.includes('guest') || !email,
      level,
      goals,
      dailyMinutes,
      preferredTime,
      weakness,
      coachStyle,
      selectedVoiceId,
      streak: 1,
      xp: 120, // free starter points
      sessionsCompleted: 0,
      membershipPlan: 'free',
      achievements: ['First Milestone', 'Pioneer Badge'],
      joinedDate: new Date().toLocaleDateString()
    };
    setTempProfile(mockProfile);
    setMode('assessment');
  };

  if (mode === 'assessment' && tempProfile) {
    return (
      <OnboardingAssessment 
        userProfile={tempProfile} 
        onComplete={onComplete}
        theme="dark"
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between py-6 px-4 font-sans selection:bg-emerald-500 selection:text-slate-950">
      
      {/* Background ambient circular gradients for premium look */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[60%] bg-emerald-900/10 rounded-full blur-[160px]" />
        <div className="absolute bottom-[-10%] right-[-20%] w-[80%] h-[60%] bg-indigo-900/15 rounded-full blur-[160px]" />
      </div>

      {/* Header */}
      <header className="w-full max-w-md mx-auto flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-linear-to-tr from-emerald-400 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/10">
            <Mic className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl tracking-tight bg-linear-to-r from-emerald-400 via-teal-300 to-indigo-400 bg-clip-text text-transparent">
              Fluentora AI
            </h1>
          </div>
        </div>
        <div className="text-xs font-mono text-emerald-400/80 bg-emerald-950/40 border border-emerald-900/30 px-2.5 py-1 rounded-full">
          v1.2 (Active Coaching)
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full max-w-md mx-auto flex flex-col justify-center my-6 z-10">
        
        {/* =============== WELCOME SCREEN =============== */}
        {mode === 'welcome' && (
          <div className="space-y-8 animate-fade-in">
            <div className="space-y-4 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/50 border border-emerald-500/25 text-emerald-300 text-xs font-medium">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>AI Speaking Tutor Available</span>
              </div>
              <h2 className="font-display text-4xl font-bold tracking-tight text-white leading-tight">
                Speak English <span className="bg-linear-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">Confidently</span> with your Coach.
              </h2>
              <p className="text-sm text-slate-400 font-sans leading-relaxed">
                Elite pronunciation analysis, structured IELTS mock roleplays, and interactive conversational feedback powered by the advanced Gemini module.
              </p>
            </div>

            {/* Premium UI/UX visual features representation */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-900/65 border border-slate-800/80 flex items-start gap-3">
                <div className="p-1.5 rounded-lg bg-emerald-950/60 text-emerald-400 shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">Daily Streaks</h4>
                  <p className="text-[10px] text-slate-400">Keep up with 15-min habits</p>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900/65 border border-slate-800/80 flex items-start gap-3">
                <div className="p-1.5 rounded-lg bg-indigo-950/60 text-indigo-400 shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">CEFR Grading</h4>
                  <p className="text-[10px] text-slate-400">Instant AI score alignment</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3 pt-2">
              <button 
                id="btn-signup-flow"
                onClick={() => setMode('signup')}
                className="w-full py-4 px-6 bg-linear-to-r from-emerald-500 to-teal-400 text-slate-950 rounded-2xl font-bold text-sm tracking-wide shadow-xl shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <span>Get Started for Free</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button 
                id="btn-login"
                onClick={() => setMode('login')}
                className="w-full py-3.5 px-6 rounded-2xl bg-slate-900 border border-slate-800/80 hover:bg-slate-800/40 text-slate-200 font-semibold text-sm transition-all text-center"
              >
                Sign In with Email
              </button>

              <button 
                id="btn-guest-flow"
                onClick={handleGuestEntry}
                className="w-full py-3 px-6 text-sm font-medium text-slate-400 hover:text-emerald-400 text-center block transition-colors"
              >
                Launch Companion (Guest Mode)
              </button>
            </div>
          </div>
        )}

        {/* =============== SIGN IN SCREEN =============== */}
        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-6 animate-fade-in">
            <div className="space-y-2">
              <h3 className="font-display text-2xl font-bold">Welcome Back</h3>
              <p className="text-xs text-slate-400">Enter details to sync your personal IELTS or interview blueprints.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
                <input 
                  type="email" 
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl focus:border-emerald-500/50 focus:outline-hidden text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
                <input 
                  type="password" 
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl focus:border-emerald-500/50 focus:outline-hidden text-sm"
                />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/10 transition-all"
            >
              Sign In
            </button>

            <div className="text-center">
              <button 
                type="button"
                onClick={() => setMode('signup')}
                className="text-xs text-slate-400 hover:text-white transition-colors"
              >
                Don't have an account? <span className="text-emerald-400 font-semibold">Sign Up</span>
              </button>
            </div>
          </form>
        )}

        {/* =============== SIGN UP SCREEN =============== */}
        {mode === 'signup' && (
          <form onSubmit={handleSignupSubmit} className="space-y-6 animate-fade-in">
            <div className="space-y-2">
              <h3 className="font-display text-2xl font-bold">Create Fluentora Account</h3>
              <p className="text-xs text-slate-400">Join over 12,000+ active scholars practicing spoken fluency worldwide.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="Alex Mercer"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl focus:border-emerald-500/50 focus:outline-hidden text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
                <input 
                  type="email" 
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl focus:border-emerald-500/50 focus:outline-hidden text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Choose Password</label>
                <input 
                  type="password" 
                  required
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl focus:border-emerald-500/50 focus:outline-hidden text-sm"
                />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/10 transition-all"
            >
              Configure AI Blueprint
            </button>

            <button 
              type="button"
              onClick={handleGuestEntry}
              className="w-full py-3 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-xs font-semibold text-slate-300 transition-all text-center"
            >
              Or Continue as Guest
            </button>

            <div className="text-center">
              <button 
                type="button"
                onClick={() => setMode('login')}
                className="text-xs text-slate-400 hover:text-white transition-colors"
               >
                Already have an account? <span className="text-emerald-400 font-semibold">Sign In</span>
              </button>
            </div>
          </form>
        )}

        {/* =============== ONBOARDING STEP-BY-STEP FLOW =============== */}
        {mode === 'onboarding' && (
          <div className="space-y-6 animate-fade-in bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 backdrop-blur-md">
            
            {/* Step indicators */}
            <div className="flex items-center justify-between mb-4">
              <div className="text-xs font-mono text-emerald-400">
                Blueprint Setup: Step {onboardingStep} of 7
              </div>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                  <div 
                    key={num}
                    className={`h-1.5 rounded-full transition-all duration-300 ${onboardingStep === num ? 'w-6 bg-emerald-400' : 'w-2 bg-slate-800'}`}
                  />
                ))}
              </div>
            </div>

            {/* STEP 1: Level */}
            {onboardingStep === 1 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold font-display leading-tight">What is your current English level?</h3>
                <p className="text-xs text-slate-400">Our AI coach selects grammar complexity matching your current level.</p>
                <div className="space-y-2 pt-2">
                  {[
                    { val: 'Beginner', desc: 'Can introduce myself and understand basic routine objects.' },
                    { val: 'Intermediate', desc: 'Can exchange views easily on work, literature, and general facts.' },
                    { val: 'Advanced', desc: 'Can discuss highly complex fields and write academic papers.' }
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setLevel(opt.val as any)}
                      className={`w-full p-4 rounded-xl text-left border transition-all ${level === opt.val ? 'bg-emerald-950/40 border-emerald-500/80 text-white' : 'bg-slate-950/40 border-slate-800 hover:border-slate-700 text-slate-300'}`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-sm block">{opt.val}</span>
                        {level === opt.val && <Check className="w-4 h-4 text-emerald-400" />}
                      </div>
                      <span className="text-[11px] text-slate-400 leading-snug block">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 2: Goal */}
            {onboardingStep === 2 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold font-display leading-tight">Why do you want to improve English?</h3>
                <p className="text-xs text-slate-400">Select all that apply. This populates specialized scenarios.</p>
                <div className="grid grid-cols-1 gap-2 pt-2">
                  {[
                    'Job interviews',
                    'Daily conversation',
                    'IELTS speaking prep',
                    'Study abroad opportunities',
                    'Business communication',
                    'Leisure & Travel'
                  ].map((goalOption) => {
                    const active = goals.includes(goalOption);
                    return (
                      <button
                        key={goalOption}
                        type="button"
                        onClick={() => toggleGoal(goalOption)}
                        className={`w-full p-3.5 rounded-xl text-sm font-semibold flex items-center justify-between border transition-all ${active ? 'bg-indigo-950/40 border-indigo-500 text-white' : 'bg-slate-950/40 border-slate-800 hover:border-slate-700 text-slate-400'}`}
                      >
                        <span>{goalOption}</span>
                        <div className={`w-4 h-4 rounded flex items-center justify-center border ${active ? 'border-indigo-400 bg-indigo-500 text-slate-950' : 'border-slate-700'}`}>
                          {active && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 3: Duration */}
            {onboardingStep === 3 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold font-display leading-tight">Daily speaking workout goal?</h3>
                <p className="text-xs text-slate-400">Consistency beats intensity. Set a recurring goal.</p>
                <div className="space-y-2 pt-2">
                  {[
                    { mins: 10, tag: 'Beginner habits', intensity: 'Easy' },
                    { mins: 20, tag: 'Standard focus', intensity: 'Moderate' },
                    { mins: 30, tag: 'Fast-track fluent', intensity: 'Serious' },
                    { mins: 60, tag: 'Extreme immersion', intensity: 'Intense' },
                  ].map((timeOption) => (
                    <button
                      key={timeOption.mins}
                      type="button"
                      onClick={() => setDailyMinutes(timeOption.mins)}
                      className={`w-full p-4 rounded-xl text-left border transition-all ${dailyMinutes === timeOption.mins ? 'bg-emerald-950/40 border-emerald-500/80 text-white' : 'bg-slate-950/40 border-slate-800 hover:border-slate-700 text-slate-300'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm block">{timeOption.mins} Minutes / day</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${dailyMinutes === timeOption.mins ? 'bg-emerald-900/50 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                          {timeOption.intensity}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 mt-0.5 block">{timeOption.tag}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 4: Preferred learning time */}
            {onboardingStep === 4 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold font-display leading-tight">Preferred learning time?</h3>
                <p className="text-xs text-slate-400">We send micro-notifications to remind you at this block.</p>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  {[
                    { label: 'Morning', icon: '🌅', hrs: '6:00 AM - 12:00 PM' },
                    { label: 'Afternoon', icon: '☀️', hrs: '12:00 PM - 5:00 PM' },
                    { label: 'Evening', icon: '🌇', hrs: '5:00 PM - 9:00 PM' },
                    { label: 'Night', icon: '🌙', hrs: '9:00 PM - 12:00 AM' },
                  ].map((pTime) => (
                    <button
                      key={pTime.label}
                      type="button"
                      onClick={() => setPreferredTime(pTime.label as any)}
                      className={`p-4 rounded-xl text-left border transition-all flex flex-col gap-2 ${preferredTime === pTime.label ? 'bg-indigo-950/40 border-indigo-500 text-white' : 'bg-slate-950/40 border-slate-800 hover:border-slate-700 text-slate-400'}`}
                    >
                      <span className="text-2xl">{pTime.icon}</span>
                      <div>
                        <span className="font-bold text-sm block">{pTime.label}</span>
                        <span className="text-[9px] text-slate-500 block">{pTime.hrs}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 5: Weakness */}
            {onboardingStep === 5 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold font-display leading-tight">What is your biggest weakness?</h3>
                <p className="text-xs text-slate-400">The AI coach gives dedicated guidance during corrections on this element.</p>
                <div className="space-y-2 pt-2">
                  {[
                    { name: 'Pronunciation & Accent', desc: 'I struggle with word stress and phonetics.' },
                    { name: 'Grammatical Accuracy', desc: 'I consistently mix tenses or swap dynamic objects.' },
                    { name: 'Confidence & Shyness', desc: 'I freeze up or translate in my head first.' },
                    { name: 'Sophisticated Vocabulary', desc: 'I use the same simple words repeatedly.' },
                    { name: 'Sentence Flow & Fluency', desc: 'My delivery has heavy gaps and stutter transitions.' }
                  ].map((weak) => (
                    <button
                      key={weak.name}
                      type="button"
                      onClick={() => setWeakness(weak.name)}
                      className={`w-full p-3.5 rounded-xl text-left border transition-all flex items-center justify-between ${weakness === weak.name ? 'bg-emerald-950/40 border-emerald-500/80 text-white' : 'bg-slate-950/40 border-slate-800 hover:border-slate-700 text-slate-300'}`}
                    >
                      <div>
                        <span className="font-bold text-sm block">{weak.name}</span>
                        <span className="text-[10px] text-slate-400 leading-tight block">{weak.desc}</span>
                      </div>
                      {weakness === weak.name && <Check className="w-4 h-4 text-emerald-400" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 6: Coach Style */}
            {onboardingStep === 6 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold font-display leading-tight">Choose your AI coaching style</h3>
                <p className="text-xs text-slate-400">Determine how the AI treats your mistakes and structures lessons.</p>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  {[
                    { style: 'Friendly', desc: 'Loves conversation, gives lighthearted tips.', emoji: '😇' },
                    { style: 'Strict teacher', desc: 'Stops and corrects every tiny syntax mistake immediately.', emoji: '🧐' },
                    { style: 'Motivational', desc: 'Boosts your confidence with relentless praise.', emoji: '🚀' },
                    { style: 'Casual friend', desc: 'Talks with typical slang and relaxed colloquial terms.', emoji: '🥤' }
                  ].map((item) => (
                    <button
                      key={item.style}
                      type="button"
                      onClick={() => setCoachStyle(item.style as any)}
                      className={`p-4 rounded-xl text-left border transition-all flex flex-col justify-between h-32 ${coachStyle === item.style ? 'bg-emerald-950/40 border-emerald-500/80 text-white' : 'bg-slate-950/40 border-slate-800 hover:border-slate-700 text-slate-400'}`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="text-2xl">{item.emoji}</span>
                        {coachStyle === item.style && <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                      </div>
                      <div>
                        <span className="font-bold text-sm block">{item.style}</span>
                        <span className="text-[9px] text-slate-500 mt-0.5 line-clamp-2 leading-tight block">{item.desc}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 7: Voice Picker Quick Preview */}
            {onboardingStep === 7 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold font-display leading-tight">Select your starting voice character</h3>
                <p className="text-xs text-slate-400">You can easily switch your speaking partner inside your dashboard at any time.</p>
                
                <div className="space-y-2 pt-2">
                  {[
                    { id: 'char-emma', name: 'Emma', detail: 'UK Cambridge • Gentle Tutor', sample: 'Hello! Let\'s practice speaking today.' },
                    { id: 'char-sophia', name: 'Sophia', detail: 'US California • Business Focus', sample: 'Hi, excited to review interview structures.' },
                    { id: 'char-ethan', name: 'Ethan', detail: 'Canadian Accent • Motivator', sample: 'Awesome! Let\'s crush this standard challenge!' }
                  ].map((voiceOpt) => (
                    <div 
                      key={voiceOpt.id}
                      onClick={() => setSelectedVoiceId(voiceOpt.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${selectedVoiceId === voiceOpt.id ? 'bg-emerald-950/40 border-emerald-500/80' : 'bg-slate-950/40 border-slate-800'}`}
                    >
                      <div>
                        <span className="text-xs font-bold text-white block">{voiceOpt.name}</span>
                        <span className="text-[10px] text-slate-400 block">{voiceOpt.detail}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            // Web Speech Trigger for preview
                            try {
                              const synth = window.speechSynthesis;
                              synth.cancel();
                              const text = voiceOpt.sample;
                              const utterance = new SpeechSynthesisUtterance(text);
                              utterance.lang = voiceOpt.id === 'char-emma' ? 'en-GB' : 'en-US';
                              synth.speak(utterance);
                            } catch (err) {}
                          }}
                          className="p-1 px-2.5 bg-slate-800 hover:bg-slate-700 text-[10px] font-mono rounded-lg text-emerald-400 flex items-center gap-1.5"
                        >
                          <Play className="w-3 h-3 fill-emerald-400 text-emerald-400" /> Play Pitch
                        </button>
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${selectedVoiceId === voiceOpt.id ? 'border-emerald-400 bg-emerald-500' : 'border-slate-800'}`}>
                          {selectedVoiceId === voiceOpt.id && <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation inside Onboarding */}
            <div className="flex gap-4 pt-4 border-t border-slate-800">
              {onboardingStep > 1 && (
                <button
                  type="button"
                  onClick={() => setOnboardingStep(onboardingStep - 1)}
                  className="px-4 py-3 bg-slate-950 hover:bg-slate-900 border border-slate-800 rounded-xl text-sm font-semibold flex-1 transition-all"
                >
                  Back
                </button>
              )}
              {onboardingStep < 7 ? (
                <button
                  type="button"
                  onClick={() => setOnboardingStep(onboardingStep + 1)}
                  className="px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-sm flex-1 transition-all flex items-center justify-center gap-1"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishOnboarding}
                  className="px-4 py-3 bg-linear-to-r from-emerald-500 to-indigo-500 text-slate-950 font-black rounded-xl text-sm flex-1 transition-all text-center animate-pulse"
                >
                  Enter Fluentora Panel
                </button>
              )}
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="w-full text-center text-[10px] text-slate-500 z-10">
        By continuing, you agree to Fluentora's high-fidelity terms & offline-first storage metrics.
      </footer>
    </div>
  );
}
