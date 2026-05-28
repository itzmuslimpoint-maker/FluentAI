import React, { useState } from 'react';
import { UserProfile, PracticeSession } from '../types';
import { VOICE_CHARACTERS, PRACTICE_SESSIONS } from '../data/sessions';
import { 
  BarChart, Users, Star, DollarSign, BrainCircuit, BookOpen, Sparkles, 
  Settings, ArrowRight, ShieldCheck, Check, Trash2, Edit 
} from 'lucide-react';
import OmnidimensionStudio from './OmnidimensionStudio';

interface AdminPanelProps {
  onClose: () => void;
}

export default function AdminPanel({ onClose }: AdminPanelProps) {
  const [viewTab, setViewTab] = useState<'omnidimension' | 'telemetry'>('omnidimension');
  const [sessionList, setSessionList] = useState<PracticeSession[]>(PRACTICE_SESSIONS.slice(0, 5));
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState('Casual');

  const handleAddSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newSess: PracticeSession = {
      id: `sess-custom-${Date.now()}`,
      title: newTitle,
      category: newCat as any,
      description: "Custom admin-designed English speech prompt.",
      roleplayPrompt: "Act as a specialist advisor to the user's custom question.",
      isPremium: true,
      difficulty: "Intermediate",
      xpReward: 30
    };

    setSessionList([newSess, ...sessionList]);
    setNewTitle('');
    alert("New custom scenario deployed successfully! Available on practice panels.");
  };

  const handleDeleteSession = (id: string) => {
    setSessionList(sessionList.filter(s => s.id !== id));
  };

  // Mock Admin telemetry values
  const stats = [
    { label: "Active Speakers", total: "14,842", sub: "+8% this week", icon: <Users className="w-5 h-5 text-emerald-400" /> },
    { label: "Stripe Recurring", total: "$124,590", sub: "+12% this month", icon: <DollarSign className="w-5 h-5 text-indigo-400" /> },
    { label: "Gemini Tokens Run", total: "49.5M", sub: "99.9% uptime latency", icon: <BrainCircuit className="w-5 h-5 text-teal-400" /> },
    { label: "Premium Members", total: "4,952", sub: "31% convert ratio", icon: <Star className="w-5 h-5 text-amber-400" /> }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 text-white overflow-y-auto p-4 md:p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-8 pb-12">
        
        {/* Header toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-900 pb-5 gap-4">
          <div className="space-y-1">
            <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase tracking-widest block font-bold">ADMIN OPERATIONAL DECISION MODULE</span>
            <h2 className="text-xl font-display font-black">Fluentora Operational Control Center</h2>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="p-1 bg-slate-900 rounded-xl border border-slate-800 flex">
              <button
                onClick={() => setViewTab('omnidimension')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${viewTab === 'omnidimension' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-450 hover:text-white'}`}
              >
                OmniDimension Agent Studio
              </button>
              <button
                onClick={() => setViewTab('telemetry')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${viewTab === 'telemetry' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-455 hover:text-white'}`}
              >
                Telemetry Statistics
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 px-4 bg-slate-900 hover:bg-slate-850 rounded-xl text-xs font-bold text-slate-300 transition-all border border-slate-800"
            >
              Exit Console
            </button>
          </div>
        </div>

        {viewTab === 'omnidimension' ? (
          <OmnidimensionStudio />
        ) : (
          <div className="space-y-8">
            {/* 1. Statistics grids */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {stats.map((it) => (
                <div key={it.label} className="p-4 rounded-3xl bg-slate-900/40 border border-slate-850 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-slate-500 font-mono font-bold uppercase">{it.label}</span>
                    {it.icon}
                  </div>
                  <div>
                    <span className="text-2xl font-display font-black">{it.total}</span>
                    <span className="text-[9px] text-emerald-400 font-mono block mt-0.5">{it.sub}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left panel: Simulated User Track */}
              <div className="p-5 rounded-3xl bg-slate-900/30 border border-slate-850 space-y-4">
                <h3 className="text-sm font-bold font-display text-white flex items-center gap-1.5 border-b border-slate-900 pb-3">
                  <Star className="w-4 h-4 text-emerald-400" />
                  Recent Stripe Subscriber Logs
                </h3>

                <div className="space-y-3">
                  {[
                    { name: "Johnathan M.", email: "j.m@gmail.com", price: "$99/yr", date: "Today, 3:15 PM" },
                    { name: "Suki T.", email: "suki@edu.co.jp", price: "$19/mo", date: "Today, 1:40 PM" },
                    { name: "Carlos R.", email: "carlos_r@outlook.es", price: "$19/mo", date: "Today, 12:20 PM" },
                    { name: "Drayson P.", email: "dray@ucl.ac.uk", price: "$99/yr", date: "Yesterday" }
                  ].map((sub, i) => (
                    <div key={i} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-950/40 border border-slate-900">
                      <div>
                        <span className="font-bold text-slate-200 block">{sub.name}</span>
                        <span className="text-[10px] text-slate-500 block">{sub.email}</span>
                      </div>
                      <div className="text-right font-mono">
                        <span className="text-emerald-400 font-bold block">{sub.price}</span>
                        <span className="text-[8px] text-slate-500 block">{sub.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right panel: Content Deployment and admin custom adding */}
              <div className="p-5 rounded-3xl bg-slate-900/30 border border-slate-850 space-y-4">
                <h3 className="text-sm font-bold font-display text-white flex items-center gap-1.5 border-b border-slate-900 pb-3">
                  <BookOpen className="w-4 h-4 text-indigo-400" />
                  Scenario Content Manager
                </h3>

                <form onSubmit={handleAddSession} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 mb-1">Scenario Title</label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Explaining Web3 Tech stack"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-850 p-2 px-3 text-xs rounded-lg text-slate-200 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex gap-2.5">
                    <div className="flex-1">
                      <label className="block text-[10px] font-mono font-bold text-slate-500 mb-1">Category</label>
                      <select
                        value={newCat}
                        onChange={(e) => setNewCat(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-850 p-2 rounded-lg text-xs text-slate-400 focus:outline-hidden"
                      >
                        <option>Casual</option>
                        <option>IELTS</option>
                        <option>Interview</option>
                        <option>Business</option>
                      </select>
                    </div>

                    <div className="flex items-end flex-1">
                      <button
                        type="submit"
                        className="w-full p-2 bg-indigo-500 hover:bg-indigo-600 text-slate-950 font-bold text-xs rounded-lg transition-all"
                      >
                        Deploy Scenario
                      </button>
                    </div>
                  </div>
                </form>

                {/* List of custom additions */}
                <div className="space-y-2 pt-2.5 border-t border-slate-900">
                  <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">Active Scenario Lists</span>
                  {sessionList.map((sc) => (
                    <div key={sc.id} className="flex items-center justify-between p-2 rounded-xl bg-slate-950/20 border border-slate-850 text-xs">
                      <div>
                        <span className="font-semibold text-slate-200">{sc.title}</span>
                        <span className="text-[9px] text-slate-500 block">{sc.category} • {sc.difficulty}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSession(sc.id)}
                        className="text-red-400 hover:text-red-500 p-1 rounded-sm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
