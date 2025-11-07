'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SelectionPage() {
  const [hoveredStyle, setHoveredStyle] = useState<string | null>(null);
  const [autoSelectingStyle, setAutoSelectingStyle] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  
  const router = useRouter();
  const hoverTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoSelectTimerRef = useRef<NodeJS.Timeout | null>(null);
  const speechSynthesisRef = useRef<SpeechSynthesis | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    setIsLoaded(true);
    speechSynthesisRef.current = window.speechSynthesis;
    
    try {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.log('Audio context not supported');
    }

    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
      if (autoSelectTimerRef.current) {
        clearTimeout(autoSelectTimerRef.current);
      }
      if (speechSynthesisRef.current) {
        speechSynthesisRef.current.cancel();
      }
    };
  }, []);

  const playAccessibilityTone = (frequency = 440, duration = 0.4) => {
    if (!audioContextRef.current) return;
    
    try {
      const oscillator = audioContextRef.current.createOscillator();
      const gainNode = audioContextRef.current.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContextRef.current.destination);
      
      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0, audioContextRef.current.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.08, audioContextRef.current.currentTime + 0.1);
      gainNode.gain.linearRampToValueAtTime(0, audioContextRef.current.currentTime + duration);
      
      oscillator.start(audioContextRef.current.currentTime);
      oscillator.stop(audioContextRef.current.currentTime + duration);
    } catch (e) {
      console.log('Audio playback error');
    }
  };

  const speakText = (text: string, rate = 0.9) => {
    if (!speechSynthesisRef.current) return;
    
    speechSynthesisRef.current.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = 1;
    utterance.volume = 1;
    
    const voices = speechSynthesisRef.current.getVoices();
    const englishVoice = voices.find(voice => 
      voice.lang.startsWith('en') && voice.localService === false
    );
    if (englishVoice) {
      utterance.voice = englishVoice;
    }
    
    speechSynthesisRef.current.speak(utterance);
  };

  const handleStyleSelect = (style: string) => {
    playAccessibilityTone(523.25, 0.5);
    
    if (style === 'Default Style') {
      document.body.className = 'antialiased selected-default';
    } else if (style === 'Accessible Style') {
      document.body.className = 'antialiased selected-accessible';
    }
    
    sessionStorage.setItem('selectedStyle', style);
    
    setTimeout(() => {
      router.push('/creation');
    }, 400);
  };

  const handleStyleHover = (style: string, isHovering: boolean) => {
    if (isHovering) {
      setHoveredStyle(style);
      
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
      if (autoSelectTimerRef.current) {
        clearTimeout(autoSelectTimerRef.current);
      }
      
      hoverTimerRef.current = setTimeout(() => {
        if (style === 'Default Style') {
          speakText("Default Style. For a full spectrum of colors and artistic nuance. Automatically selecting in 2 seconds.");
        } else if (style === 'Accessible Style') {
          speakText("Accessible Style. Designed with high contrast for visual clarity. Automatically selecting in 2 seconds.");
        }
        
        autoSelectTimerRef.current = setTimeout(() => {
          setAutoSelectingStyle(style);
          speakText(`Selected ${style}. Moving to creation screen.`);
          
          setTimeout(() => {
            handleStyleSelect(style);
          }, 1500);
          
        }, 2000);
        
      }, 500);
    } else {
      setHoveredStyle(null);
      setAutoSelectingStyle(null);
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
      if (autoSelectTimerRef.current) {
        clearTimeout(autoSelectTimerRef.current);
      }
      if (speechSynthesisRef.current) {
        speechSynthesisRef.current.cancel();
      }
    }
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-6"
      style={{ 
        opacity: isLoaded ? 1 : 0,
        transition: 'opacity 0.6s ease-in-out'
      }}
    >
      <div className="max-w-4xl w-full mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Welcome to Echo Canvas
          </h1>
          
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto leading-relaxed">
            Transform your sounds into beautiful, accessible art through AI
          </p>
          
          <div className="card inline-block px-6 py-3 hover-lift mb-4">
            <p className="text-lg text-white font-medium">
              To begin, please choose your preferred visual style:
            </p>
          </div>

          <div className="card p-4 max-w-md mx-auto">
            <p className="text-blue-200 text-sm mb-2 text-center">
              💡 Hover over any style for 2 seconds to automatically select it
            </p>
          </div>
        </div>
        
        {/* Style Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          {/* Default Style Card */}
          <button
            onClick={() => handleStyleSelect('Default Style')}
            onMouseEnter={() => handleStyleHover('Default Style', true)}
            onMouseLeave={() => handleStyleHover('Default Style', false)}
            className={`card p-8 text-left cursor-pointer focus-ring group ${
              hoveredStyle === 'Default Style' ? 'ring-4 ring-purple-400/50' : ''
            } ${autoSelectingStyle === 'Default Style' ? 'bg-purple-500/20' : ''}`}
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
              </div>
              <h2 className="text-2xl font-semibold text-white">Default Style</h2>
            </div>
            
            <div className="w-full h-36 bg-gradient-to-br from-purple-400 to-pink-500 rounded-xl mb-4 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
              {autoSelectingStyle === 'Default Style' ? (
                <div className="text-white text-center">
                  <p className="text-lg font-medium mb-2">🎨</p>
                  <p className="text-sm">Selecting...</p>
                </div>
              ) : (
                <div className="w-16 h-16 bg-white/20 rounded-full backdrop-blur-sm flex items-center justify-center">
                  <svg className="w-8 h-8 text-white/90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                  </svg>
                </div>
              )}
            </div>
            
            <p className="text-blue-100 leading-relaxed mb-4 text-center">
              For a full spectrum of colors and artistic nuance.
            </p>
            
            <div className="flex justify-center pt-4 border-t border-white/20">
              <span className="text-purple-300 text-sm font-medium">
                {autoSelectingStyle === 'Default Style' ? '🔄 Auto-selecting...' : 'Full Color Spectrum'}
              </span>
            </div>
          </button>
          
          {/* Accessible Style Card */}
          <button
            onClick={() => handleStyleSelect('Accessible Style')}
            onMouseEnter={() => handleStyleHover('Accessible Style', true)}
            onMouseLeave={() => handleStyleHover('Accessible Style', false)}
            className={`card p-8 text-left cursor-pointer focus-ring group border-2 border-yellow-400/40 ${
              hoveredStyle === 'Accessible Style' ? 'ring-4 ring-yellow-400/50' : ''
            } ${autoSelectingStyle === 'Accessible Style' ? 'bg-yellow-500/20' : ''}`}
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-gray-800 rounded-xl flex items-center justify-center border-2 border-yellow-400 group-hover:scale-105 transition-transform">
                <svg className="w-7 h-7 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </div>
              <h2 className="text-2xl font-semibold text-white">Accessible Style</h2>
            </div>
            
            <div className="w-full h-36 bg-gradient-to-br from-gray-700 to-gray-900 rounded-xl mb-4 flex items-center justify-center border-2 border-yellow-400 transition-transform duration-300 group-hover:scale-105">
              {autoSelectingStyle === 'Accessible Style' ? (
                <div className="text-white text-center">
                  <p className="text-lg font-medium mb-2 text-yellow-300">♿</p>
                  <p className="text-sm text-yellow-300">Selecting...</p>
                </div>
              ) : (
                <div className="w-16 h-16 bg-yellow-400 rounded-full flex items-center justify-center shadow-lg">
                  <svg className="w-8 h-8 text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                  </svg>
                </div>
              )}
            </div>
            
            <p className="text-blue-100 leading-relaxed mb-4 text-center">
              Designed with high contrast for visual clarity.
            </p>
            
            <div className="flex justify-center pt-4 border-t border-yellow-400/30">
              <span className="text-yellow-300 text-sm font-medium">
                {autoSelectingStyle === 'Accessible Style' ? '🔄 Auto-selecting...' : 'High Contrast Design'}
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}


