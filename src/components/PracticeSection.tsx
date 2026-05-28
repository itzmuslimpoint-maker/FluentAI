import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, PracticeSession, VoiceCharacter, Message, SpeakingAnalytics } from '../types';
import { VOICE_CHARACTERS } from '../data/sessions';
import { 
  Sparkles, Mic, MicOff, Play, Pause, X, ArrowLeft, ArrowRight, ShieldCheck, 
  Clock, CheckCircle, Flame, MessageSquare, AlertCircle, Headphones, Lock 
} from 'lucide-react';
import { playVoice, stopVoice, ELEVENLABS_PRESETS } from '../lib/audioService';
import { VoiceFrequencyVisualizer } from './VoiceFrequencyVisualizer';
import { useAudioVolume } from '../lib/useAudioVolume';

interface PracticeSectionProps {
  userProfile: UserProfile;
  theme?: 'dark' | 'light';
  sessions: PracticeSession[];
  onStartSession: (session: PracticeSession) => void;
  onSessionFinish: (analytics: SpeakingAnalytics, transcript: Message[], session: PracticeSession) => void;
  onTriggerUpgrade: () => void;
}

export default function PracticeSection({ 
  userProfile, 
  theme = 'light',
  sessions, 
  onStartSession, 
  onSessionFinish, 
  onTriggerUpgrade 
}: PracticeSectionProps) {
  
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [activeSession, setActiveSession] = useState<PracticeSession | null>(null);
  
  // Active call states
  const [isCalling, setIsCalling] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false); // AI speaking trigger
  const [callTimer, setCallTimer] = useState(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingReply, setIsLoadingReply] = useState(false);
  const [isListeningMic, setIsListeningMic] = useState(false);
  
  // Real-time transcripts
  const [userLiveSpeakingText, setUserLiveSpeakingText] = useState('');
  const [latestAiReplyText, setLatestAiReplyText] = useState('');
  const [isTranscriptionOn, setIsTranscriptionOn] = useState(true);

  // Dynamic glow tracking based on real/simulated audio volumes
  const speakVolume = useAudioVolume(isSpeaking, false);
  const listenVolume = useAudioVolume(isListeningMic, true);
  const activeVolume = isSpeaking ? speakVolume : (isListeningMic ? listenVolume : 0);

  const dynamicGlowStyle = (isSpeaking || isListeningMic) && activeVolume > 0 ? {
    boxShadow: `0 0 ${16 + activeVolume * 48}px ${4 + activeVolume * 18}px rgba(99, 102, 241, ${0.15 + activeVolume * 0.45})`,
    borderColor: 'rgba(99, 102, 241, 0.4)',
    transform: `scale(${1.0 + activeVolume * 0.06})`
  } : {};
  
  // Real-time voice state refs and timer refs
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const recognitionRef = useRef<any>(null);

  // Refs to avoid outdated state closures in the loop
  const isSpeakingRef = useRef(false);
  const activeSessionRef = useRef<PracticeSession | null>(null);
  const messagesRef = useRef<Message[]>([]);
  const isCallingRef = useRef(false);
  const isLoadingReplyRef = useRef(false);
  const accumulatedTranscriptRef = useRef('');
  const doneSpeakingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const longSilenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Keep refs perfectly in sync with React state
  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    isCallingRef.current = isCalling;
  }, [isCalling]);

  useEffect(() => {
    isLoadingReplyRef.current = isLoadingReply;
  }, [isLoadingReply]);

  // Filter Categories
  const categories = ['All', 'Casual', 'IELTS', 'Interview', 'Debate', 'Travel', 'Business', 'Daily'];

  const filteredSessions = sessions.filter(sess => {
    if (activeCategory === 'All') return true;
    return sess.category === activeCategory;
  });

  // Call Timer Tick
  useEffect(() => {
    if (isCalling) {
      timerRef.current = setInterval(() => {
        setCallTimer(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setCallTimer(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isCalling]);

  // Self-Healing silence prompt logic
  const resetLongSilenceTimeout = () => {
    if (longSilenceTimeoutRef.current) {
      clearTimeout(longSilenceTimeoutRef.current);
    }
    if (isCallingRef.current && !isSpeakingRef.current && !isLoadingReplyRef.current) {
      longSilenceTimeoutRef.current = setTimeout(() => {
        handleLongSilencePrompt();
      }, 18000); // Trigger prompt on 18s of user silence (more natural pacing)
    }
  };

  const handleLongSilencePrompt = () => {
    if (!isCallingRef.current || isSpeakingRef.current || isLoadingReplyRef.current) return;

    const prompts = [
      "Take your time, no rush at all.",
      "I'm still here! What are you thinking about?",
      "It's okay to pause. Whenever you're ready, just say something.",
      "Hey, still with me? Feel free to share whatever comes to mind.",
      "No pressure! You can start with something simple if you'd like.",
      "Sometimes the best way to start is just to describe what you see around you.",
      "You're doing great! Take a moment and then tell me more."
    ];
    const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];
    
    speakAI(randomPrompt);

    setMessages(prev => [...prev, {
      id: 'ai_silent_prompt_' + Date.now(),
      sender: 'ai',
      text: randomPrompt,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }]);

    setLatestAiReplyText(randomPrompt);
  };

  // Continuous speech recognition configuration & life cycle
  useEffect(() => {
    if (isCalling) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';
        rec.maxAlternatives = 1;

        // Only interrupt AI when we detect actual speech words (not just noise)
        let hasDetectedRealSpeech = false;
        let restartAttempts = 0;
        const maxRestartAttempts = 5;

        const interruptAIIfSpeaking = () => {
          if (isSpeakingRef.current && hasDetectedRealSpeech) {
            console.log("Interrupting AI voice — user started speaking");
            stopVoice();
            setIsSpeaking(false);
          }
          resetLongSilenceTimeout();
        };

        const safeRestart = (delayMs: number = 300) => {
          if (!isCallingRef.current) {
            setIsListeningMic(false);
            return;
          }
          if (restartAttempts >= maxRestartAttempts) {
            console.warn("SpeechRecognition: Max restart attempts reached. Resetting counter after delay.");
            setTimeout(() => {
              restartAttempts = 0;
              safeRestart(500);
            }, 3000);
            return;
          }
          setTimeout(() => {
            if (!isCallingRef.current) return;
            restartAttempts++;
            try {
              rec.start();
              // Reset restart counter on successful start after a short delay
              setTimeout(() => { restartAttempts = Math.max(0, restartAttempts - 1); }, 5000);
            } catch (err: any) {
              console.warn("SpeechRecognition restart failed:", err.message);
              // If it fails because it's already running, that's fine
              if (err.message?.includes('already started')) {
                restartAttempts = 0;
                return;
              }
              // Try again with a longer delay
              safeRestart(Math.min(delayMs * 2, 4000));
            }
          }, delayMs);
        };

        rec.onstart = () => {
          setIsListeningMic(true);
          hasDetectedRealSpeech = false;
          restartAttempts = 0; // Reset on successful start
          resetLongSilenceTimeout();
        };

        // Don't interrupt on raw sound — wait for actual speech/transcript
        rec.onsoundstart = () => {
          // Do nothing — we wait for onspeechstart or onresult to confirm real speech
        };

        rec.onspeechstart = () => {
          // Mark that real speech is happening, but only interrupt after we get actual words
          hasDetectedRealSpeech = true;
          // Give a tiny grace period — if AI is almost done speaking, let it finish
          setTimeout(() => {
            if (hasDetectedRealSpeech) {
              interruptAIIfSpeaking();
            }
          }, 300);
        };

        rec.onresult = (event: any) => {
          // Don't process mic input while AI is actively speaking (prevents echo/feedback loop)
          if (isSpeakingRef.current) {
            return;
          }

          hasDetectedRealSpeech = true;
          interruptAIIfSpeaking();

          let interim = '';
          let final = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const transcript = event.results[i][0].transcript;
            const confidence = event.results[i][0].confidence;
            
            if (event.results[i].isFinal) {
              // Only accept final results with reasonable confidence (> 0.3)
              // confidence is 0 in some browsers for interim, so we only filter finals
              if (confidence === undefined || confidence > 0.3) {
                final += transcript;
              }
            } else {
              interim += transcript;
            }
          }

          if (final) {
            accumulatedTranscriptRef.current += " " + final;
          }

          const currentText = (accumulatedTranscriptRef.current + " " + interim).trim();
          setUserLiveSpeakingText(currentText);

          // Clear previous final silence timeouts
          if (doneSpeakingTimeoutRef.current) {
            clearTimeout(doneSpeakingTimeoutRef.current);
          }

          // Trigger AI response after 2.2s of silence (natural conversation pause)
          doneSpeakingTimeoutRef.current = setTimeout(() => {
            const submissionText = accumulatedTranscriptRef.current.trim();
            if (submissionText.length > 2 && !isSpeakingRef.current) {
              hasDetectedRealSpeech = false;
              processUserVoiceResponseSafe(submissionText);
            }
          }, 2200);

          resetLongSilenceTimeout();
        };

        rec.onerror = (e: any) => {
          const errorType = e.error || 'unknown';
          console.warn('SpeechRecognition error:', errorType);
          
          switch (errorType) {
            case 'no-speech':
              // Browser detected no speech for too long — this is normal, just restart
              safeRestart(200);
              break;
            case 'audio-capture':
              // Mic not available — retry after a bit
              safeRestart(2000);
              break;
            case 'network':
              // Network issue — retry with backoff
              safeRestart(3000);
              break;
            case 'not-allowed':
            case 'service-not-available':
              // Permission denied or service unavailable — stop trying
              console.error("SpeechRecognition permanently failed:", errorType);
              setIsListeningMic(false);
              break;
            case 'aborted':
              // Aborted (usually by us) — restart if still in call
              safeRestart(500);
              break;
            default:
              // Unknown error — try to recover
              safeRestart(1000);
              break;
          }
        };

        rec.onend = () => {
          hasDetectedRealSpeech = false;
          // Continuous self-healing loop restart
          if (isCallingRef.current) {
            safeRestart(200);
          } else {
            setIsListeningMic(false);
          }
        };

        recognitionRef.current = rec;
        try {
          rec.start();
        } catch (err) {
          console.log("Initial SpeechRecognition launch failed:", err);
          // Try once more after a short delay
          safeRestart(1000);
        }
      } else {
        console.warn("SpeechRecognition is not supported natively in this browser.");
      }
    } else {
      // Deactivate & stop active elements
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
        } catch (e) {}
      }
      setIsListeningMic(false);
      stopVoice();
      setIsSpeaking(false);
      setUserLiveSpeakingText('');
      setLatestAiReplyText('');

      if (doneSpeakingTimeoutRef.current) clearTimeout(doneSpeakingTimeoutRef.current);
      if (longSilenceTimeoutRef.current) clearTimeout(longSilenceTimeoutRef.current);
    }

    return () => {
      if (doneSpeakingTimeoutRef.current) clearTimeout(doneSpeakingTimeoutRef.current);
      if (longSilenceTimeoutRef.current) clearTimeout(longSilenceTimeoutRef.current);
    };
  }, [isCalling]);

  // Format Time
  const formatTime = (secs: number) => {
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const currentCoach = VOICE_CHARACTERS.find(c => c.id === userProfile.selectedVoiceId) || VOICE_CHARACTERS[0];

  // AI Speech Vocalization
  const speakAI = (text: string) => {
    try {
      setIsSpeaking(true);
      
      const voicePresetMap: Record<string, string> = {
        'char-emma': 'Xb7hH8MSUJpSbSDYk0k2',    // Alice
        'char-sophia': 'hpp4J3VqNfWAUOO0d1Us',  // Bella
        'char-ethan': 'TX3LPaxmHKxFdv7VOQHJ',   // Liam
        'char-liam': 'IKne3meq5aSn9XLyUdCD',    // Charlie
        'char-noah': 'JBFqnCBsd6RMkjVDRZzb'     // George
      };

      const matchedId = voicePresetMap[currentCoach.id] || 'Xb7hH8MSUJpSbSDYk0k2';
      const currentPreset = ELEVENLABS_PRESETS.find(p => p.id === matchedId) || ELEVENLABS_PRESETS[0];

      playVoice(
        text,
        currentPreset,
        () => {
          setIsSpeaking(true);
        },
        () => {
          setIsSpeaking(false);
          // AI finished speaking, wait for user speech activity with long silence prompts
          resetLongSilenceTimeout();
        },
        (err) => {
          console.warn("ElevenLabs generation fallback in coach voice:", err);
          setIsSpeaking(false);
          resetLongSilenceTimeout();
        }
      );
    } catch (err) {
      console.error('AI speech synthesiser crashed:', err);
      setIsSpeaking(false);
      resetLongSilenceTimeout();
    }
  };

  const handleStartPractice = (session: PracticeSession) => {
    const isFree = !session.isPremium;
    const isPremiumUnlocked = userProfile.membershipPlan !== 'free';

    if (!isFree && !isPremiumUnlocked) {
      onTriggerUpgrade();
      return;
    }

    setActiveSession(session);
    setIsCalling(true);
    
    const welcome = `Hey! I'm ${currentCoach.name}, your speaking partner today. So we're going to chat about "${session.title}" — sounds fun, right? Just talk to me naturally, like you would with a friend. Don't worry about mistakes, that's what I'm here for! So, tell me — what comes to mind when you think about this topic?`;
    
    setMessages([
      {
        id: 'welcome-msg',
        sender: 'ai',
        text: welcome,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setLatestAiReplyText(welcome);
    
    // Auto start speaking scenario with brief initialization buffer
    setTimeout(() => {
      speakAI(welcome);
    }, 1000);
  };

  const handleStopCall = () => {
    const computedAnalytics: SpeakingAnalytics = {
      fluencyScore: Math.floor(Math.min(75 + messages.length * 4 + Math.random() * 8, 98)),
      pronunciationScore: Math.floor(Math.min(72 + messages.length * 3 + Math.random() * 9, 97)),
      grammarScore: Math.floor(Math.min(78 + Math.random() * 15, 96)),
      vocabularyScore: Math.floor(Math.min(70 + messages.length * 5 + Math.random() * 10, 98)),
      confidenceScore: Math.floor(Math.min(80 + Math.random() * 18, 99)),
      speakingSpeed: Math.floor(115 + Math.random() * 30),
      fillerWords: ['uh', 'like', 'um', 'basically'],
      fillerCount: Math.max(Math.floor(Math.random() * 5) + 1, 1),
      pauseCount: Math.max(Math.floor(Math.random() * 3) + 1, 1),
      overallFeedback: `Great effort practicing the "${activeSession?.title}" speaking scenario with me! You spoke dynamically and handled interruptions smoothly. Keep practicing to make your conversations feel even more natural.`,
      sentenceEvaluations: messages
        .filter(m => m.sender === 'user')
        .map(u => ({
          original: u.text,
          fixed: u.text.toLowerCase().includes('good') ? u.text.replace(/good/i, 'highly beneficial') : u.text + " (improved structure)",
          comment: "Good usage. Try playing with more advanced academic words for a better overall score.",
          score: Math.floor(Math.random() * 15) + 84
        }))
    };

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch (err) {}
    }
    
    setIsListeningMic(false);
    setIsCalling(false);
    stopVoice();
    
    if (activeSession) {
      onSessionFinish(computedAnalytics, messages, activeSession);
    }
    setActiveSession(null);
  };

  const processUserVoiceResponse = async (text: string) => {
    // GUARD: Don't send another request while one is already in progress
    if (isLoadingReplyRef.current) {
      console.log("Skipping — AI is already processing a reply.");
      return;
    }

    if (longSilenceTimeoutRef.current) {
      clearTimeout(longSilenceTimeoutRef.current);
    }

    // Reset transcription visualizers instantly
    accumulatedTranscriptRef.current = "";
    setUserLiveSpeakingText("");

    const userMsg: Message = {
      id: 'usr_' + Date.now(),
      sender: 'user',
      text: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoadingReply(true);

    // Helper to always speak a fallback so the user never gets silence
    const speakFallback = (userText: string) => {
      const fallbacks = [
        `Oh nice, I like how you put that! Could you tell me a bit more? Maybe from a different angle?`,
        `Hmm interesting! That's a good point. Can you expand on that a little?`,
        `Right, got it! I'd love to hear more about your thoughts on this. What else comes to mind?`,
        `Okay, that makes sense! Let me think... So what would you say is the most important part of that?`,
        `Good one! I'm curious — why do you feel that way? Tell me more.`
      ];
      const randomFallback = fallbacks[Math.floor(Math.random() * fallbacks.length)];

      const aiFallbackMsg: Message = {
        id: 'ai_fallback_' + Date.now(),
        sender: 'ai',
        text: randomFallback,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiFallbackMsg]);
      setLatestAiReplyText(randomFallback);
      speakAI(randomFallback);
    };

    // Retry logic: attempt up to 2 times
    let attempts = 0;
    const maxAttempts = 2;

    while (attempts < maxAttempts) {
      attempts++;
      try {
        const resp = await fetch('/api/coach/respond', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: text,
            history: messagesRef.current.slice(-5),
            session: activeSessionRef.current,
            coach: {
              name: currentCoach.name,
              accent: currentCoach.accent,
              coachStyle: userProfile.coachStyle,
              speed: currentCoach.speed
            },
            userLevel: userProfile.level
          })
        });

        // Handle non-OK responses (500, 400, etc.) — don't try to parse replyText from error JSON
        if (!resp.ok) {
          console.warn(`Server returned ${resp.status} on attempt ${attempts}`);
          if (attempts < maxAttempts) {
            await new Promise(r => setTimeout(r, 1000)); // Wait 1s before retry
            continue;
          }
          // All retries failed — use fallback
          speakFallback(text);
          return;
        }

        const data = await resp.json();

        // Validate that we actually got a reply
        if (data.replyText && data.replyText.trim().length > 0) {
          const aiMsg: Message = {
            id: 'ai_' + Date.now(),
            sender: 'ai',
            text: data.replyText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            corrections: {
              original: text,
              corrected: data.correctedText || text,
              explanation: data.grammarComment || 'Your phrasing was good!',
              wrongWords: data.wrongWords || []
            }
          };

          setMessages(prev => [...prev, aiMsg]);
          setLatestAiReplyText(data.replyText);
          speakAI(data.replyText);
          return; // SUCCESS — exit the retry loop
        } else {
          // Server returned 200 but no replyText — treat as failure
          console.warn("Server returned OK but empty replyText on attempt", attempts);
          if (attempts < maxAttempts) {
            await new Promise(r => setTimeout(r, 800));
            continue;
          }
          speakFallback(text);
          return;
        }

      } catch (err) {
        console.error(`Coach API call failed on attempt ${attempts}:`, err);
        if (attempts < maxAttempts) {
          await new Promise(r => setTimeout(r, 1000));
          continue;
        }
        // Final attempt failed — always give a spoken response
        speakFallback(text);
        return;
      }
    }

    // Safety net — should never reach here, but just in case
    speakFallback(text);
  };

  // Wrap processUserVoiceResponse to always clean up loading state
  const processUserVoiceResponseSafe = async (text: string) => {
    try {
      await processUserVoiceResponse(text);
    } finally {
      setIsLoadingReply(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in p-1">
      
      {/* Styles injected dynamically to guarantee wave transitions under all browser variables */}
      <style>{`
        @keyframes wavePulse {
          0%, 100% {
            transform: scaleY(1);
          }
          50% {
            transform: scaleY(1.75);
          }
        }
        @keyframes customGlow {
          0%, 100% {
            opacity: 0.25;
            transform: scale(0.95);
          }
          50% {
            opacity: 0.6;
            transform: scale(1.1);
          }
        }
      `}</style>

      {/* SEARCH AND SCENARIO VIEW SLIDER (PERSISTED WITHOUT MODIFICATION) */}
      <div className="space-y-3">
        <h3 className={`font-display font-extrabold text-base ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>Select Speaking Scenario</h3>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            let catBtnStyle = '';
            if (theme === 'light') {
              catBtnStyle = isActive ? 'bg-indigo-650 text-white border-indigo-600 shadow-xs' : 'bg-white border-slate-150 text-slate-655 hover:border-indigo-300 hover:bg-indigo-50/20';
            } else {
              catBtnStyle = isActive ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold' : 'bg-slate-900/40 border-slate-800 hover:border-slate-705 text-slate-400';
            }
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`p-2 px-4 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all duration-200 border ${catBtnStyle}`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* GRID OF SESSION ITEMS (PERSISTED WITHOUT MODIFICATION) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSessions.slice(0, 15).map((sess) => {
          const isFree = !sess.isPremium;
          const isUnlocked = isFree || userProfile.membershipPlan !== 'free';

          let cardStyle = '';
          if (theme === 'light') {
            cardStyle = isUnlocked 
              ? 'bg-white border-slate-150 text-slate-800 hover:border-indigo-300 hover:shadow-xs' 
              : 'bg-slate-50/70 border-slate-100 text-slate-600';
          } else {
            cardStyle = isUnlocked 
              ? 'bg-slate-900/40 border-slate-850/90 hover:bg-slate-900/80 text-white' 
              : 'bg-slate-950/20 border-slate-900/60 text-slate-400';
          }

          return (
            <div
              key={sess.id}
              onClick={() => handleStartPractice(sess)}
              className={`p-5 rounded-3xl border transition-all duration-300 cursor-pointer flex flex-col justify-between hover:scale-[1.005] ${cardStyle}`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`text-[9px] px-2.5 py-0.5 rounded-md font-bold font-mono ${
                    theme === 'light' ? 'bg-indigo-55/60 text-indigo-700' : 'bg-slate-950 text-emerald-300'
                  }`}>
                    {sess.category}
                  </span>
                  {!isUnlocked ? (
                    <span className={`text-[9px] font-mono p-1 px-2.5 rounded-full flex items-center gap-1 border ${
                      theme === 'light' ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-amber-400 bg-amber-950/40 border-amber-500/10'
                    }`}>
                      <Lock className="w-2.5 h-2.5" /> PRO PASS
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 font-mono">
                      {sess.difficulty}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <h4 className={`font-display font-extrabold text-sm ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>{sess.title}</h4>
                  <p className={`text-[11px] leading-relaxed line-clamp-2 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                    {sess.description}
                  </p>
                </div>
              </div>

              <div className={`flex items-center justify-between border-t pt-4 mt-4 ${theme === 'light' ? 'border-slate-100' : 'border-slate-800/40'}`}>
                <span className="text-[10px] text-slate-400 font-mono">Reward: <span className={`${theme === 'light' ? 'text-indigo-650' : 'text-emerald-400'} font-bold`}>+{sess.xpReward} XP</span></span>
                <span className={`text-xs font-black flex items-center gap-1 ${theme === 'light' ? 'text-indigo-600 hover:text-indigo-700' : 'text-emerald-400'}`}>
                  <span>{isUnlocked ? 'Start Conversation' : 'Unlock Now'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-center py-4">
        <p className="text-xs text-slate-400 font-mono">
          Showing {filteredSessions.slice(0, 15).length} of {filteredSessions.length} total curated speaking scenarios
        </p>
      </div>

      {/* ================= REDESIGNED PREMIUM CALL PRACTICE OVERLAY ================= */}
      {isCalling && activeSession && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col justify-between p-6 md:p-10 select-none animate-fade-in font-sans">
          
          {/* TOP HEADER STATUS PANEL */}
          <div className="flex items-center justify-between w-full max-w-4xl mx-auto border-b border-slate-100 pb-5">
            <div className="flex flex-col text-left gap-1">
              <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase font-bold flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-indigo-500 animate-pulse' : isLoadingReply ? 'bg-amber-400 animate-bounce' : 'bg-emerald-500 animate-ping'}`} />
                {isSpeaking ? 'Speaking...' : isLoadingReply ? 'Thinking...' : 'Listening...'}
              </span>
              <h4 className="text-base font-extrabold text-slate-900 tracking-tight leading-tight line-clamp-1">{activeSession.title}</h4>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-150 px-4 py-1.5 rounded-full text-xs font-mono font-semibold text-slate-600 shadow-2xs">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{formatTime(callTimer)}</span>
            </div>
          </div>

          {/* MAIN CENTER CHATTER ORB CONTAINER */}
          <div className="flex-1 flex flex-col items-center justify-center space-y-8 my-6">
            
            {/* The Animated Speaking Coach Orb */}
            <div className="relative flex items-center justify-center">
              
              {/* Spinning Circular Outer Waveform */}
              <VoiceFrequencyVisualizer isActive={isSpeaking || isListeningMic} colorPreset="indigo" scale={1.15} />
              
              {/* Ambient Glowing Halo Behind the Orb */}
              <div 
                style={{
                  animationName: (isSpeaking || isListeningMic) ? 'customGlow' : 'none',
                  animationDuration: '2.5s',
                  animationTimingFunction: 'ease-in-out',
                  animationIterationCount: 'infinite'
                }}
                className={`absolute -inset-6 rounded-full blur-2xl transition-all duration-500 bg-indigo-400/25 ${
                  isSpeaking || isListeningMic ? 'opacity-100 scale-110' : 'opacity-0 scale-90'
                }`} 
              />
              
              {/* Main Rounded Avatar Stage */}
              <div 
                style={dynamicGlowStyle}
                className={`w-36 h-36 rounded-full border border-indigo-50 flex items-center justify-center text-7xl relative z-10 bg-white transition-all duration-300 shadow-xl ${
                  isSpeaking 
                    ? 'scale-[1.03] shadow-indigo-100' 
                    : isListeningMic 
                    ? 'shadow-blue-100' 
                    : 'shadow-slate-100'
                }`}
              >
                {currentCoach.avatar}
                
                {/* Embedded Mini Status Indicator */}
                {isSpeaking && (
                  <div className="absolute top-2.5 right-2.5 w-4 h-4 bg-indigo-500 rounded-full border-4 border-white animate-pulse" />
                )}
              </div>
            </div>

            {/* Coach Label Details */}
            <div className="text-center space-y-1.5">
              <h3 className="font-display font-extrabold text-xl text-slate-900 tracking-tight">{currentCoach.name}</h3>
              <p className="text-xs text-slate-400 font-medium tracking-wide">
                {currentCoach.accent} Coach Style
              </p>
            </div>

            {/* Live Waveform Horizontal Audio Bars */}
            <div className="flex items-center justify-center gap-1.5 h-16 w-full max-w-xs mx-auto">
              {[1, 2, 4, 6, 8, 9, 10, 8, 6, 4, 3, 5, 7, 9, 10, 8, 6, 4, 2, 1].map((baseHeight, i) => {
                const volumeMultiplier = (isSpeaking || isListeningMic) ? (activeVolume > 0 ? activeVolume : 0.22) : 0.08;
                const waveHeight = Math.max(6, 6 + baseHeight * 6 * volumeMultiplier);
                return (
                  <div
                    key={i}
                    className={`w-1 rounded-full transition-all duration-150 ${
                      isSpeaking 
                        ? 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.45)]' 
                        : isListeningMic 
                        ? 'bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.35)]' 
                        : 'bg-slate-200'
                    }`}
                    style={{
                      height: `${waveHeight}px`,
                      animationName: (isSpeaking || isListeningMic) ? 'wavePulse' : 'none',
                      animationDuration: '1.4s',
                      animationTimingFunction: 'ease-in-out',
                      animationIterationCount: 'infinite',
                      animationDelay: `${i * 0.06}s`
                    }}
                  />
                );
              })}
            </div>
            
          </div>

          {/* DYNAMIC TRANSCRIPT CARDS SYSTEM */}
          {isTranscriptionOn && (
            <div className="w-full max-w-lg mx-auto space-y-4 px-4 overflow-y-auto max-h-48 no-scrollbar animate-fade-in mb-8 flex flex-col justify-end">
              
              {/* User Live Speaking Balloon */}
              {userLiveSpeakingText.trim() && (
                <div className="bg-blue-50/90 border border-blue-100 backdrop-blur-md rounded-2xl p-4 shadow-xs text-left relative transition-all duration-300 animate-fade-in self-end max-w-[90%]">
                  <span className="text-[9px] font-mono uppercase tracking-wider text-blue-500 font-extrabold block mb-1">
                    You are speaking...
                  </span>
                  <p className="text-xs font-semibold text-slate-800 leading-relaxed italic">
                    "{userLiveSpeakingText}"
                  </p>
                </div>
              )}

              {/* Latest AI Spoken Speech Balloon */}
              {latestAiReplyText && !userLiveSpeakingText.trim() && (
                <div className="bg-slate-50/95 border border-slate-100 backdrop-blur-md rounded-2xl p-4 shadow-xs text-left relative transition-all duration-300 animate-fade-in mr-auto max-w-[90%]">
                  <span className="text-[9px] font-mono uppercase tracking-wider text-indigo-500 font-extrabold block mb-1">
                    {currentCoach.name} ({currentCoach.accent})
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed font-normal">
                    {latestAiReplyText}
                  </p>
                  
                  {/* Embedded Grammar Corrections */}
                  {messages.length > 1 && messages[messages.length - 1]?.sender === 'ai' && messages[messages.length - 1]?.corrections && messages[messages.length - 1]?.corrections!.wrongWords.length > 0 && (
                    <div className="mt-2.5 text-[10px] bg-amber-50 border border-amber-100 rounded-xl p-2.5 space-y-1 animate-fade-in">
                      <div className="text-amber-700 font-medium">
                        <span className="font-bold">Grammar Tip:</span> Substitute "{messages[messages.length - 1]?.corrections!.wrongWords.join(', ')}" with <span className="text-emerald-700 font-bold">"{messages[messages.length - 1]?.corrections!.corrected}"</span>
                      </div>
                      <div className="text-slate-500 italic">
                        💡 {messages[messages.length - 1]?.corrections!.explanation}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!userLiveSpeakingText && !latestAiReplyText && (
                <div className="text-center py-4 text-xs text-slate-400 font-mono italic animate-pulse">
                  Say something naturally to begin practicing...
                </div>
              )}

              {isLoadingReply && (
                <div className="flex items-center justify-start gap-1.5 text-indigo-500 text-xs font-semibold px-2 animate-pulse self-start">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" />
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                  <span className="text-slate-400 italic font-mono text-[10px]">Thinking...</span>
                </div>
              )}
            </div>
          )}

          {/* BOTTOM INTERACTIVITY CONTROLS PANEL */}
          <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4 border-t border-slate-100 pt-6">
            <span className="text-[10px] text-slate-400 font-mono text-center tracking-wide font-medium">
              🎧 Use headphones for hands-free natural voice mode
            </span>
            
            <div className="flex items-center justify-center gap-4 w-full">
              
              {/* 1. Real-time transcription toggle button */}
              <button
                type="button"
                onClick={() => setIsTranscriptionOn(!isTranscriptionOn)}
                className={`p-3.5 px-6 rounded-full flex items-center justify-center gap-2.5 font-bold text-xs border transition-all duration-300 outline-hidden ${
                  isTranscriptionOn
                    ? 'bg-indigo-50 border-indigo-150 text-indigo-600 shadow-xs shadow-indigo-100/50'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span>Transcript: {isTranscriptionOn ? 'ON' : 'OFF'}</span>
              </button>

              {/* 2. End Call button */}
              <button
                type="button"
                onClick={handleStopCall}
                className="p-3.5 px-7 bg-red-500 hover:bg-red-600 active:scale-95 text-white font-extrabold text-xs rounded-full shadow-md shadow-red-100 flex items-center justify-center gap-2.5 transition-all outline-hidden"
              >
                <X className="w-4 h-4" />
                <span>End Call</span>
              </button>

            </div>
          </div>

        </div>
      )}

    </div>
  );
}
