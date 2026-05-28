import React, { useState } from 'react';
import { VoiceCharacter, UserProfile } from '../types';
import { VOICE_CHARACTERS } from '../data/sessions';
import { Megaphone, Check, Lock, Play, Pause, Sparkles, Volume2 } from 'lucide-react';
import { playVoice, stopVoice, ELEVENLABS_PRESETS } from '../lib/audioService';

interface VoiceSelectionProps {
  userProfile: UserProfile;
  onChangeVoice: (voiceId: string) => void;
}

export default function VoiceSelection({ userProfile, onChangeVoice }: VoiceSelectionProps) {
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);

  const handlePreviewVoice = (voice: VoiceCharacter, e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      if (playingVoiceId === voice.id) {
        stopVoice();
        setPlayingVoiceId(null);
        return;
      }

      setPlayingVoiceId(voice.id);

      const phrases = [
        `Hello! My name is ${voice.name}. I will be your English coach using a clear ${voice.accent}. Let's boost your conversational fluency together!`,
        `Hi! Ready to practice? I'm ${voice.name}, your ${voice.accent} expert tutor. Today we are focusing on your confidence level!`,
        `Hey there! I am ${voice.name}. I look forward to analyzing your vocabulary and providing useful pronunciation feedback.`
      ];
      const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];
      
      const presetIdMap: Record<string, string> = {
        'char-emma': 'Xb7hH8MSUJpSbSDYk0k2',    // Alice
        'char-sophia': 'hpp4J3VqNfWAUOO0d1Us',  // Bella
        'char-ethan': 'TX3LPaxmHKxFdv7VOQHJ',   // Liam
        'char-liam': 'IKne3meq5aSn9XLyUdCD',    // Charlie
        'char-noah': 'JBFqnCBsd6RMkjVDRZzb'     // George
      };

      const matchedId = presetIdMap[voice.id] || 'Xb7hH8MSUJpSbSDYk0k2';
      const activePreset = ELEVENLABS_PRESETS.find(p => p.id === matchedId) || ELEVENLABS_PRESETS[0];

      playVoice(
        randomPhrase,
        activePreset,
        () => setPlayingVoiceId(voice.id),
        () => setPlayingVoiceId(null),
        () => setPlayingVoiceId(null)
      );
    } catch (err) {
      console.error(err);
      setPlayingVoiceId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in p-1">
      
      {/* Visual Banner */}
      <div className="p-5 rounded-3xl bg-linear-to-r from-emerald-900/40 via-teal-900/30 to-indigo-950/40 border border-emerald-500/15 flex items-center justify-between">
        <div className="space-y-1 max-w-[70%]">
          <div className="inline-flex items-center gap-1 bg-emerald-900/50 text-emerald-400 text-[10px] font-mono px-2 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" />
            <span>High Fidelity Neural Audio</span>
          </div>
          <h3 className="font-display font-bold text-lg leading-tight">Elite Native Voice Cast</h3>
          <p className="text-[11px] text-slate-400 leading-snug">
            Each character introduces unique speaking speed, feedback strictness, and cultural idioms.
          </p>
        </div>
        <div className="w-16 h-16 rounded-full bg-slate-900/80 border border-emerald-500/20 flex items-center justify-center animate-pulse">
          <Volume2 className="w-8 h-8 text-emerald-400" />
        </div>
      </div>

      {/* Grid of Voice Cards */}
      <div className="space-y-3.5">
        {VOICE_CHARACTERS.map((char) => {
          const isSelected = userProfile.selectedVoiceId === char.id;
          const isPlaying = playingVoiceId === char.id;

          return (
            <div
              key={char.id}
              onClick={() => onChangeVoice(char.id)}
              className={`p-4 rounded-3xl border transition-all duration-350 cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden ${isSelected ? 'bg-slate-900/95 border-emerald-500/90 shadow-lg shadow-emerald-500/[0.04]' : 'bg-slate-900/35 border-slate-800/85 hover:border-slate-700/80'}`}
            >
              {/* Highlight background strip for selected item */}
              {isSelected && (
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-linear-to-b from-emerald-400 to-emerald-600" />
              )}

              {/* Character Details */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-linear-to-tr from-slate-800 to-slate-950 border border-slate-750 flex items-center justify-center text-3xl shadow-xs shrink-0 select-none">
                  {char.avatar}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-display font-bold text-base text-white">{char.name}</h4>
                    <span className="text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 rounded-md bg-slate-800/60 text-slate-300">
                      {char.accent}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed max-w-sm">
                    {char.description}
                  </p>
                  
                  {/* Metadata labels */}
                  <div className="flex items-center gap-3 pt-1.5">
                    <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                      Speed: <span className="text-slate-300 font-semibold">{char.speed}</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                      Gender: <span className="text-slate-300 font-semibold">{char.gender}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 w-full md:w-auto justify-end pt-3 md:pt-0 border-t md:border-t-0 border-slate-800/50">
                <button
                  type="button"
                  onClick={(e) => handlePreviewVoice(char, e)}
                  className={`p-2 px-3.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-all ${isPlaying ? 'bg-indigo-950/80 text-indigo-400 border border-indigo-500/30' : 'bg-slate-950 text-emerald-400 border border-slate-800 hover:bg-slate-900 border-indigo-500/10'}`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 text-indigo-400 fill-indigo-400 animate-pulse" />
                      <span>Pause Demo</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-emerald-400 stroke-emerald-400" />
                      <span>Test Voice</span>
                    </>
                  )}
                </button>
                
                <div 
                  className={`p-2 rounded-2xl flex items-center justify-center shrink-0 border transition-all ${isSelected ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-950 text-slate-600 border-slate-850'}`}
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                </div>
              </div>

            </div>
          );
        })}
      </div>
      
    </div>
  );
}
