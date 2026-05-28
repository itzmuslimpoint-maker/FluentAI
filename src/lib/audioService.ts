/**
 * Premium ElevenLabs Audio Engine for Fluentora AI (DMflow Engine)
 */

export interface VoiceProfile {
  id: string;
  name: string;
  gender: 'Female' | 'Male';
  presetName: 'Professional' | 'Friendly' | 'Creator' | 'Sales' | 'Support Agent';
  stability: number;
  similarity_boost: number;
  speed: number; // playbackRate (0.5 to 2.0)
  avatar: string;
  accent: string;
}

// Highly reliable official ElevenLabs pre-made voices
export const ELEVENLABS_PRESETS: VoiceProfile[] = [
  {
    id: 'Xb7hH8MSUJpSbSDYk0k2', // Alice (Emma)
    name: 'Alice',
    gender: 'Female',
    presetName: 'Friendly',
    stability: 0.55,
    similarity_boost: 0.85,
    speed: 1.0,
    avatar: '👩‍🏫',
    accent: 'British Accent'
  },
  {
    id: 'hpp4J3VqNfWAUOO0d1Us', // Bella (Sophia)
    name: 'Bella',
    gender: 'Female',
    presetName: 'Professional',
    stability: 0.75,
    similarity_boost: 0.90,
    speed: 1.0,
    avatar: '👩‍💼',
    accent: 'American Accent'
  },
  {
    id: 'TX3LPaxmHKxFdv7VOQHJ', // Liam (Ethan)
    name: 'Liam',
    gender: 'Male',
    presetName: 'Creator',
    stability: 0.45,
    similarity_boost: 0.75,
    speed: 1.0,
    avatar: '👨‍🚀',
    accent: 'Canadian Accent'
  },
  {
    id: 'IKne3meq5aSn9XLyUdCD', // Charlie (Liam)
    name: 'Charlie',
    gender: 'Male',
    presetName: 'Sales',
    stability: 0.60,
    similarity_boost: 0.80,
    speed: 1.05,
    avatar: '👨‍🎨',
    accent: 'Australian Accent'
  },
  {
    id: 'JBFqnCBsd6RMkjVDRZzb', // George (Noah)
    name: 'George',
    gender: 'Male',
    presetName: 'Support Agent',
    stability: 0.70,
    similarity_boost: 0.85,
    speed: 0.95,
    avatar: '🧔',
    accent: 'Irish Accent'
  }
];

let globalAudio: HTMLAudioElement | null = null;
let currentAudioUrl: string | null = null;
let activePlaybackId: string | null = null;

/**
 * Generate premium speech via secure proxy route
 */
export async function generateSpeechBlobUrl(
  text: string, 
  voiceId: string, 
  stability: number, 
  similarity_boost: number
): Promise<{ url: string; isReal: boolean }> {
  try {
    const res = await fetch('/api/voice/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text,
        voiceId,
        stability,
        similarity_boost
      })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP error ${res.status}`);
    }

    const audioBlob = await res.blob();
    const url = URL.createObjectURL(audioBlob);
    return { url, isReal: true };
  } catch (err: any) {
    console.warn("ElevenLabs generation failed. Falling back to local synthesis.", err.message);
    
    // Fallback: build standard SpeechSynthesis utterance URL context
    // This provides a smooth user experience even if API keys aren't configured yet
    return { url: '', isReal: false };
  }
}

/**
 * Sanitize and truncate a text for optimal speech synthesis, protecting ElevenLabs quotas
 */
export function cleanAndTruncateTextForTTS(text: string, maxLen: number = 300): string {
  if (!text) return "";

  // Remove markdown, links, dividers, etc.
  let clean = text
    .replace(/[#*`_~]/g, '') // remove markdown symbols
    .replace(/\[.*?\]\(.*?\)/g, '') // remove markdown links
    .replace(/[-|]{3,}/g, '') // remove markdown tables dividers
    .replace(/\|/g, ', ') // replace table pipes with pausing intervals
    .trim();

  if (clean.length <= maxLen) {
    return clean;
  }

  // Find last sentence ending within maxLen limit to prevent mid-sentence cutting
  const sliced = clean.substring(0, maxLen);
  const lastPunct = Math.max(
    sliced.lastIndexOf('. '),
    sliced.lastIndexOf('! '),
    sliced.lastIndexOf('? '),
    sliced.lastIndexOf('\n')
  );

  if (lastPunct > 50) {
    return clean.substring(0, lastPunct + 1).trim();
  }

  return sliced.trim() + " ...";
}

