'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface VoiceState {
  isListening: boolean;
  voiceCommand: string;
  showIndicator: boolean;
}

export default function CreationScreen() {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showGestureOverlay, setShowGestureOverlay] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>({
    isListening: false,
    voiceCommand: '',
    showIndicator: false
  });

  const router = useRouter();
  const recordingTimerRef = useRef<NodeJS.Timeout>();
  const recognitionRef = useRef<any>(null);
  const recordingStartTimeRef = useRef(0);

  useEffect(() => {
    // Initialize voice recognition for CREATION SCREEN ONLY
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

    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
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

  // CREATION SCREEN SPECIFIC VOICE COMMANDS ONLY
  const processVoiceCommand = (command: string) => {
    console.log('Creation Screen - Processing command:', command);
    
    if (command.includes('start recording') || command.includes('start') || command.includes('begin recording') || command.includes('begin')) {
      if (!isRecording) {
        startRecording();
      }
    } else if (command.includes('stop recording') || command.includes('stop') || command.includes('end recording') || command.includes('end') || command.includes('finish')) {
      if (isRecording) {
        stopRecording();
      }
    } else if (command.includes('back') || command.includes('return') || command.includes('go back')) {
      goBackToSelection();
    } else if (command.includes('help') || command.includes('what can i say')) {
      speakText("On the creation screen, say 'start recording' to begin, 'stop recording' to finish, or 'back' to return to style selection.");
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  const startRecording = () => {
    setIsRecording(true);
    setShowGestureOverlay(true);
    recordingStartTimeRef.current = Date.now();
    
    speakText("Recording started. You can now use voice commands. Say 'stop recording' to finish.");
    
    let time = 0;
    recordingTimerRef.current = setInterval(() => {
      time += 0.1;
      setRecordingTime(parseFloat(time.toFixed(1)));
    }, 100);
  };

  const stopRecording = () => {
    setIsRecording(false);
    setShowGestureOverlay(false);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
    }
    
    speakText("Recording stopped. Processing your sound into artwork.");
    
    setIsProcessing(true);
    
    setTimeout(() => {
      setIsProcessing(false);
      router.push('/reveal');
    }, 4000);
  };

  const handleRecordingStart = (event: React.MouseEvent | React.TouchEvent) => {
    event.preventDefault();
    if (!isRecording) {
      startRecording();
    }
  };

  const handleRecordingEnd = () => {
    if (isRecording) {
      stopRecording();
    }
  };

  const handleOrbMouseLeave = () => {
    if (isRecording) {
      speakText("Left orb area. Stopping recording automatically.");
      stopRecording();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.key === 'Enter' || event.key === ' ') && !isRecording) {
      event.preventDefault();
      startRecording();
    }
  };

  const handleKeyUp = (event: React.KeyboardEvent) => {
    if ((event.key === 'Enter' || event.key === ' ') && isRecording) {
      event.preventDefault();
      stopRecording();
    }
  };

  const goBackToSelection = () => {
    router.push('/selection');
  };

  return (
    <>
      {/* Gesture Recording Overlay */}
      {showGestureOverlay && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40">
          <div className="text-center text-white card p-8">
            <svg className="w-12 h-12 text-white mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 016 0v6a3 3 0 01-3 3z" />
            </svg>
            <p className="text-lg font-medium">Recording in Progress</p>
            <p className="text-blue-200">Release to stop recording</p>
          </div>
        </div>
      )}

      {/* Voice indicator */}
      {voiceState.showIndicator && (
        <div className="voice-indicator">
          🎤 Listening... &quot;{voiceState.voiceCommand}&quot;
        </div>
      )}

      {/* Main creation screen content */}
      <div
        className="min-h-screen flex flex-col items-center justify-center p-6 relative"
        onMouseDown={handleRecordingStart}
        onTouchStart={handleRecordingStart}
        onMouseUp={handleRecordingEnd}
        onTouchEnd={handleRecordingEnd}
        onMouseLeave={handleRecordingEnd}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        tabIndex={0}
        role="button"
        aria-label={isRecording ? 
          `Recording in progress. ${recordingTime} seconds. Release to stop recording.` : 
          'Press and hold anywhere on screen to record sound. Release when finished.'}
      >
        {/* Back button */}
        <button
          onClick={goBackToSelection}
          className="absolute top-6 right-6 card px-4 py-2 text-white hover:bg-white/10 transition-colors focus-ring hover-lift z-30"
        >
          ← Back
        </button>

        {/* Processing overlay */}
        {isProcessing && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="text-center text-white card p-8 max-w-md mx-4">
              <svg className="w-16 h-16 text-green-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <h3 className="text-2xl font-bold mb-2">Creating Your Artwork</h3>
              <p className="text-blue-100 mb-4">Transforming your sound into visual magic...</p>
              <div className="w-48 h-1 bg-blue-400/30 rounded-full mx-auto overflow-hidden">
                <div className="w-full h-full bg-green-400 animate-loadingLine" />
              </div>
            </div>
          </div>
        )}

        {/* Main interface */}
        <div className="text-center max-w-md z-20">
          <h1 className="text-3xl font-bold text-white mb-6">
            Create Your Sound Art
          </h1>

          <p className="text-blue-100 mb-8 leading-relaxed">
            Tap and hold anywhere to record your sound. The app will transform it into visual art.
          </p>

          {/* Creation Orb */}
          <div
            className={`creation-orb mb-6 ${isRecording ? 'recording' : ''}`}
            onMouseDown={handleRecordingStart}
            onTouchStart={handleRecordingStart}
            onMouseUp={handleRecordingEnd}
            onTouchEnd={handleRecordingEnd}
            onMouseLeave={handleOrbMouseLeave}
            role="button"
            aria-label={isRecording ? 
              `Recording in progress. ${recordingTime} seconds. Release to stop or leave orb area to auto-stop.` : 
              'Press and hold to record sound. Release when finished or leave orb area to auto-stop.'}
            tabIndex={0}
          >
            {isRecording ? (
              <div className="flex items-center justify-center">
                {[0, 1, 2, 3, 4].map(i => (
                  <div
                    key={i}
                    className="waveform-bar"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            ) : (
              <svg className="w-14 h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 016 0v6a3 3 0 01-3 3z" />
              </svg>
            )}
          </div>

          {/* Status feedback */}
          <div className="text-center mb-4">
            {isRecording ? (
              <div>
                <p className="text-green-300 text-lg font-medium mb-1">
                  Recording Sound...
                </p>
                <p className="text-blue-200 text-sm">
                  {recordingTime}s - Release when ready or leave orb area
                </p>
              </div>
            ) : (
              <p className="text-blue-200 text-lg">
                Press and hold anywhere to start
              </p>
            )}
          </div>

          {/* Voice command hint */}
          <div className="card p-4 mt-6">
            <p className="text-blue-200 text-sm mb-2">
              💡 Voice Command: Say &quot;start recording&quot; to begin, &quot;stop recording&quot; to finish
            </p>
            <p className="text-blue-200 text-xs">
              Say &quot;stop when I leave the orb&quot; for auto-stop feature
            </p>
          </div>

          {/* Loading animation when processing */}
          {!isRecording && !isProcessing && (
            <div className="w-48 h-1 bg-blue-400/30 rounded-full mx-auto mt-4 overflow-hidden">
              <div className="w-full h-full bg-blue-300 animate-loadingLine" />
            </div>
          )}
        </div>
      </div>
    </>
  );
}