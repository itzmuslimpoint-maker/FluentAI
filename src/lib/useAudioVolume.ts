import { useState, useEffect, useRef } from 'react';

export function useAudioVolume(isActive: boolean, isMic: boolean = false) {
  const [volume, setVolume] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isActive) {
      setVolume(0);
      cleanupAudio();
      return;
    }

    // Attempt to track real mic input if isMic parameter is true
    if (isMic) {
      initRealMicVolume();
    } else {
      initSimulatedOutputVolume();
    }

    return () => {
      cleanupAudio();
    };
  }, [isActive, isMic]);

  const cleanupAudio = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  };

  const initRealMicVolume = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia not supported');
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const checkVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let total = 0;
        for (let i = 0; i < bufferLength; i++) {
          total += dataArray[i];
        }
        
        const average = total / bufferLength;
        // Normalize 0-255 range to 0.0 - 1.0 with responsive curve
        const normalized = Math.min(1.0, average / 48); 
        setVolume(normalized);

        rafRef.current = requestAnimationFrame(checkVolume);
      };

      rafRef.current = requestAnimationFrame(checkVolume);

    } catch (err) {
      console.warn("Real-time mic feedback error or permission denied. Falling back to simulated voice ripple:", err);
      initSimulatedOutputVolume();
    }
  };

  const initSimulatedOutputVolume = () => {
    let lastVolume = 0.2;
    let targetVolume = 0.5;
    let step = 0;

    const animateSimulation = () => {
      step++;
      
      // Simulate typical voice cadences (syllabic emphasis with brief pauses)
      if (step % 8 === 0) {
        if (Math.random() < 0.16) {
          // Emulate a pause between words or a soft phoneme
          targetVolume = 0.08 + Math.random() * 0.12;
        } else {
          // Emulate active word resonance peak
          targetVolume = 0.45 + Math.random() * 0.55;
        }
      }

      // Linear interpolation to make the glow transition perfectly smooth
      lastVolume = lastVolume + (targetVolume - lastVolume) * 0.22;
      setVolume(lastVolume);

      rafRef.current = requestAnimationFrame(animateSimulation);
    };

    rafRef.current = requestAnimationFrame(animateSimulation);
  };

  return volume;
}
