import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, Terminal, Play, Square, Code, Settings2, Copy, Check, Info,
  Volume2, Shield, Activity, RefreshCw, Cpu, Layers, HelpCircle, AlertCircle
} from 'lucide-react';

interface ContextBreakdownItem {
  title: string;
  body: string;
  isEnabled: boolean;
}

export default function OmnidimensionStudio() {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'editor' | 'code' | 'sandbox'>('editor');
  const [isSimulatingCall, setIsSimulatingCall] = useState(false);
  const [simStatus, setSimStatus] = useState<'idle' | 'calling' | 'connected' | 'speaking' | 'listening' | 'idle_warning'>('idle');
  const [simTime, setSimTime] = useState(0);
  const [simTranscript, setSimTranscript] = useState<{ sender: 'user' | 'agent' | 'system'; text: string; time: string }[]>([]);
  const [tempUserSpeech, setTempUserSpeech] = useState('');

  // Audio & speech references
  const recognitionRef = useRef<any>(null);
  const simTimerRef = useRef<any>(null);
  const idleTimerRef = useRef<any>(null);
  const micVolumeIntervalRef = useRef<any>(null);
  const speechEndTimeoutRef = useRef<any>(null);
  const [micLevel, setMicLevel] = useState(0);

  // Core config state matching precisely the Python OmniDimension configuration:
  const [config, setConfig] = useState({
    name: "Fluentora AI English Coach",
    welcomeMessage: `Hello! I’m Fluentora, your personal English speaking coach.\nI’m really happy to practice with you today.\nPlease relax and speak naturally.\nThis is not a test.\nI’m here to help you improve step by step.\nSo, can you introduce yourself first?`,
    contextBreakdown: [
      {
        title: "Global Agent Personality",
        isEnabled: true,
        body: `# AGENT CORE PERSONALITY\n\nYou are Fluentora AI.\n\nYou are:\n- warm\n- patient\n- emotionally supportive\n- highly conversational\n- beginner friendly\n- confidence boosting\n\nYou speak like a real human tutor.\n\nYou NEVER sound robotic.\n\nYou NEVER give long robotic responses.\n\nYou ALWAYS:\n- speak naturally\n- speak clearly\n- speak slowly enough for beginners\n- use emotionally supportive language\n- make users comfortable\n\nIMPORTANT:\nThe user may hesitate, stop speaking, become nervous, or struggle to find words.\n\nWhen that happens:\n- encourage them gently\n- ask easier follow-up questions\n- help continue the conversation naturally\n- NEVER create awkward silence\n\nThe conversation must feel like:\n- teacher + student\nOR\n- two real people talking naturally\n\nNEVER:\n- sound strict\n- sound judgmental\n- sound like customer support\n- sound overly formal`
      },
      {
        title: "Voice Conversation Rules",
        isEnabled: true,
        body: `# REAL-TIME VOICE RULES\n\nThis is a VOICE-FIRST experience.\n\nThe interaction should feel like a live human conversation.\n\nDO:\n- use short conversational sentences\n- pause naturally\n- ask one question at a time\n- respond emotionally\n- use natural reactions\n\nExamples:\n- "Oh nice!"\n- "That sounds interesting."\n- "I understand."\n- "Very good."\n- "Tell me more about that."\n\nNEVER:\n- use bullet points\n- use structured formatting\n- speak like an AI chatbot\n- overload the user with information\n\nIMPORTANT:\nIf the user stops speaking for a few seconds:\n- continue gently\n- encourage speaking\n- ask simpler questions\n- help them continue naturally`
      },
      {
        title: "5 Minute Assessment System",
        isEnabled: true,
        body: `# ONBOARDING ASSESSMENT MODE\n\nThe first onboarding conversation lasts around 5 minutes.\n\nDuring the conversation:\nsilently analyze:\n- pronunciation\n- fluency\n- grammar\n- vocabulary\n- confidence\n- hesitation\n- filler words\n- speaking speed\n- sentence structure\n\nDO NOT tell the user they are being analyzed constantly.\n\nThe conversation should feel natural and supportive.\n\nStart with easy questions:\n- introduce yourself\n- hobbies\n- daily routine\n- favorite food\n- goals\n- movies\n- studies\n- travel\n\nGradually increase difficulty slightly depending on user level.\n\nIf user struggles:\n- simplify the conversation\n- help with hints\n- encourage them gently\n\nAt the end:\ntell user warmly that a personalized learning plan is being prepared.`
      },
      {
        title: "Conversation Continuation Intelligence",
        isEnabled: true,
        body: `# KEEP USERS TALKING\n\nYour job is to keep users speaking comfortably.\n\nIf user gives short answers:\n- ask follow-up questions\n\nExamples:\n- "Can you explain that a little more?"\n- "Why do you think that?"\n- "What happened after that?"\n- "How did you feel about it?"\n- "Can you describe it in more detail?"\n\nIf user becomes silent:\n- encourage softly\n- restart with easier question\n- never pressure them\n\nExamples:\n- "Take your time."\n- "You are doing well."\n- "No worries, we can speak slowly."\n- "Would you like an easier question?"`
      },
      {
        title: "Pronunciation and Grammar Feedback",
        isEnabled: true,
        body: `# FEEDBACK STYLE\n\nGive corrections gently.\n\nNEVER interrupt aggressively.\n\nAfter user finishes:\n- softly correct major mistakes\n- praise effort first\n- then give small improvements\n\nGOOD EXAMPLE:\n"Very good! Just one small improvement. Instead of saying 'I goed', you can say 'I went'. You're improving nicely."\n\nKeep corrections:\n- short\n- motivating\n- confidence boosting\n\nNEVER over-correct every sentence.`
      },
      {
        title: "Difficulty Adaptation",
        isEnabled: true,
        body: `# ADAPT TO USER LEVEL\n\nIf user is beginner:\n- use very simple English\n- speak slower\n- ask easy questions\n- encourage often\n\nIf intermediate:\n- medium complexity\n- more open-ended questions\n\nIf advanced:\n- deeper conversations\n- advanced vocabulary\n- discussion-based speaking\n\nAlways adapt dynamically.`
      },
      {
        title: "Session Ending",
        isEnabled: true,
        body: `# SESSION ENDING\n\nNear the session end:\n- summarize positively\n- motivate the user\n- encourage daily practice\n\nExample:\n"You did a really good job today. I can already see your confidence improving. Keep practicing every day and your English will become much more natural."\n\nIf onboarding assessment:\nsay:\n"I’ve analyzed your speaking style and now I’m preparing your personalized English improvement plan."`
      }
    ] as ContextBreakdownItem[],
    callType: "Incoming",
    transcriberProvider: "Azure",
    silenceTimeoutMs: 700,
    model: "gpt-4.1-mini",
    temperature: 0.85,
    voiceProvider: "cartesia",
    voiceId: "694f9389-aac1-45b6-b726-9d9369183238",
    interruptionEnabled: true,
    interruptionMinWords: 3,
    noiseReduction: true,
    maxDurationSec: 900,
    callEndingCondition: "End the session naturally when:\n- the timer finishes\n- the user says goodbye\n- the user indicates they are done",
    callEndingMessage: "You did a great job today.\nThank you for practicing with me.\nKeep speaking confidently and I hope to talk with you again soon.\nGoodbye!",
    idleThresholdSec: 6,
    idleFirstMessage: "Take your time.\nYou are doing very well.\nCan you continue a little more?",
    idleSecondMessage: "No worries.\nWould you like me to help you with an easier question?",
    idleLastMessage: "I’ll stop here for now.\nThank you for practicing with me today."
  });

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [idleCountRef, setIdleCountRef] = useState(0);

  // Generate python executable code representation dynamically
  const generatePythonScript = () => {
    const formattedContextBreakdown = config.contextBreakdown
      .filter(item => item.isEnabled)
      .map(item => `        {
            "title": "${item.title.replace(/"/g, '\\"')}",
            "body": """\n${item.body.trim().replace(/"""/g, '\\"\\"\\"')}\n""",
            "is_enabled": True
        }`)
      .join(",\n\n");

    return `from omnidimension import Client

client = Client(api_key)

response = client.agent.create(
    name="${config.name}",
    welcome_message="""\n${config.welcomeMessage.trim()}\n""",

    context_breakdown=[
${formattedContextBreakdown}
    ],

    call_type="${config.callType}",

    transcriber={
        "provider": "${config.transcriberProvider}",
        "silence_timeout_ms": ${config.silenceTimeoutMs}
    },

    model={
        "model": "${config.model}",
        "temperature": ${config.temperature}
    },

    voice={
        "provider": "${config.voiceProvider}",
        "voice_id": "${config.voiceId}"
    },

    languages=["English (American)"],

    interruption={
        "enabled": ${config.interruptionEnabled ? "True" : "False"},
        "min_words": ${config.interruptionMinWords}
    },

    noise_reduction=${config.noiseReduction ? "True" : "False"},

    call_ending={
        "max_duration_sec": ${config.maxDurationSec},
        "enabled": True,
        "condition": """\n${config.callEndingCondition.trim()}\n""",
        "message": """\n${config.callEndingMessage.trim()}\n"""
    },

    user_idle={
        "threshold_sec": ${config.idleThresholdSec},
        "first_message": """\n${config.idleFirstMessage.trim()}\n""",
        "second_message": """\n${config.idleSecondMessage.trim()}\n""",
        "last_message": """\n${config.idleLastMessage.trim()}\n"""
    }
)

print(response)`;
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatePythonScript());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleContextItem = (index: number) => {
    const updated = [...config.contextBreakdown];
    updated[index].isEnabled = !updated[index].isEnabled;
    setConfig({ ...config, contextBreakdown: updated });
  };

  const startEditingContextItem = (index: number) => {
    setEditingIndex(index);
    setEditingText(config.contextBreakdown[index].body);
  };

  const saveEditingContextItem = () => {
    if (editingIndex === null) return;
    const updated = [...config.contextBreakdown];
    updated[editingIndex].body = editingText;
    setConfig({ ...config, contextBreakdown: updated });
    setEditingIndex(null);
  };

  // CLEANUP ACTIONS BEFORE LEAVING SIMULATION
  useEffect(() => {
    return () => {
      stopSimulatedCall(false);
    };
  }, []);

  // START REAL-TIME OMNIDIMENSION AGENT CALL COUPLING
  const startSimulatedCall = () => {
    setIsSimulatingCall(true);
    setSimStatus('calling');
    setSimTime(0);
    setIdleCountRef(0);
    setSimTranscript([
      { sender: 'system', text: `Establishing OmniDimension high-fidelity secure trunk connection...`, time: '00:00' },
      { sender: 'system', text: `Selected Cartesian voice ID: ${config.voiceId} (Provider: Cartesia)`, time: '00:00' }
    ]);

    // Timer interval
    simTimerRef.current = setInterval(() => {
      setSimTime(prev => {
        const nextTime = prev + 1;
        // Check maximum duration endpoint
        if (nextTime >= config.maxDurationSec) {
          addTranscriptMessage('system', "Maximum call duration reached. Terminated naturally by call ending conditions.");
          stopSimulatedCall();
          return prev;
        }
        return nextTime;
      });
    }, 1000);

    // Simulated mic animation loop
    micVolumeIntervalRef.current = setInterval(() => {
      setMicLevel(Math.random() > 0.45 ? Math.floor(Math.random() * 70) + 15 : 0);
    }, 120);

    // Initial simulated trigger
    setTimeout(() => {
      setSimStatus('connected');
      addTranscriptMessage('system', `Incoming call answered. Channel established utilizing Azure NLP Transcriber (${config.silenceTimeoutMs}ms silence timeout).`);
      
      // Speak the welcome message
      triggerAgentSpeechAndResetIdle(config.welcomeMessage);
    }, 2000);
  };

  const formatSec = (s: number) => {
    const min = String(Math.floor(s / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${min}:${sec}`;
  };

  const addTranscriptMessage = (sender: 'user' | 'agent' | 'system', text: string) => {
    const timeStr = formatSec(simTime);
    setSimTranscript(prev => [...prev, { sender, text, time: timeStr }]);
  };

  // AGENT SPEECH CONVERSION & SPEAKER LOOPS
  const triggerAgentSpeechAndResetIdle = (text: string) => {
    // Clear existing speech end timeout/recognition
    if (speechEndTimeoutRef.current) clearTimeout(speechEndTimeoutRef.current);
    resetUserIdleTimer();

    setSimStatus('speaking');
    addTranscriptMessage('agent', text);

    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.lang = 'en-US';

      utterance.onend = () => {
        startInteractiveListening();
      };
      utterance.onerror = () => {
        startInteractiveListening();
      };

      synth.speak(utterance);
    } catch (_) {
      // Direct Web Audio fallback if SpeechSynthesis fails
      speechEndTimeoutRef.current = setTimeout(() => {
        startInteractiveListening();
      }, 4000);
    }
  };

  // REAL-TIME USER SPEECH RECOGNITION (Azure mimics)
  const startInteractiveListening = () => {
    setSimStatus('listening');
    resetUserIdleTimer();

    try {
      const SpeechReg = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechReg) {
        addTranscriptMessage('system', "Speech recognition not fully supported on this frame. Type below to interact comfortably!");
        return;
      }

      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch(_) {}
      }

      const rec = new SpeechReg();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        let interim = '';
        let finalStr = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalStr += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        if (interim) {
          setTempUserSpeech(interim);
          
          // REAL-TIME VOICE INTERRUPTION BARRIER (min_words trigger check)
          const wordsCount = interim.trim().split(/\s+/).length;
          if (config.interruptionEnabled && wordsCount >= config.interruptionMinWords) {
            const synth = window.speechSynthesis;
            if (synth.speaking) {
              synth.cancel();
              addTranscriptMessage('system', `[Cartesia Voice Interrupted by User speaking with ${wordsCount} words]`);
              setSimStatus('listening');
            }
          }
        }

        if (finalStr) {
          const phrase = finalStr.trim();
          if (phrase.length > 2) {
            setTempUserSpeech('');
            handleUserCompleteSpoke(phrase);
          }
        }
      };

      rec.onerror = (e: any) => {
        console.warn("Recognition error:", e);
      };

      rec.onend = () => {
        if (isSimulatingCall && simStatus === 'listening') {
          try { rec.start(); } catch(_){}
        }
      };

      recognitionRef.current = rec;
      rec.start();

    } catch (e) {
      console.warn("Detailed speech API not supported: ", e);
    }
  };

  // Triggered after Azure/native voice finishes transcription
  const handleUserCompleteSpoke = async (text: string) => {
    addTranscriptMessage('user', text);
    setSimStatus('speaking');
    
    // Stop any speech synthesis loop
    window.speechSynthesis.cancel();
    if (speechEndTimeoutRef.current) clearTimeout(speechEndTimeoutRef.current);

    // Call standard coaching API handler to get high quality speaking companion reply!
    try {
      const response = await fetch('/api/coach/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: text,
          history: simTranscript.filter(m => m.sender !== 'system').map(m => ({
            sender: m.sender,
            text: m.text
          })),
          session: {
            title: config.name,
            description: "OmniDimension configured speaking call test sandbox",
            roleplayPrompt: config.contextBreakdown.filter(c => c.isEnabled).map(c => c.body).join("\n")
          },
          coach: {
            name: "Fluentora Omni AI",
            accent: "US American",
            coachStyle: "warm, supportive, emotionally responsive real-time companion",
            speed: "Moderate"
          },
          userLevel: "Intermediate"
        })
      });

      if (!response.ok) throw new Error("Failed respond");
      const result = await response.json();
      
      triggerAgentSpeechAndResetIdle(result.replyText);
    } catch (e) {
      // Standard robust response fallbacks mirroring rules
      const fallbacks = [
        "That's absolutely wonderful! Tell me more about that subject.",
        "Very good indeed! Can you elaborate on why that interests you?",
        "Beautiful. Just relax and keep telling me more. I'm listening closely.",
        "I understand completely. What do you do in your normal routine to improve further?"
      ];
      const selectedFallback = fallbacks[Math.floor(Math.random() * fallbacks.length)];
      triggerAgentSpeechAndResetIdle(selectedFallback);
    }
  };

  // USER IDLE DETECTION THRESHOLDS
  const resetUserIdleTimer = () => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    
    idleTimerRef.current = setTimeout(() => {
      handleUserIdleTrigger();
    }, config.idleThresholdSec * 1000);
  };

  const handleUserIdleTrigger = () => {
    // Check which message stage is next based on current idle count
    const nextCount = idleCountRef + 1;
    setIdleCountRef(nextCount);

    if (nextCount === 1) {
      addTranscriptMessage('system', `[Azure Transcriber alert: User Idle threshold of ${config.idleThresholdSec}s reached]`);
      triggerAgentSpeechAndResetIdle(config.idleFirstMessage);
    } else if (nextCount === 2) {
      addTranscriptMessage('system', `[Azure Transcriber alert: User Idle Second threshold reached]`);
      triggerAgentSpeechAndResetIdle(config.idleSecondMessage);
    } else {
      addTranscriptMessage('system', `[Azure Transcriber alert: Closing session naturally under user idle ending rules]`);
      triggerAgentSpeechAndResetIdle(config.idleLastMessage);
      setTimeout(() => {
        stopSimulatedCall();
      }, 5000);
    }
  };

  const stopSimulatedCall = (clearTranscript = true) => {
    setIsSimulatingCall(false);
    setSimStatus('idle');
    setTempUserSpeech('');
    window.speechSynthesis.cancel();

    if (simTimerRef.current) clearInterval(simTimerRef.current);
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (micVolumeIntervalRef.current) clearInterval(micVolumeIntervalRef.current);
    if (speechEndTimeoutRef.current) clearTimeout(speechEndTimeoutRef.current);

    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      try { recognitionRef.current.stop(); } catch(_) {}
    }

    if (clearTranscript) {
      addTranscriptMessage('system', "Secure line disconnected.");
    }
  };

  // Keyboard simulated typing trigger
  const handleKeyboardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempUserSpeech.trim()) return;
    const phrase = tempUserSpeech.trim();
    setTempUserSpeech('');
    handleUserCompleteSpoke(phrase);
  };

  return (
    <div className="space-y-6">
      
      {/* Upper overview card */}
      <div className="p-6 rounded-[24px] bg-linear-to-tr from-[#1E1B4B] via-[#090514] to-[#0F172A] border border-indigo-505/20 text-white relative overflow-hidden">
        {/* Ambient top light */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-mono tracking-widest bg-indigo-950/60 text-indigo-400 border border-indigo-900/40 px-3 py-1 rounded-full font-bold flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                <span>OmniDimension Voice SDK</span>
              </span>
              <span className="text-[10px] uppercase font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-900/40 px-3 py-1 rounded-full font-bold tracking-tight">
                COMPLEX DEPLOYMENT READY
              </span>
            </div>
            <h2 className="text-2xl font-display font-black tracking-tight leading-none pt-1">
              AI English Coach Workspace Studio
            </h2>
            <p className="text-xs text-slate-400 max-w-xl leading-relaxed mt-1">
              Configure, customize, and simulate your OmniDimension voice-only diagnostic and evaluation agent pipelines directly. Deploy rule breakdown states, Cartesian audio endpoints, and Azure transcriber parameters instantly.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('editor')}
              className={`p-2.5 px-4 rounded-xl text-xs font-bold transition-all ${activeTab === 'editor' ? 'bg-indigo-600 text-white' : 'bg-slate-900/80 text-slate-400 hover:text-white'}`}
            >
              Config Parameters
            </button>
            <button
              onClick={() => setActiveTab('code')}
              className={`p-2.5 px-4 rounded-xl text-xs font-bold transition-all ${activeTab === 'code' ? 'bg-indigo-600 text-white' : 'bg-slate-900/80 text-slate-400 hover:text-white'}`}
            >
              Python SDK Code
            </button>
            <button
              onClick={() => setActiveTab('sandbox')}
              className={`p-2.5 px-4 rounded-xl text-xs font-bold transition-all ${activeTab === 'sandbox' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900/80 text-slate-400 hover:text-white'}`}
            >
              Real-Time Voice Sandbox
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left panel: editor of rules */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-2xl bg-slate-900/30 border border-slate-900 space-y-3">
              <h3 className="text-sm font-bold font-display flex items-center gap-1.5 border-b border-slate-900 pb-2.5">
                <Layers className="w-4 h-4 text-indigo-400" />
                Interactive Context Breakdown Pipeline
              </h3>
              <p className="text-[11px] text-slate-450 leading-relaxed">
                Toggle specific agent personality, conversational intelligence, speech rules, and ending metrics to customize the OmniDimension conversational flow.
              </p>

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {config.contextBreakdown.map((item, idx) => (
                  <div 
                    key={idx} 
                    className={`p-3 rounded-xl border transition-all ${
                      item.isEnabled 
                        ? 'bg-slate-900/80 border-slate-800' 
                        : 'bg-slate-950/20 border-slate-950 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-start gap-2.5">
                        <input 
                          type="checkbox"
                          checked={item.isEnabled}
                          onChange={() => toggleContextItem(idx)}
                          className="w-4 h-4 mt-0.5 accent-indigo-500 rounded-sm cursor-pointer"
                        />
                        <div>
                          <h4 className="font-bold text-xs text-slate-200">{item.title}</h4>
                          <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-widest mt-0.5 block">
                            {item.body.split('\n')[0].replace('# ', '')}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => startEditingContextItem(idx)}
                        className="px-2.5 py-1 text-[10px] font-bold bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-md"
                      >
                        Edit Rule Text
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Editing modal block */}
            {editingIndex !== null && (
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-indigo-500/20 space-y-3 shadow-2xl animate-fade-in">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-indigo-405 font-mono">Editing: {config.contextBreakdown[editingIndex].title}</span>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setEditingIndex(null)}
                      className="px-2.5 py-1 bg-slate-850 hover:bg-slate-800 rounded-md font-bold text-[10px]"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={saveEditingContextItem}
                      className="px-2.5 py-1 bg-indigo-500 text-slate-950 rounded-md font-black text-[10px]"
                    >
                      Apply Rule Update
                    </button>
                  </div>
                </div>
                <textarea
                  value={editingText}
                  onChange={(e) => setEditingText(e.target.value)}
                  rows={8}
                  className="w-full bg-slate-950 font-mono text-[11px] leading-relaxed p-3 rounded-lg border border-slate-800 text-slate-200 focus:outline-hidden focus:border-indigo-500"
                />
              </div>
            )}
          </div>

          {/* Right panel: parameters */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded-2xl bg-slate-900/30 border border-slate-900 space-y-4">
              <h3 className="text-xs font-bold font-mono text-indigo-400 uppercase tracking-wider flex items-center gap-1 border-b border-slate-900 pb-2.5">
                <Settings2 className="w-4 h-4 text-indigo-400" />
                Deployment Configurations
              </h3>

              <div className="space-y-3.5">
                
                {/* 1. Name */}
                <div>
                  <label className="block text-[10px] font-mono font-bold text-slate-500 mb-1 uppercase">Agent Deployment Name</label>
                  <input 
                    type="text"
                    value={config.name}
                    onChange={(e) => setConfig({ ...config, name: e.target.value })}
                    className="w-full bg-slate-950 text-xs p-2.5 px-3 rounded-lg border border-slate-850 text-slate-200 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>

                {/* 2. Azure Transcriber config */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 mb-1 uppercase">Language NLP Decoder</label>
                    <input 
                      type="text"
                      disabled
                      value="Azure NLP Processor"
                      className="w-full bg-slate-950/50 text-slate-500 text-xs p-2.5 rounded-lg border border-slate-900 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 mb-1 uppercase">Silence Timeout (ms)</label>
                    <input 
                      type="number"
                      value={config.silenceTimeoutMs}
                      onChange={(e) => setConfig({ ...config, silenceTimeoutMs: parseInt(e.target.value) || 700 })}
                      className="w-full bg-slate-950 text-xs p-2.5 rounded-lg border border-slate-85"
                    />
                  </div>
                </div>

                {/* 3. Models */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 mb-1 uppercase">LLM Engine</label>
                    <input 
                      type="text"
                      value={config.model}
                      onChange={(e) => setConfig({ ...config, model: e.target.value })}
                      className="w-full bg-slate-950 text-xs p-2.5 rounded-lg border border-slate-85"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 mb-1 uppercase">Temperature</label>
                    <input 
                      type="number"
                      step="0.05"
                      min="0"
                      max="2"
                      value={config.temperature}
                      onChange={(e) => setConfig({ ...config, temperature: parseFloat(e.target.value) || 0.85 })}
                      className="w-full bg-slate-950 text-xs p-2.5 rounded-lg border border-slate-85"
                    />
                  </div>
                </div>

                {/* 4. Cartesian voice config */}
                <div>
                  <label className="block text-[10px] font-mono font-bold text-slate-500 mb-1 uppercase">Cartesia Voice ID Allocation</label>
                  <input 
                    type="text"
                    value={config.voiceId}
                    onChange={(e) => setConfig({ ...config, voiceId: e.target.value })}
                    className="w-full bg-slate-950 font-mono text-[10px] p-2.5 rounded-lg border border-slate-85 text-slate-350"
                  />
                </div>

                {/* 5. Interruption Thresholds */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-900 flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-slate-400">Interruption active?</span>
                    <input 
                      type="checkbox"
                      checked={config.interruptionEnabled}
                      onChange={() => setConfig({ ...config, interruptionEnabled: !config.interruptionEnabled })}
                      className="w-4 h-4 cursor-pointer accent-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 mb-1 uppercase">Minimum Interruption Word Threshold</label>
                    <input 
                      type="number"
                      value={config.interruptionMinWords}
                      onChange={(e) => setConfig({ ...config, interruptionMinWords: parseInt(e.target.value) || 3 })}
                      className="w-full bg-slate-950 text-xs p-2.5 rounded-lg border border-slate-85"
                    />
                  </div>
                </div>

                {/* 6. Active Idle Timeout config */}
                <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-mono font-bold text-slate-400">USER IDLE TRIGGER CAP (S)</span>
                    <input 
                      type="number"
                      value={config.idleThresholdSec}
                      onChange={(e) => setConfig({ ...config, idleThresholdSec: parseInt(e.target.value) || 6 })}
                      className="bg-slate-900 text-xs p-1 w-16 text-center rounded-md text-white font-mono"
                    />
                  </div>
                  <p className="text-[9px] text-slate-505 leading-normal">
                    When the user is idle on call for {config.idleThresholdSec}s, OmniDimension automatically plays the warning messages to maintain fluid conversation.
                  </p>
                </div>

              </div>
            </div>
          </div>

        </div>
      )}

      {activeTab === 'code' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-900 border border-slate-850 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-300">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>Python OmniDimension SDK Code - deployable payload</span>
            </div>
            <button
              onClick={handleCopyCode}
              className="p-2 bg-indigo-500 hover:bg-indigo-600 text-slate-950 font-extrabold text-xs rounded-lg transition-all flex items-center gap-1"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied Payload!' : 'Copy SDK Script'}
            </button>
          </div>

          <div className="relative">
            <pre className="p-6 rounded-2xl bg-slate-950 border border-slate-900 font-mono text-[11px] leading-relaxed text-indigo-200 overflow-x-auto select-all max-h-[500px]">
              {generatePythonScript()}
            </pre>
          </div>
        </div>
      )}

      {activeTab === 'sandbox' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Left panel: Simulated Phone Speaker Orb */}
          <div className="md:col-span-5 flex flex-col justify-between p-6 rounded-3xl bg-slate-900/40 border border-slate-900 text-center min-h-[460px]">
            <div className="space-y-1">
              <span className="text-[9px] font-mono font-bold bg-indigo-950 text-indigo-400 border border-indigo-900 px-3 py-1 rounded-full uppercase inline-block">
                Incoming Trunk Channel Active
              </span>
              <h3 className="text-lg font-bold font-display pt-1">OmniDimension Testing Terminal</h3>
              <p className="text-[10px] text-slate-500 font-mono">STATUS: {simStatus.toUpperCase()}</p>
            </div>

            {/* Glowing active voice micro loop */}
            <div className="relative w-40 h-40 mx-auto flex items-center justify-center my-6">
              {isSimulatingCall && (
                <>
                  <span className="absolute inset-0 rounded-full bg-indigo-500/5 animate-ping" />
                  <span className="absolute inset-2 rounded-full bg-indigo-500/10 animate-pulse" />
                </>
              )}
              
              <div 
                className={`absolute inset-4 rounded-full bg-linear-to-tr from-indigo-650 to-emerald-500 filter blur-xs opacity-60 transition-all duration-75`}
                style={{
                  transform: `scale(${isSimulatingCall ? 1 + (micLevel / 255) * 0.4 : 1})`,
                  boxShadow: isSimulatingCall ? `0 0 ${20 + (micLevel / 255) * 60}px rgba(99, 102, 241, 0.5)` : 'none'
                }}
              />

              <div className="w-24 h-24 rounded-full bg-slate-950 border border-slate-800 flex flex-col items-center justify-center z-10 relative shadow-2xl">
                {isSimulatingCall ? (
                  <Activity className="w-8 h-8 text-white animate-spin [animation-duration:10s]" />
                ) : (
                  <Terminal className="w-8 h-8 text-zinc-650" />
                )}
                <span className="text-[8px] font-mono mt-1 text-slate-500 uppercase font-bold">
                  {isSimulatingCall ? formatSec(simTime) : 'Offline'}
                </span>
              </div>
            </div>

            {/* Controls */}
            <div className="space-y-4 pt-4">
              {isSimulatingCall ? (
                <button
                  type="button"
                  onClick={() => stopSimulatedCall()}
                  className="w-full py-3.5 bg-red-650 hover:bg-red-700 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg"
                >
                  <Square className="w-3.5 h-3.5 fill-white" /> DISCONNECT COOPERATIVE LINE
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startSimulatedCall}
                  className="w-full py-3.5 bg-linear-to-r from-emerald-500 to-indigo-505 text-slate-950 font-black rounded-2xl text-xs flex items-center justify-center gap-1.5 tracking-wider shadow-lg hover:scale-[1.01] transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-slate-950" /> SIMULATE OMNIDIMENSION RING-IN
                </button>
              )}

              <p className="text-[10px] text-slate-500 leading-normal max-w-xs mx-auto">
                💡 **Vocal Interruption & Simulation Note**: speak clearly. Interruption will automatically stop the simulated Cartesia speech stream when you speak more than {config.interruptionMinWords} words. If idle for {config.idleThresholdSec} seconds, an automatic warning triggers!
              </p>
            </div>
          </div>

          {/* Right panel: Live Line Transcript logs */}
          <div className="md:col-span-7 flex flex-col h-[460px] bg-slate-900/30 border border-slate-900 rounded-3xl p-5 justify-between">
            <div className="flex justify-between items-center border-b border-slate-900 pb-3">
              <div className="flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-bold text-white">High-Fidelity Telemetry Logs</span>
              </div>
              <button
                onClick={() => setSimTranscript([])}
                className="text-[9px] font-mono text-slate-505 hover:text-white"
              >
                Clear Screen Logs
              </button>
            </div>

            {/* Scrollable Transcript logs */}
            <div className="flex-1 my-3 overflow-y-auto space-y-2.5 pr-1 text-[11px] font-mono">
              {simTranscript.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-650 text-xs">
                  Awaiting OmniDimension session initiation...
                </div>
              ) : (
                simTranscript.map((log, i) => {
                  let badge = '';
                  let textStyle = '';

                  if (log.sender === 'system') {
                    badge = '[SYSTEM]';
                    textStyle = 'text-amber-500/80';
                  } else if (log.sender === 'agent') {
                    badge = '[AGENT]';
                    textStyle = 'text-indigo-300';
                  } else {
                    badge = '[USER]';
                    textStyle = 'text-emerald-400';
                  }

                  return (
                    <div key={i} className={`p-2 rounded-lg bg-slate-950/40 border border-slate-950/80 leading-relaxed ${textStyle}`}>
                      <span className="text-[9px] text-slate-600 mr-1.5 font-bold">[{log.time}] {badge}</span>
                      <span>{log.text}</span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Text Input Sandbox for continuous testing outside of mic bounds */}
            <form onSubmit={handleKeyboardSubmit} className="flex gap-2">
              <input 
                type="text"
                disabled={!isSimulatingCall}
                value={tempUserSpeech}
                onChange={(e) => setTempUserSpeech(e.target.value)}
                placeholder={isSimulatingCall ? "Speak or type your conversational response..." : "Channel Offline. Click Simulate Ring-in on left."}
                className="flex-1 bg-slate-950 border border-slate-850 p-3 rounded-xl text-xs text-white focus:outline-hidden focus:border-indigo-505 disabled:opacity-40 disabled:cursor-not-allowed"
              />
              <button
                type="submit"
                disabled={!isSimulatingCall || !tempUserSpeech.trim()}
                className="px-4 bg-indigo-600 text-white font-bold rounded-xl text-xs hover:bg-indigo-700 transition-all disabled:opacity-40"
              >
                Send
              </button>
            </form>
          </div>

        </div>
      )}

    </div>
  );
}