/**
 * Global audio playback routine
 */
export function playVoice(
  text: string,
  profile: VoiceProfile,
  onStart?: () => void,
  onEnd?: () => void,
  onError?: (errMessage: string) => void
): HTMLAudioElement | null {
  // Stop existing audio first
  stopVoice();

  const playbackId = Math.random().toString(36).substring(2);
  activePlaybackId = playbackId;

  onStart?.();

  // Pre-process, clean and smart-truncate the speaking text to prevent massive quota depletion
  const ttsText = cleanAndTruncateTextForTTS(text);

  // Create absolute fallback if speechSynthesis or failure is detected
  generateSpeechBlobUrl(ttsText, profile.id, profile.stability, profile.similarity_boost)
    .then(({ url, isReal }) => {
      // If a newer playback has been started or voice was stopped, ignore this resolution
      if (activePlaybackId !== playbackId) {
        if (isReal && url) {
          URL.revokeObjectURL(url);
        }
        return;
      }

      if (isReal && url) {
        if (currentAudioUrl) {
          URL.revokeObjectURL(currentAudioUrl);
        }
        currentAudioUrl = url;
        const audio = new Audio(url);
        audio.playbackRate = profile.speed;
        
        audio.onended = () => {
          if (activePlaybackId === playbackId) {
            onEnd?.();
          }
        };
        audio.onerror = (e) => {
          console.error("Audio tag error:", e);
          if (activePlaybackId === playbackId) {
            onError?.("Unable to decode premium audio.");
            onEnd?.();
          }
        };

        globalAudio = audio;
        audio.play().catch(err => {
          console.warn("Autoplay blocked by browser. User gesture required.", err);
          if (activePlaybackId === playbackId) {
            onError?.("Autoplay is blocked by your browser. Please click Play.");
            onEnd?.();
          }
        });
      } else {
        // Safe Elegant Browser Speech Synthesis Fallback
        try {
          const synth = window.speechSynthesis;
          synth.cancel();
          const utterance = new SpeechSynthesisUtterance(ttsText);
          
          if (profile.accent.includes('British')) utterance.lang = 'en-GB';
          else utterance.lang = 'en-US';

          utterance.rate = profile.speed;
          
          let endCalled = false;
          const safeEnd = () => {
            if (!endCalled && activePlaybackId === playbackId) {
              endCalled = true;
              onEnd?.();
            }
          };

          utterance.onend = () => {
            safeEnd();
          };
          utterance.onerror = () => {
            safeEnd();
          };

          synth.speak(utterance);

          // SAFETY NET: SpeechSynthesis onend doesn't fire reliably in all browsers.
          // Estimate speech duration (~130 words per minute at normal rate) and set a max timeout.
          const wordCount = ttsText.split(/\s+/).length;
          const estimatedDurationMs = Math.max(3000, (wordCount / (2.2 * profile.speed)) * 1000 + 1500);
          setTimeout(() => {
            if (!endCalled && activePlaybackId === playbackId) {
              console.warn("SpeechSynthesis safety timeout triggered — onend did not fire.");
              // Check if synthesis is still speaking
              if (!synth.speaking) {
                safeEnd();
              } else {
                // Give it one more chance, then force end
                setTimeout(() => {
                  safeEnd();
                }, 2000);
              }
            }
          }, estimatedDurationMs);
          
        } catch (fallErr) {
          console.error("Critical fallback failure:", fallErr);
          if (activePlaybackId === playbackId) {
            onEnd?.();
          }
        }
      }
    })
    .catch((err) => {
      if (activePlaybackId === playbackId) {
        console.error(err);
        onError?.(err.message || "Voice initialization error.");
        onEnd?.();
      }
    });

  return globalAudio;
}

/**
 * Stop active sound playback
 */
export function stopVoice() {
  activePlaybackId = null; // Invalidate any in-progress async speech synthesis
  if (globalAudio) {
    try {
      globalAudio.pause();
    } catch (e) {}
    globalAudio = null;
  }
  try {
    window.speechSynthesis.cancel();
  } catch (e) {}
}
