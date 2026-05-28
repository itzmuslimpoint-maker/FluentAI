export interface AssessmentPlan {
  userLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  weaknesses: string[];
  dailyGoal: string;
  recommendedPractices: string[];
  estimatedTimeline: string;
  weeklyMilestones: string[];
  scores: {
    pronunciation: number;
    grammar: number;
    fluency: number;
    vocabulary: number;
    confidence: number;
    speed: number; // WPM
    hesitation: number; // score 10-100
    fillers: number; // count
  };
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  isGuest: boolean;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  goals: string[];
  dailyMinutes: number;
  preferredTime: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  weakness: string;
  coachStyle: 'Friendly' | 'Strict teacher' | 'Motivational' | 'Casual friend';
  selectedVoiceId: string;
  streak: number;
  xp: number;
  sessionsCompleted: number;
  membershipPlan: 'free' | 'pro-monthly' | 'pro-yearly';
  achievements: string[];
  joinedDate: string;
  assessmentPlan?: AssessmentPlan;
}

export interface VoiceCharacter {
  id: string;
  name: string;
  gender: 'Female' | 'Male';
  avatar: string;
  description: string;
  accent: string;
  speed: string;
  pitch: number;
  rate: number;
}

export interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  pronunciationScore?: number;
  corrections?: {
    original: string;
    corrected: string;
    explanation: string;
    wrongWords: string[];
  };
}

export interface PracticeSession {
  id: string;
  title: string;
  category: 'Casual' | 'IELTS' | 'Interview' | 'Debate' | 'Storytelling' | 'Presentation' | 'Travel' | 'Business' | 'Daily';
  description: string;
  roleplayPrompt: string;
  isPremium: boolean;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  xpReward: number;
}

export interface SpeakingAnalytics {
  fluencyScore: number;
  pronunciationScore: number;
  grammarScore: number;
  vocabularyScore: number;
  confidenceScore: number;
  speakingSpeed: number; // WPM
  fillerWords: string[];
  fillerCount: number;
  pauseCount: number;
  overallFeedback: string;
  sentenceEvaluations: Array<{
    original: string;
    fixed: string;
    comment: string;
    score: number;
  }>;
}

export interface CoachQuestion {
  question: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
}
