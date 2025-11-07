'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface VoiceState {
  isListening: boolean;
  voiceCommand: string;
  showIndicator: boolean;
}

export default function selectionScreen() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hoveredStyle, setHoveredStyle] = useState<string | null>(null);
  const [autoSelectingStyle, setAutoSelectingStyle] = useState<string | null>(null);
  const [voiceState, setVoiceState] = useState<VoiceState>({
    isListening: false,
    voiceCommand: '',
    showIndicator: false
  });
  
  const router = useRouter();
  const hoverTimerRef = useRef<NodeJS.Timeout>();
  const autoSelectTimerRef = useRef<NodeJS.Timeout>();
  const recognitionRef = useRef<any>(null);

  // Initialize voice recognition - SELECTION SCREEN ONLY
  useEffect(() => {
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => {
        setVoiceState(prev => ({ ...prev, isListening: true, showIndicator: true }));
      };

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        
        if (finalTranscript) {
          setVoiceState(prev => ({ ...prev, voiceCommand: finalTranscript }));
          processVoiceCommand(finalTranscript.toLowerCase());
        }
      };

      recognitionRef.current.onerror = () => {
        setVoiceState(prev => ({ ...prev, isListening: false, showIndicator: false }));
        setTimeout(() => startVoiceRecognition(), 1000);
      };

      recognitionRef.current.onend = () => {
        setVoiceState(prev => ({ ...prev, isListening: false, showIndicator: false }));
        setTimeout(() => startVoiceRecognition(), 500);
      };

      startVoiceRecognition();
    }

    const loadTimer = setTimeout(() => {
      setIsLoaded(true);
    }, 300);

    return () => {
      clearTimeout(loadTimer);
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (autoSelectTimerRef.current) clearTimeout(autoSelectTimerRef.current);
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startVoiceRecognition = () => {
    if (recognitionRef.current && !voiceState.isListening) {
      try {
        recognitionRef.current.start();
      } catch (error) {
        setTimeout(() => startVoiceRecognition(), 1000);
      }
    }
  };

  // SELECTION SCREEN SPECIFIC COMMANDS ONLY
  const processVoiceCommand = (command: string) => {
    console.log('Selection Screen - Processing command:', command);
    
    if (command.includes('default') || command.includes('normal') || command.includes('standard') || command.includes('first') || command.includes('1')) {
      handleStyleSelect('Default Style');
    } else if (command.includes('accessible') || command.includes('high contrast') || command.includes('contrast') || command.includes('second') || command.includes('2')) {
      handleStyleSelect('Accessible Style');
    } else if (command.includes('help') || command.includes('what can i say')) {
      speakText("On the selection screen, say 'default style' or 'accessible style' to choose your visual style. You can also hover over any style for 2 seconds to automatically select it.");
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleStyleHover = (style: string, isHovering: boolean) => {
    if (isHovering) {
      setHoveredStyle(style);
      
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (autoSelectTimerRef.current) clearTimeout(autoSelectTimerRef.current);
      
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
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (autoSelectTimerRef.current) clearTimeout(autoSelectTimerRef.current);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  };

  const handleStyleSelect = (style: string) => {
    if (style === 'Default Style') {
      document.body.className = 'antialiased selected-default';
    } else if (style === 'Accessible Style') {
      document.body.className = 'antialiased selected-accessible';
    }
    
    setTimeout(() => {
      router.push('/creation');
    }, 400);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-4xl w-full mx-auto">
        {/* Voice Indicator */}
        {voiceState.showIndicator && (
          <div className="voice-indicator mb-6">
            🎤 Listening... &quot;{voiceState.voiceCommand}&quot;
          </div>
        )}

        {/* Header Section */}
        <div className={`text-center mb-12 ${isLoaded ? 'animate-fadeIn' : ''}`}>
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

          {/* Voice command hints */}
          <div className="card p-4 max-w-md mx-auto">
            <p className="text-blue-200 text-sm mb-2 text-center">
              💡 Hover over any style for 2 seconds to automatically select it
            </p>
            <p className="text-blue-200 text-xs text-center">
              Voice commands are automatically active - say &quot;default&quot; or &quot;accessible&quot;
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
              hoveredStyle === 'Default Style' ? 'ring-4 ring-purple-400/50 ' : ''
            } ${
              autoSelectingStyle === 'Default Style' ? 'auto-selecting ' : ''
            } ${isLoaded ? 'animate-slideInFromLeft' : ''}`}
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
              hoveredStyle === 'Accessible Style' ? 'ring-4 ring-yellow-400/50 ' : ''
            } ${
              autoSelectingStyle === 'Accessible Style' ? 'auto-selecting ' : ''
            } ${isLoaded ? 'animate-slideInFromRight' : ''}`}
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
        
        {/* Footer */}
        <div className={`text-center mt-12 ${isLoaded ? 'animate-fadeIn' : ''}`}>
          <div className="card inline-block px-6 py-4 hover-lift">
            <p className="text-blue-200 text-sm">
              ♿ Fully Accessible • 🎨 Professional Design • 🔊 Screen-Specific Voice Commands
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
