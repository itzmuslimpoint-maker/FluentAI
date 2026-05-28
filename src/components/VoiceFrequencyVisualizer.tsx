import React, { useState, useEffect, useRef } from 'react';

interface VoiceFrequencyVisualizerProps {
  isActive: boolean;
  colorPreset?: 'emerald' | 'indigo' | 'mixed';
  scale?: number;
}

export function VoiceFrequencyVisualizer({ 
  isActive, 
  colorPreset = 'mixed',
  scale = 1.0 
}: VoiceFrequencyVisualizerProps) {
  const [phase, setPhase] = useState(0);
  const [opacity, setOpacity] = useState(0);
  const rafRef = useRef<number | null>(null);

  // Handle smooth transition fade in/out of the visuals
  useEffect(() => {
    let fadeInterval: any;
    if (isActive) {
      fadeInterval = setInterval(() => {
        setOpacity((prev) => {
          if (prev >= 1) {
            clearInterval(fadeInterval);
            return 1;
          }
          return prev + 0.15;
        });
      }, 30);
    } else {
      fadeInterval = setInterval(() => {
        setOpacity((prev) => {
          if (prev <= 0) {
            clearInterval(fadeInterval);
            return 0;
          }
          return prev - 0.15;
        });
      }, 30);
    }

    return () => {
      if (fadeInterval) clearInterval(fadeInterval);
    };
  }, [isActive]);

  // RequestAnimationFrame cycle for the dynamic waves
  useEffect(() => {
    if (!isActive && opacity === 0) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const animate = () => {
      setPhase((prev) => (prev + 0.08) % (Math.PI * 2));
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isActive, opacity]);

  if (!isActive && opacity === 0) return null;

  // Generate SVG path for circular sine wave
  const generateWavePath = (
    offset: number, 
    amplitude: number, 
    frequency: number, 
    baseRadius: number,
    center: number
  ) => {
    const points: string[] = [];
    
    // We sample every 4 degrees for smooth curves
    for (let r = 0; r <= 360; r += 4) {
      const angle = (r * Math.PI) / 180;
      
      // Multi-frequency wave oscillation simulating premium frequency modulation synthesized speaker details
      const primarySin = Math.sin(angle * frequency + phase + offset);
      const secondaryCos = Math.cos(angle * (frequency * 1.5) - phase * 0.5 + offset);
      const wave = (primarySin * 0.7 + secondaryCos * 0.3) * amplitude * opacity;
      
      const currentRadius = baseRadius + wave;
      const x = center + Math.cos(angle) * currentRadius;
      const y = center + Math.sin(angle) * currentRadius;
      
      points.push(`${r === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    
    points.push('Z');
    return points.join(' ');
  };

  const center = 110;
  const radius1 = 74 * scale;
  const radius2 = 70 * scale;
  const radius3 = 66 * scale;

  // Amplitude modulates slightly to feel organic and realistic
  const amp1 = (12 + Math.sin(phase) * 3) * scale;
  const amp2 = (9 + Math.cos(phase * 1.2) * 2) * scale;
  const amp3 = (6 + Math.sin(phase * 0.8) * 1.5) * scale;

  const path1 = generateWavePath(0, amp1, 5, radius1, center);
  const path2 = generateWavePath(Math.PI / 2, amp2, 7, radius2, center);
  const path3 = generateWavePath(Math.PI, amp3, 9, radius3, center);

  // Choose color schemes based on preset
  let gradColor1Start = '#10b981'; // Emerald
  let gradColor1End = '#059669';
  let gradColor2Start = '#3b82f6'; // Blue
  let gradColor2End = '#2563eb';
  let gradColor3Start = '#6366f1'; // Indigo
  let gradColor3End = '#4f46e5';

  if (colorPreset === 'indigo') {
    gradColor1Start = '#6366f1';
    gradColor1End = '#4945db';
    gradColor2Start = '#818cf8';
    gradColor2End = '#6366f1';
    gradColor3Start = '#a5b4fc';
    gradColor3End = '#818cf8';
  } else if (colorPreset === 'emerald') {
    gradColor1Start = '#34d399';
    gradColor1End = '#10b981';
    gradColor2Start = '#059669';
    gradColor2End = '#047857';
    gradColor3Start = '#6ee7b7';
    gradColor3End = '#34d399';
  }

  return (
    <div 
      className="absolute pointer-events-none z-0 flex items-center justify-center transition-opacity duration-300"
      style={{ 
        width: `${220 * scale}px`, 
        height: `${220 * scale}px`,
        opacity: opacity 
      }}
    >
      <svg
        width="220"
        height="220"
        viewBox="0 0 220 220"
        className="w-full h-full animate-spin-slow"
        style={{ 
          transform: `scale(${0.85 + opacity * 0.15})`,
          transition: 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
        }}
      >
        <defs>
          <linearGradient id={`${colorPreset}-grad-1`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={gradColor1Start} stopOpacity="0.85" />
            <stop offset="100%" stopColor={gradColor1End} stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id={`${colorPreset}-grad-2`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={gradColor2Start} stopOpacity="0.75" />
            <stop offset="100%" stopColor={gradColor2End} stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id={`${colorPreset}-grad-3`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={gradColor3Start} stopOpacity="0.65" />
            <stop offset="100%" stopColor={gradColor3End} stopOpacity="0.05" />
          </linearGradient>
          
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Outer Halo subtle grid ring */}
        <circle 
          cx={center} 
          cy={center} 
          r={radius2} 
          fill="none" 
          stroke={colorPreset === 'emerald' ? '#10b981' : '#6366f1'} 
          strokeOpacity="0.06" 
          strokeWidth="1" 
          strokeDasharray="4 6"
        />

        {/* Wave Path 1 */}
        <path
          d={path1}
          fill="none"
          stroke={`url(#${colorPreset}-grad-1)`}
          strokeWidth="2.5"
          filter="url(#glow)"
          strokeLinecap="round"
          className="transition-all duration-75"
        />

        {/* Wave Path 2 */}
        <path
          d={path2}
          fill="none"
          stroke={`url(#${colorPreset}-grad-2)`}
          strokeWidth="1.8"
          strokeLinecap="round"
          className="transition-all duration-75"
        />

        {/* Wave Path 3 */}
        <path
          d={path3}
          fill="none"
          stroke={`url(#${colorPreset}-grad-3)`}
          strokeWidth="1.2"
          strokeLinecap="round"
          className="transition-all duration-75"
        />
      </svg>
    </div>
  );
}
