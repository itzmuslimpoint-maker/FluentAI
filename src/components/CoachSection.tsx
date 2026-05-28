import React, { useState, useEffect, useRef } from 'react';
import { UserProfile } from '../types';
import { 
  Sparkles, Send, Volume2, Trash2, HeartHandshake, BookOpen, VolumeX 
} from 'lucide-react';
import { 
  ELEVENLABS_PRESETS, VoiceProfile, playVoice, stopVoice 
} from '../lib/audioService';

interface CoachSectionProps {
  userProfile: UserProfile;
  theme?: 'dark' | 'light';
}

interface MentorChatHistoryItem {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export default function CoachSection({ userProfile, theme = 'light' }: CoachSectionProps) {
  // Current active coach selected as mentor
  const [currentCoach, setCurrentCoach] = useState<VoiceProfile>(() => {
    // Map initial selected voice or default to Alice
    const matched = ELEVENLABS_PRESETS.find(p => p.id === userProfile.selectedVoiceId) || ELEVENLABS_PRESETS[0];
    return matched;
  });

  const [chatHistory, setChatHistory] = useState<MentorChatHistoryItem[]>(() => {
    const stored = localStorage.getItem('fluentora_mentor_chat_history');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeSpeechMsgId, setActiveSpeechMsgId] = useState<string | null>(null);
  
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  // Sync with localStorage
  useEffect(() => {
    localStorage.setItem('fluentora_mentor_chat_history', JSON.stringify(chatHistory));
  }, [chatHistory]);

  // Adjust scroll when new messages arrive with maximum compatibility
  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior, block: 'nearest' });
    }
  };

  useEffect(() => {
    scrollToBottom('smooth');
  }, [chatHistory, isTyping]);

  // VERY IMPORTANT: Centralized Voice/Audio Safety Trigger
  // When user switches currentCoach, IMMEDIATELY cancel any active or lagging speech syntheses/audio streams
  useEffect(() => {
    stopVoice();
    setActiveSpeechMsgId(null);
  }, [currentCoach]);

  // Stop any lingering audio synthesis instances on unmount
  useEffect(() => {
    return () => {
      stopVoice();
    };
  }, []);

  // Handle speaker playback on coach chat responses
  const toggleSpeechPlayback = (msgId: string, text: string) => {
    if (activeSpeechMsgId === msgId) {
      stopVoice();
      setActiveSpeechMsgId(null);
      return;
    }

    // Stop current audio first (Guaranteeing only one AI stream speaks at any time)
    stopVoice();
    setActiveSpeechMsgId(msgId);

    // Clean up markdown/metadata characters so TTS reads it as natural human words
    const cleanText = text
      .replace(/[#*`_~]/g, '') // strip markdown
      .replace(/\[.*?\]\(.*?\)/g, '') // strip markdown links
      .replace(/[-|]{3,}/g, '') // strip markdown tables dividers
      .replace(/\|/g, ', ') // replace table pipes with smooth pausing comma intervals
      .trim();

    playVoice(
      cleanText,
      currentCoach,
      () => {},
      () => {
        setActiveSpeechMsgId(null);
      },
      (err) => {
        console.warn("TTS playback fallback synthesizer executed: ", err);
        setActiveSpeechMsgId(null);
      }
    );
  };

  // Process sending queries to Gemini English coach route
  const handleQueryMentor = async (queryText: string) => {
    if (!queryText.trim()) return;

    // Append user input
    const userMsg: MentorChatHistoryItem = {
      id: 'usr_' + Date.now(),
      sender: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatHistory(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      const resp = await fetch('/api/coach/mentor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          question: queryText,
          userLevel: userProfile.level
        })
      });

      if (!resp.ok) {
        throw new Error("Tutor service failed.");
      }

      const data = await resp.json();
      
      const assistantMsg: MentorChatHistoryItem = {
        id: 'ai_' + Date.now(),
        sender: 'assistant',
        text: data.answer || "✨ Great details! Let's build up your English phrasing step by step. Tell me more!",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setChatHistory(prev => [...prev, assistantMsg]);
    } catch (err) {
      console.error(err);
      const errMsg: MentorChatHistoryItem = {
        id: 'ai_err_' + Date.now(),
        sender: 'assistant',
        text: `✨ Let me guide you with a pro tip! To unlock full generative feedback directly from Gemini, please verify that your **GEMINI_API_KEY** is configured securely inside Settings. \n\n❌ "He don't know nothing about grammar." \n\n✅ "He doesn't know anything about grammar." \n\n📘 Why?\n"Doesn't" already makes the sentence negative, so we use the standard term "anything" to avoid double negatives.\n\n💡 Pro Advice:\nRepeat difficult phrases 3 times aloud every morning! Active verbal exercises construct stronger neuro-pathways for English fluency. Let me know if you would like to run another drill!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, errMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  // Master coach names mapping for truncated client configurations
  const getCoachDisplayName = (originalName: string) => {
    const map: Record<string, string> = {
      'Alice': 'Emma',
      'Bella': 'Sophia',
      'Liam': 'Ethan',
      'Charlie': 'Liam',
      'George': 'Noah'
    };
    return map[originalName] || originalName;
  };

  const handleClearHistory = () => {
    stopVoice();
    setActiveSpeechMsgId(null);
    setChatHistory([]);
    localStorage.removeItem('fluentora_mentor_chat_history');
  };

  // Beautiful luxury pre-built assistance suggestions 
  const QUICK_ACTIONS = [
    { 
      id: 'correct', 
      title: 'Correct My Sentence', 
      icon: '📝', 
      desc: 'Check grammar & vocabulary in my phrases.', 
      prompt: "Can you help me correct this sentence: 'He don't know nothing about English grammar.'?" 
    },
    { 
      id: 'grammar', 
      title: 'Improve My Grammar', 
      icon: '🔍', 
      desc: 'Clarify tricky words, tense rules, & verbs.', 
      prompt: "What is the difference between 'Since' and 'For' in English grammar, and how do I use them correctly?" 
    },
    { 
      id: 'confidence', 
      title: 'Speaking Confidence', 
      icon: '🎙️', 
      desc: 'Smart tips to overcome speaking anxiety.', 
      prompt: "I feel very nervous and shy when speaking English in public. Can you give me 3 actionable tips to build confidence?" 
    },
    { 
      id: 'daily', 
      title: 'Daily Practice', 
      icon: '📅', 
      desc: 'A quick 5-minute drill to build speech flow.', 
      prompt: "Give me a simple 5-minute daily practice exercise that I can do to improve my speaking speed." 
    },
    { 
      id: 'ielts', 
      title: 'IELTS Speaking Help', 
      icon: '🎓', 
      desc: 'Learn structures to format master responses.', 
      prompt: "What are some typical Part 2 topics in the IELTS speaking test, and how should I structure my answer?" 
    },
    { 
      id: 'vocab', 
      title: 'Vocabulary Tips', 
      icon: '📚', 
      desc: 'Elevate daily vocabulary with synonyms.', 
      prompt: "Can you give me 5 sophisticated alternatives to the word 'Very Good' or 'Important' with phonetic guides?" 
    },
    { 
      id: 'pronounce', 
      title: 'Pronunciation Trainer', 
      icon: '🗣️', 
      desc: 'Accent softening methods & jaw actions.', 
      prompt: "How can I improve my English pronunciation and reduce my native accent? Are there specific exercises?" 
    },
    { 
      id: 'examples', 
      title: 'Flawless Dialogues', 
      icon: '💡', 
      desc: 'Polite interruption drills for conversations.', 
      prompt: "Could you provide some natural, real-world examples of how to politely interrupt someone or express disagreement in a business meeting?" 
    }
  ];

  /* 
   * A premium, high-contrast daylight text parser that handles Gemini markdown lists,
   * bold accents, comparisons tables with crisp grids, and highlight blocks!
   */
  const MessageFormatter = ({ text }: { text: string }) => {
    const lines = text.split('\n');
    const renderedElements: React.ReactNode[] = [];
    
    let listItems: string[] = [];
    let tableRows: string[][] = [];

    const flushList = (key: string) => {
      if (listItems.length > 0) {
        renderedElements.push(
          <ul key={`list-${key}`} className="list-disc pl-5 my-3.5 space-y-2 text-[14px] text-slate-800 dark:text-slate-200">
            {listItems.map((item, idx) => (
              <li key={idx} className="leading-relaxed font-normal">
                {parseInlineFormatting(item)}
              </li>
            ))}
          </ul>
        );
        listItems = [];
      }
    };

    const flushTable = (key: string) => {
      if (tableRows.length > 0) {
        const headers = tableRows[0];
        const rows = tableRows.slice(1);
        
        renderedElements.push(
          <div key={`table-${key}`} className="overflow-x-auto my-4 border border-slate-250 dark:border-slate-800 rounded-2xl shadow-3xs">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-[13px] text-left">
              <thead className="bg-slate-100 dark:bg-slate-900 font-extrabold text-slate-900 dark:text-slate-100">
                <tr>
                  {headers.map((h, i) => (
                    <th key={i} className="px-4 py-3 border-r border-slate-200 dark:border-slate-800 last:border-0 font-extrabold">{h.trim()}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950/20 text-slate-800 dark:text-slate-300">
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-900/10">
                    {row.map((col, cIdx) => (
                      <td key={cIdx} className="px-4 py-3 border-r border-slate-200 dark:border-slate-800 last:border-0 font-medium whitespace-pre-wrap leading-relaxed">
                        {parseInlineFormatting(col)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        tableRows = [];
      }
    };

    const parseInlineFormatting = (lineText: string) => {
      const parts: React.ReactNode[] = [];
      let currentIdx = 0;
      const inlineRegex = /(\*\*.*?\*\*|`.*?`|\/.*?\/)/g;
      let match;
      let keyIdx = 0;
      
      while ((match = inlineRegex.exec(lineText)) !== null) {
        const matchStart = match.index;
        const matchText = match[0];
        
        if (matchStart > currentIdx) {
          parts.push(<span key={keyIdx++} className="text-slate-900 dark:text-slate-100 font-normal">{lineText.substring(currentIdx, matchStart)}</span>);
        }
        
        if (matchText.startsWith('**') && matchText.endsWith('**')) {
          parts.push(
            <strong key={keyIdx++} className="font-extrabold text-indigo-950 dark:text-indigo-300 bg-indigo-50/90 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded-lg border border-indigo-150/80 dark:border-indigo-900/50 inline-block font-sans text-[13.5px]">
              {matchText.substring(2, matchText.length - 2)}
            </strong>
          );
        } else if (matchText.startsWith('`') && matchText.endsWith('`')) {
          parts.push(
            <code key={keyIdx++} className="font-mono text-xs text-rose-700 dark:text-rose-450 bg-rose-50/60 dark:bg-rose-950/40 px-1.5 py-0.5 rounded-md border border-rose-150 dark:border-rose-900/50">
              {matchText.substring(1, matchText.length - 1)}
            </code>
          );
        } else if (matchText.startsWith('/') && matchText.endsWith('/')) {
          parts.push(
            <span key={keyIdx++} className="font-mono text-xs text-emerald-800 dark:text-emerald-450 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded-md border border-emerald-150 dark:border-emerald-900/50">
              {matchText}
            </span>
          );
        }
        currentIdx = inlineRegex.lastIndex;
      }
      
      if (currentIdx < lineText.length) {
        parts.push(<span key={keyIdx++} className="text-slate-900 dark:text-slate-100 font-normal">{lineText.substring(currentIdx)}</span>);
      }
      
      return parts.length > 0 ? parts : lineText;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        flushTable(i.toString());
        listItems.push(trimmed.substring(2));
        continue;
      }
      
      if (trimmed.startsWith('|')) {
        flushList(i.toString());
        if (trimmed.includes('---')) continue;
        const cols = trimmed.split('|').filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
        tableRows.push(cols);
        continue;
      }

      flushList(i.toString());
      flushTable(i.toString());

      if (trimmed.startsWith('###')) {
        renderedElements.push(
          <h4 key={i} className="font-sans font-extrabold text-[15px] text-indigo-950 dark:text-white mt-4 mb-2 tracking-tight">
            {parseInlineFormatting(trimmed.substring(3).trim())}
          </h4>
        );
      } else if (trimmed.startsWith('##')) {
        renderedElements.push(
          <h3 key={i} className="font-sans font-extrabold text-base text-indigo-950 dark:text-white mt-5 mb-2.5 tracking-tight border-b border-slate-200 dark:border-slate-800 pb-1.5">
            {parseInlineFormatting(trimmed.substring(2).trim())}
          </h3>
        );
      } else if (
        trimmed.startsWith('❌') || 
        trimmed.startsWith('✅') || 
        trimmed.startsWith('💡') || 
        trimmed.startsWith('📘') || 
        trimmed.toLowerCase().startsWith('pro tip:') || 
        trimmed.startsWith('🌟') || 
        trimmed.startsWith('✨')
      ) {
        // Red, Green, Blue Premium Structured Accent Boards
        if (trimmed.startsWith('❌')) {
          renderedElements.push(
            <div key={i} className="my-3.5 p-4 bg-rose-50/90 dark:bg-rose-950/20 border-l-4 border-rose-500 rounded-r-2xl text-rose-950 dark:text-rose-200 font-medium text-[14px] leading-relaxed whitespace-pre-wrap shadow-3xs flex items-start gap-3">
              <span className="shrink-0 text-lg leading-none select-none">❌</span>
              <div className="flex-1 font-sans">{parseInlineFormatting(trimmed.substring(1).trim())}</div>
            </div>
          );
        } else if (trimmed.startsWith('✅')) {
          renderedElements.push(
            <div key={i} className="my-3.5 p-4 bg-emerald-50 dark:bg-emerald-950/20 border-l-4 border-emerald-500 rounded-r-2xl text-emerald-950 dark:text-emerald-250 font-medium text-[14px] leading-relaxed whitespace-pre-wrap shadow-3xs flex items-start gap-3">
              <span className="shrink-0 text-lg leading-none select-none">✅</span>
              <div className="flex-1 font-sans">{parseInlineFormatting(trimmed.substring(1).trim())}</div>
            </div>
          );
        } else if (trimmed.startsWith('💡') || trimmed.startsWith('📘') || trimmed.toLowerCase().startsWith('pro tip:')) {
          const isProTip = trimmed.toLowerCase().startsWith('pro tip:');
          const mainString = isProTip ? trimmed : trimmed.substring(1).trim();
          const themeIcon = trimmed.startsWith('💡') ? '💡' : trimmed.startsWith('📘') ? '📘' : '💡';
          renderedElements.push(
            <div key={i} className="my-3.5 p-4 bg-sky-50 dark:bg-sky-950/25 border-l-4 border-sky-450 rounded-r-2xl text-sky-950 dark:text-sky-200 font-medium text-[14px] leading-relaxed whitespace-pre-wrap shadow-3xs flex items-start gap-3">
              <span className="shrink-0 text-lg leading-none select-none">{themeIcon}</span>
              <div className="flex-1 font-sans">{parseInlineFormatting(mainString)}</div>
            </div>
          );
        } else {
          // starts with 🌟 or ✨
          renderedElements.push(
            <div key={i} className="my-3.5 p-4 bg-amber-50 dark:bg-amber-950/20 border-l-4 border-amber-500 rounded-r-2xl text-amber-950 dark:text-amber-200 font-medium text-[14px] leading-relaxed whitespace-pre-wrap shadow-3xs flex items-start gap-3">
              <span className="shrink-0 text-lg leading-none select-none">{trimmed.substring(0, 1)}</span>
              <div className="flex-1 font-sans">{parseInlineFormatting(trimmed.substring(1).trim())}</div>
            </div>
          );
        }
      } else if (trimmed.length > 0) {
        renderedElements.push(
          <p key={i} className="text-[14px] text-slate-850 dark:text-slate-200 leading-relaxed my-2.5 font-normal">
            {parseInlineFormatting(line)}
          </p>
        );
      }
    }

    flushList('final');
    flushTable('final');

    return <div className="space-y-1">{renderedElements}</div>;
  };

  return (
    <div className="space-y-6 animate-fade-in p-1 font-sans">
      
      {/* ================= TOP SECTION: PREMIUM COACH PROFILE CARD ================= */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-white flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-xs">
        
        <div className="flex flex-col md:flex-row items-center gap-5 z-10 text-center md:text-left">
          <div className="w-18 h-18 bg-indigo-50 dark:bg-slate-800 rounded-2xl border border-indigo-100 dark:border-slate-700 flex items-center justify-center text-5xl shadow-3xs select-none">
            {currentCoach.avatar}
          </div>
          <div className="space-y-1.5 max-w-lg">
            <div className="flex flex-col md:flex-row items-center gap-2">
              <h3 className="font-display font-extrabold text-xl text-slate-900 dark:text-white tracking-tight">
                {getCoachDisplayName(currentCoach.name)}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200 dark:border-indigo-900/30 select-none">
                {currentCoach.accent} • AI Advisor
              </span>
            </div>
            
            <p className="text-sm text-slate-750 dark:text-slate-300 leading-relaxed font-normal">
              “Welcome! I’m {getCoachDisplayName(currentCoach.name)}, your professional English training assistant. Pick any scenario exercise cards below, or consult me on any grammar queries you possess!”
            </p>
          </div>
        </div>

        {/* Dynamic Coach Switching Selector Panel with zero-overlapping clear structure */}
        <div className="flex flex-col items-center md:items-end gap-2 z-10 bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shrink-0 shadow-3xs">
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tracking-wider font-extrabold uppercase leading-none select-none">
            Select Your Mentor
          </span>
          <div className="flex items-center gap-2">
            {ELEVENLABS_PRESETS.map((p) => {
              const isActive = currentCoach.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setCurrentCoach(p);
                  }}
                  className={`w-11 h-11 rounded-full flex items-center justify-center text-2xl transition-all duration-300 relative outline-hidden select-none ${
                    isActive 
                      ? 'bg-indigo-600 hover:bg-indigo-700 border-2 border-indigo-600 scale-110 shadow-md shadow-indigo-100 dark:shadow-none text-white' 
                      : 'bg-white hover:bg-slate-100 dark:bg-slate-800 border border-slate-250 dark:border-slate-700 hover:border-slate-350 shadow-3xs'
                  }`}
                  title={`Switch actively to ${getCoachDisplayName(p.name)}`}
                >
                  {p.avatar}
                  {isActive && (
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-indigo-600 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] text-white">✓</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= SUGGESTIONS GRILLS SECTION ================= */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          <h4 className="font-sans font-extrabold text-[14px] text-slate-900 dark:text-white tracking-tight">Active Learning Drill Prompts</h4>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {QUICK_ACTIONS.map((act) => (
            <div
              key={act.id}
              onClick={() => handleQueryMentor(act.prompt)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4.5 cursor-pointer active:scale-[0.985] transition-all hover:border-indigo-500 hover:shadow-md duration-300 flex flex-col justify-between group shadow-3xs"
            >
              <div className="space-y-1.5 text-left">
                <div className="text-2xl bg-indigo-50 dark:bg-slate-950 w-10 h-10 rounded-xl flex items-center justify-center border border-indigo-120 dark:border-slate-820 shrink-0 mb-2 select-none text-indigo-600">
                  {act.icon}
                </div>
                <h5 className="font-extrabold text-slate-900 dark:text-white text-xs group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-tight">
                  {act.title}
                </h5>
                <p className="text-[11px] text-slate-650 dark:text-slate-400 leading-snug font-medium mt-1">
                  {act.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ================= CHATGPT-STYLE PREMIUM CONVERSATIONAL CHAT BOARD ================= */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between min-h-[500px] h-[580px] overflow-hidden shadow-xs">
        
        {/* Chat Message Lists Thread */}
        <div 
          ref={chatContainerRef}
          className="bg-slate-50/50 dark:bg-slate-950/20 flex-1 overflow-y-auto space-y-6 p-4 md:p-6 scroll-smooth max-h-full"
        >
          {chatHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 max-w-sm mx-auto h-full">
              <div className="w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-950/25 flex items-center justify-center text-indigo-600 dark:text-indigo-405">
                <BookOpen className="w-6.5 h-6.5" />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Begin your English mentor chat
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-semibold">
                  Type any customizable sentence, task, or phrase in the chatbox below to trigger correction analyses. Or tap any prompt guide card above.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6 py-1">
              {chatHistory.map((h, i) => (
                <div 
                  key={h.id || i}
                  className={`flex items-start gap-4 max-w-[85%] md:max-w-[80%] ${
                    h.sender === 'user' ? 'ml-auto flex-row-reverse text-right' : 'text-left'
                  }`}
                >
                  {/* Avatar badge indicators */}
                  {h.sender === 'assistant' ? (
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-slate-800 border border-indigo-150 dark:border-slate-700 text-2xl flex items-center justify-center shrink-0 shadow-3xs select-none">
                      {currentCoach.avatar}
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0 uppercase font-mono shadow-3xs select-none">
                      ME
                    </div>
                  )}

                  {/* Message details layout */}
                  <div className="space-y-1.5 flex-1 max-w-full">
                    
                    {/* Header bar labels with high contrast meta text */}
                    <div className={`flex items-center gap-2 text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase font-black tracking-wider ${h.sender === 'user' ? 'flex-row-reverse text-right' : 'text-left'}`}>
                      <span>{h.sender === 'user' ? 'You' : `${getCoachDisplayName(currentCoach.name)} (Mentor)`}</span>
                      <span>•</span>
                      <span>{h.timestamp}</span>
                    </div>

                    {/* Highly readable, vivid, daylight-safe bubble card */}
                    <div className={`p-5 rounded-3xl relative border shadow-sm text-left ${
                      h.sender === 'user'
                        ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 text-white border-indigo-650 rounded-tr-none'
                        : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-250 dark:border-slate-800 rounded-tl-none pr-4'
                    }`}>
                      {h.sender === 'user' ? (
                        <p className="text-[14px] font-semibold leading-relaxed whitespace-pre-wrap select-text italic">
                          "{h.text}"
                        </p>
                      ) : (
                        <div className="space-y-1 select-text">
                          <MessageFormatter text={h.text} />
                        </div>
                      )}

                      {/* Small speaker controls cleanly inside the bubble for assistant feedback */}
                      {h.sender === 'assistant' && (
                        <div className="flex justify-end mt-3 border-t border-slate-100 dark:border-slate-800/40 pt-2.5">
                          <button
                            type="button"
                            onClick={() => toggleSpeechPlayback(h.id, h.text)}
                            className={`px-3 py-1.5 rounded-xl transition-all border flex items-center gap-1.5 text-xs font-bold leading-none select-none ${
                              activeSpeechMsgId === h.id
                                ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-sm scale-102'
                                : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                            title={activeSpeechMsgId === h.id ? "Stop spoken player" : "Listen aloud"}
                          >
                            {activeSpeechMsgId === h.id ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5 animate-pulse text-slate-950" />
                                <span>Stop Speech</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                                <span>Speak Voice</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* High quality clean typing spinner */}
              {isTyping && (
                <div className="flex items-start gap-4 max-w-[80%]">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-slate-800 border border-indigo-150 dark:border-slate-705 text-2xl flex items-center justify-center shrink-0 shadow-3xs select-none">
                    {currentCoach.avatar}
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase font-black tracking-wider">
                      {getCoachDisplayName(currentCoach.name)} is formatting feedback...
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 px-5 py-3 rounded-2xl rounded-tl-none shadow-3xs flex items-center gap-1.5 w-max">
                      <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:0s]" />
                      <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:150ms]" />
                      <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:300ms]" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={bottomRef} className="h-2" />
            </div>
          )}
        </div>

        {/* Input Text Form area with solid high-contrast borders */}
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            if (inputText.trim()) {
              handleQueryMentor(inputText);
            }
          }}
          className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3 shrink-0 shadow-xs"
        >
          {chatHistory.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              title="Clear entire learning thread logs"
              className="p-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-950 dark:hover:bg-slate-900 rounded-2xl text-slate-500 hover:text-red-650 border border-slate-250 dark:border-slate-805 shrink-0 transition-all shadow-3xs flex items-center justify-center"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <div className="relative flex-1">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`Ask ${getCoachDisplayName(currentCoach.name)} any grammar questions or paste correct statements...`}
              disabled={isTyping}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 p-4 pr-12 rounded-2xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
            {inputText.trim() && (
              <button
                type="submit"
                className="absolute right-2.5 top-1/2 transform -translate-y-1/2 p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md transition-all scale-95 flex items-center justify-center"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>

      </div>

      {/* Static Tips Footer */}
      <div className="p-5 rounded-2xl bg-indigo-50/70 dark:bg-slate-950 text-slate-800 dark:text-slate-300 space-y-1.5 border border-indigo-100 dark:border-slate-850 shadow-3xs">
        <h4 className="text-[11px] font-extrabold text-indigo-750 dark:text-indigo-400 flex items-center gap-1.5 uppercase tracking-wider select-none">
          <HeartHandshake className="w-4 h-4 text-emerald-500" />
          Shadowing & Accent softening recommendation
        </h4>
        <p className="text-[12.5px] leading-relaxed font-medium">
          Our AI trainer learns from your conversation logs. Press the **Speak Voice** controls inside any AI bubble card to practice listen-and-repeat shadowing exercises in American or British accent presets. Active repetition build muscular tempo confidence fast!
        </p>
      </div>

    </div>
  );
}
