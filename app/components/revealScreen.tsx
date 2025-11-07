'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface ChatMessage {
  id: number;
  text: string;
  type: 'ai' | 'user';
}

interface VoiceState {
  isListening: boolean;
  voiceCommand: string;
  showIndicator: boolean;
}

interface HoverCardState {
  isHovering: boolean;
  progress: number;
  action: string;
}

export default function revealScreen() {
  const [artDescription, setArtDescription] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { id: 1, text: "Hello! I'm your art companion. I can describe your artwork, help you update it, or just chat about your creation. What would you like to explore?", type: 'ai' }
  ]);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showCreateNewModal, setShowCreateNewModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [audioMenuActive, setAudioMenuActive] = useState(false);
  const [showTapGestureIndicator, setShowTapGestureIndicator] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [lastTapTime, setLastTapTime] = useState(0);
  const [voiceState, setVoiceState] = useState<VoiceState>({
    isListening: false,
    voiceCommand: '',
    showIndicator: false
  });
  const [updateMode, setUpdateMode] = useState<'choice' | 'instruction'>('choice');
  const [instructionMethod, setInstructionMethod] = useState<'text' | 'mic'>('text');
  const [userInstruction, setUserInstruction] = useState('');
  const [isRecordingInstruction, setIsRecordingInstruction] = useState(false);
  const [instructionRecordingTime, setInstructionRecordingTime] = useState(0);
  const [capturedInstruction, setCapturedInstruction] = useState('');
  const [createNewHoverTimer, setCreateNewHoverTimer] = useState<NodeJS.Timeout | null>(null);
  const [isCreateNewHovering, setIsCreateNewHovering] = useState(false);
  
  const [hoverCardState, setHoverCardState] = useState<HoverCardState>({
    isHovering: false,
    progress: 0,
    action: ''
  });

  const router = useRouter();
  const recognitionRef = useRef<any>(null);
  const instructionRecognitionRef = useRef<any>(null);
  const tapTimerRef = useRef<NodeJS.Timeout>();
  const createNewButtonRef = useRef<HTMLButtonElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const textInputRef = useRef<HTMLTextAreaElement>(null);
  const instructionRecordingTimerRef = useRef<NodeJS.Timeout>();
  const isMountedRef = useRef(true);
  const tapProcessingRef = useRef(false);
  const hoverProgressTimerRef = useRef<NodeJS.Timeout>();

  // Initialize speech recognition
  useEffect(() => {
    const initializeSpeechRecognition = () => {
      if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        
        try {
          recognitionRef.current = new SpeechRecognition();
          recognitionRef.current.continuous = true;
          recognitionRef.current.interimResults = true;
          recognitionRef.current.lang = 'en-US';

          recognitionRef.current.onresult = (event: any) => {
            if (isRecordingInstruction || tapProcessingRef.current) return;
            
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
              if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
              }
            }
            
            if (finalTranscript) {
              console.log('Voice command detected:', finalTranscript);
              setVoiceState(prev => ({ ...prev, voiceCommand: finalTranscript }));
              processVoiceCommand(finalTranscript);
            }
          };

          recognitionRef.current.onerror = (event: any) => {
            console.error('Speech recognition error', event.error);
            if (['no-speech', 'audio-capture', 'network'].includes(event.error)) {
              setTimeout(() => {
                if (isMountedRef.current && !isRecordingInstruction) {
                  startListening();
                }
              }, 1000);
            }
          };

          recognitionRef.current.onend = () => {
            console.log('Speech recognition ended, restarting...');
            if (isMountedRef.current && !isRecordingInstruction && !showUpdateModal && !showCreateNewModal && !showShareModal) {
              setTimeout(() => {
                startListening();
              }, 500);
            }
          };

          console.log('Speech recognition initialized successfully');
        } catch (error) {
          console.error('Error initializing speech recognition:', error);
        }
      } else {
        console.warn('Speech recognition not supported in this browser');
      }
    };

    initializeSpeechRecognition();

    const startTimer = setTimeout(() => {
      startListening();
    }, 1500);

    return () => {
      isMountedRef.current = false;
      clearTimeout(startTimer);
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (instructionRecognitionRef.current) {
        instructionRecognitionRef.current.stop();
      }
      if (tapTimerRef.current) {
        clearTimeout(tapTimerRef.current);
      }
      if (createNewHoverTimer) {
        clearTimeout(createNewHoverTimer);
      }
      if (instructionRecordingTimerRef.current) {
        clearInterval(instructionRecordingTimerRef.current);
      }
      if (hoverProgressTimerRef.current) {
        clearInterval(hoverProgressTimerRef.current);
      }
    };
  }, []);

  // Start voice recognition
  const startListening = () => {
    if (recognitionRef.current && !isRecordingInstruction && isMountedRef.current) {
      try {
        recognitionRef.current.start();
        setVoiceState(prev => ({ ...prev, isListening: true, showIndicator: true }));
        setAudioMenuActive(true);
        console.log('Voice recognition started - Audio Menu Active');
      } catch (error) {
        console.error('Error starting recognition:', error);
        setTimeout(() => {
          if (isMountedRef.current) {
            startListening();
          }
        }, 2000);
      }
    }
  };

  // Stop voice recognition
  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
        setVoiceState(prev => ({ ...prev, isListening: false, showIndicator: false }));
        setAudioMenuActive(false);
        console.log('Voice recognition stopped');
      } catch (error) {
        console.error('Error stopping recognition:', error);
      }
    }
  };

  // Text-to-speech function
  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      
      utterance.onend = () => {
        console.log('Speech finished');
        if (!isRecordingInstruction && isMountedRef.current && !showUpdateModal && !showCreateNewModal && !showShareModal) {
          setTimeout(() => {
            startListening();
          }, 800);
        }
      };
      
      window.speechSynthesis.speak(utterance);
    }
  };

  // Play audio menu instructions
  const playAudioMenu = () => {
    const menuText = "Audio menu activated. You can say: 'update art' to modify your artwork, 'share link' to generate a shareable link, 'describe again' to get a new description, or 'create new' to start a new artwork. You can also tap once for update, twice for share, or three times for describe.";
    speakText(menuText);
    setAudioMenuActive(true);
  };

  // Handle tap gestures
  const handleRevealScreenTap = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('textarea') || 
        target.closest('.chat-container') || target.closest('.modal-container')) {
      return;
    }

    const currentTime = Date.now();
    const tapInterval = currentTime - lastTapTime;

    if (tapTimerRef.current) {
      clearTimeout(tapTimerRef.current);
    }

    let newTapCount = tapCount;
    
    if (tapInterval > 500) {
      newTapCount = 1;
    } else {
      newTapCount = tapCount + 1;
    }

    setTapCount(newTapCount);
    setLastTapTime(currentTime);
    setShowTapGestureIndicator(true);
    tapProcessingRef.current = true;

    console.log(`Tap detected: count = ${newTapCount}, interval = ${tapInterval}ms`);

    tapTimerRef.current = setTimeout(() => {
      console.log(`Executing action for ${newTapCount} taps`);
      
      stopListening();
      
      switch (newTapCount) {
        case 1:
          console.log('Single tap - Opening Update Art modal');
          setShowUpdateModal(true);
          setUpdateMode('choice');
          setInstructionMethod('text');
          speakText("Update options opened");
          break;
        case 2:
          console.log('Double tap - Generating share link');
          generateShareLink();
          break;
        case 3:
          console.log('Triple tap - Describing art again');
          describeArtAgain();
          break;
        default:
          console.log(`Multiple taps (${newTapCount}) - Default to update art`);
          setShowUpdateModal(true);
          setUpdateMode('choice');
          setInstructionMethod('text');
          speakText("Update options opened");
          break;
      }
      
      setTimeout(() => {
        setTapCount(0);
        setShowTapGestureIndicator(false);
        tapProcessingRef.current = false;
        
        if (isMountedRef.current && !showUpdateModal && !showCreateNewModal && !showShareModal) {
          setTimeout(() => {
            startListening();
          }, 1000);
        }
      }, 1500);
      
    }, 400);
  };

  // Handle create new hover and hold
  const handleCreateNewHover = (isHovering: boolean) => {
    setIsCreateNewHovering(isHovering);
    
    if (isHovering) {
      const timer = setTimeout(() => {
        console.log('Hover hold detected - opening create new options');
        showCreateNewOptions();
      }, 2000);
      setCreateNewHoverTimer(timer);
    } else {
      if (createNewHoverTimer) {
        clearTimeout(createNewHoverTimer);
        setCreateNewHoverTimer(null);
      }
    }
  };

  // Handle hover cards for modal options
  const handleHoverCard = (action: string, isHovering: boolean) => {
    if (isHovering) {
      setHoverCardState({
        isHovering: true,
        progress: 0,
        action: action
      });

      // Start progress timer
      hoverProgressTimerRef.current = setInterval(() => {
        setHoverCardState(prev => {
          const newProgress = prev.progress + 5;
          if (newProgress >= 100) {
            clearInterval(hoverProgressTimerRef.current);
            // Execute the action
            switch (action) {
              case 'tryAgain':
                tryAgain();
                break;
              case 'addInstruction':
                addInstruction();
                break;
              case 'tryNewArtwork':
                tryNewArtwork();
                break;
              case 'addNewInstruction':
                addNewInstruction();
                break;
              case 'restartFlow':
                restartFlow();
                break;
            }
            return { isHovering: false, progress: 0, action: '' };
          }
          return { ...prev, progress: newProgress };
        });
      }, 100);
    } else {
      if (hoverProgressTimerRef.current) {
        clearInterval(hoverProgressTimerRef.current);
      }
      setHoverCardState({
        isHovering: false,
        progress: 0,
        action: ''
      });
    }
  };

  // Show create new options
  const showCreateNewOptions = () => {
    stopListening();
    setShowCreateNewModal(true);
    speakText("Create new options opened. Choose try new artwork, add instruction, or start fresh.");
  };

  // Generate share link
  const generateShareLink = () => {
    console.log('Generating share link...');
    setIsProcessing(true);
    stopListening();
    
    setTimeout(() => {
      const randomId = Math.random().toString(36).substring(2, 15);
      const link = `https://art-companion.com/artwork/${randomId}`;
      console.log('Share link generated:', link);
      setShareLink(link);
      setShowShareModal(true);
      setIsProcessing(false);
      speakText("Share link generated and ready to copy.");
    }, 1000);
  };

  // Copy share link
  const copyShareLink = () => {
    if (shareLink) {
      navigator.clipboard.writeText(shareLink).then(() => {
        speakText("Share link copied to clipboard.");
      }).catch(err => {
        console.error('Failed to copy link:', err);
        speakText("Failed to copy link. Please try again.");
      });
    }
  };

  // Describe art again
  const describeArtAgain = () => {
    console.log('Describing art again...');
    setIsProcessing(true);
    stopListening();
    
    const descriptions = [
      "This artwork features vibrant colors and dynamic patterns that evoke a sense of movement and energy. The composition balances bold elements with subtle details, creating visual interest throughout.",
      "Your artwork showcases a beautiful harmony of colors and textures. The interplay between light and dark elements creates depth and dimension that draws the viewer in.",
      "This piece demonstrates remarkable creativity with its unique patterns and color combinations. The artistic expression captures emotion and tells a visual story.",
      "The artwork presents a sophisticated blend of abstract forms and structured elements. The color palette creates a mood that is both energetic and contemplative."
    ];
    
    const randomDescription = descriptions[Math.floor(Math.random() * descriptions.length)];
    
    setTimeout(() => {
      setArtDescription(randomDescription);
      setChatMessages(prev => [
        ...prev, 
        { id: Date.now(), text: "Can you describe my artwork again?", type: 'user' },
        { id: Date.now() + 1, text: randomDescription, type: 'ai' }
      ]);
      setIsProcessing(false);
      speakText("Artwork description updated with new insights.");
    }, 1000);
  };

  // Try again with same sound
  const tryAgain = () => {
    setIsProcessing(true);
    setShowUpdateModal(false);
    stopListening();
    
    setTimeout(() => {
      setIsProcessing(false);
      setChatMessages(prev => [...prev, 
        { id: Date.now(), text: "I've created a new variation of your artwork using the same sound source. Notice how the patterns have evolved while maintaining the original essence.", type: 'ai' }
      ]);
      speakText("New artwork variation created from your original sound.");
    }, 2000);
  };

  // Add instruction for update
  const addInstruction = () => {
    console.log('Switching to instruction mode');
    setUpdateMode('instruction');
    setInstructionMethod('text');
    setCapturedInstruction('');
    speakText("Instruction mode activated. Choose text or voice input to guide the update.");
  };

  // Start instruction recording
  const startInstructionRecording = () => {
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      try {
        instructionRecognitionRef.current = new SpeechRecognition();
        instructionRecognitionRef.current.continuous = true;
        instructionRecognitionRef.current.interimResults = true;
        instructionRecognitionRef.current.lang = 'en-US';

        instructionRecognitionRef.current.onresult = (event: any) => {
          let finalTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            }
          }
          if (finalTranscript) {
            setCapturedInstruction(finalTranscript);
          }
        };

        instructionRecognitionRef.current.onend = () => {
          console.log('Instruction recording ended');
          setIsRecordingInstruction(false);
          if (instructionRecordingTimerRef.current) {
            clearInterval(instructionRecordingTimerRef.current);
          }
        };

        stopListening();
        instructionRecognitionRef.current.start();
        setIsRecordingInstruction(true);
        setInstructionRecordingTime(0);
        setCapturedInstruction('');
        
        instructionRecordingTimerRef.current = setInterval(() => {
          setInstructionRecordingTime(prev => prev + 1);
        }, 1000);
        
        speakText("Recording instruction. Speak now. Say stop when finished.");
      } catch (error) {
        console.error('Error starting instruction recording:', error);
        speakText("Error starting recording. Please try again.");
      }
    }
  };

  // Stop instruction recording
  const stopInstructionRecording = () => {
    if (instructionRecognitionRef.current) {
      instructionRecognitionRef.current.stop();
      setIsRecordingInstruction(false);
      if (instructionRecordingTimerRef.current) {
        clearInterval(instructionRecordingTimerRef.current);
      }
      speakText("Instruction recording stopped.");
    }
  };

  // Submit instruction
  const submitInstruction = () => {
    let instruction = '';
    
    if (instructionMethod === 'text') {
      instruction = userInstruction;
    } else {
      instruction = capturedInstruction;
    }

    if (!instruction.trim()) {
      speakText("Please provide an instruction before updating.");
      return;
    }

    setIsProcessing(true);
    setShowUpdateModal(false);
    setUpdateMode('choice');
    setCapturedInstruction('');
    setUserInstruction('');

    setTimeout(() => {
      setIsProcessing(false);
      setChatMessages(prev => [...prev, 
        { id: Date.now(), text: `Instruction applied: "${instruction}"`, type: 'user' },
        { id: Date.now() + 1, text: "I've updated your artwork based on your instruction. The new version incorporates your creative direction while maintaining the artwork's core identity.", type: 'ai' }
      ]);
      speakText("Artwork updated successfully with your instruction.");
    }, 2000);
  };

  // Try new artwork
  const tryNewArtwork = () => {
    setShowCreateNewModal(false);
    setIsProcessing(true);
    stopListening();
    
    setTimeout(() => {
      setIsProcessing(false);
      setChatMessages(prev => [...prev, 
        { id: Date.now(), text: "I've created a completely new artwork with different patterns and color schemes. This version explores new creative possibilities.", type: 'ai' }
      ]);
      speakText("New artwork created with fresh patterns and colors.");
    }, 2000);
  };

  // Add new instruction for creation
  const addNewInstruction = () => {
    setShowCreateNewModal(false);
    setIsProcessing(true);
    stopListening();
    
    setTimeout(() => {
      setIsProcessing(false);
      setChatMessages(prev => [...prev, 
        { id: Date.now(), text: "Let's create something new together! Please describe what you'd like me to create, including style preferences, colors, themes, or any specific elements you have in mind.", type: 'ai' }
      ]);
      speakText("Ready for your creative instruction. Tell me what kind of artwork you'd like to create.");
    }, 1500);
  };

  // Restart flow
  const restartFlow = () => {
    setShowCreateNewModal(false);
    stopListening();
    router.push('/');
  };

  // Handle chat send
  const handleChatSend = () => {
    const input = chatInputRef.current;
    if (!input || !input.value.trim()) return;

    const userMessage = input.value.trim();
    setChatMessages(prev => [...prev, { id: Date.now(), text: userMessage, type: 'user' }]);
    input.value = '';

    setTimeout(() => {
      const responses = [
        "That's an interesting perspective on your artwork!",
        "I can see how that relates to the creative process.",
        "Let me think about how that influences the artwork's interpretation...",
        "That's a thoughtful observation about the artistic elements."
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      setChatMessages(prev => [...prev, { id: Date.now() + 1, text: randomResponse, type: 'ai' }]);
    }, 1000);
  };

  // Process voice commands
  const processVoiceCommand = (command: string) => {
    console.log('Processing voice command:', command);
    
    if (isRecordingInstruction || tapProcessingRef.current) {
      return;
    }

    const lowerCommand = command.toLowerCase().trim();
    
    // Handle instruction recording mode
    if (isRecordingInstruction) {
      console.log('Currently recording instruction, processing command:', lowerCommand);
      if (lowerCommand.includes('stop') || lowerCommand.includes('finish') || lowerCommand.includes('done')) {
        stopInstructionRecording();
        return;
      }
      return;
    }

    // Handle Create New Modal voice commands
    if (showCreateNewModal) {
      console.log('Create New Modal is open, processing command:', lowerCommand);
      if (lowerCommand.includes('try new') || lowerCommand.includes('new artwork')) {
        tryNewArtwork();
        return;
      } else if (lowerCommand.includes('add instruction')) {
        addNewInstruction();
        return;
      } else if (lowerCommand.includes('start fresh')) {
        restartFlow();
        return;
      } else if (lowerCommand.includes('cancel') || lowerCommand.includes('back')) {
        setShowCreateNewModal(false);
        speakText("Closed create new options.");
        return;
      }
    }

    // Handle Update Modal voice commands
    if (showUpdateModal) {
      console.log('Update Modal is open, processing command:', lowerCommand);
      if (lowerCommand.includes('try again') || lowerCommand.includes('try')) {
        tryAgain();
        return;
      } else if (lowerCommand.includes('add instruction')) {
        addInstruction();
        return;
      } else if (lowerCommand.includes('cancel') || lowerCommand.includes('back')) {
        setShowUpdateModal(false);
        setUpdateMode('choice');
        speakText("Closed update options.");
        return;
      } else if (lowerCommand.includes('submit') || lowerCommand.includes('send')) {
        submitInstruction();
        return;
      } else if (lowerCommand.includes('text input')) {
        setInstructionMethod('text');
        speakText("Text input selected.");
        return;
      } else if (lowerCommand.includes('voice') || lowerCommand.includes('mic')) {
        setInstructionMethod('mic');
        speakText("Voice input selected.");
        return;
      } else if (lowerCommand.includes('start recording')) {
        startInstructionRecording();
        return;
      }
    }

    // Handle Share Modal voice commands
    if (showShareModal) {
      if (lowerCommand.includes('copy') || lowerCommand.includes('copy link')) {
        copyShareLink();
        return;
      } else if (lowerCommand.includes('close') || lowerCommand.includes('cancel')) {
        setShowShareModal(false);
        speakText("Share modal closed.");
        return;
      }
    }
    
    // Main reveal screen commands
    if (!showUpdateModal && !showCreateNewModal && !showShareModal) {
      if (lowerCommand.includes('create') || lowerCommand.includes('make') || lowerCommand.includes('new')) {
        showCreateNewOptions();
      } else if (lowerCommand.includes('describe') || lowerCommand.includes('tell me about') || lowerCommand.includes('what is this')) {
        describeArtAgain();
      } else if (lowerCommand.includes('update') || lowerCommand.includes('change') || lowerCommand.includes('modify')) {
        setShowUpdateModal(true);
        setUpdateMode('choice');
        setInstructionMethod('text');
        speakText("Update art options opened.");
      } else if (lowerCommand.includes('share') || lowerCommand.includes('link') || lowerCommand.includes('copy')) {
        generateShareLink();
      } else if (lowerCommand.includes('menu') || lowerCommand.includes('options') || lowerCommand.includes('help') || lowerCommand.includes('audio menu')) {
        playAudioMenu();
      } else if (lowerCommand.includes('help') || lowerCommand.includes('what can i say')) {
        speakText("Say 'update art', 'share link', 'describe again', or 'create new'. You can also tap once, twice, or three times for quick actions.");
      } else if (lowerCommand.includes('tap') || lowerCommand.includes('touch')) {
        speakText("You can tap once to update art, twice to share a link, or three times to get a new description of your artwork.");
      } else {
        console.log('No matching command found for:', lowerCommand);
        setChatMessages(prev => [...prev, { id: Date.now(), text: command, type: 'user' }]);
        setTimeout(() => {
          setChatMessages(prev => [...prev, { id: Date.now() + 1, text: "I heard you say: '" + command + "'. How can I help you with your artwork today?", type: 'ai' }]);
        }, 500);
      }
    }
  };

  return (
    <>
      {/* Tap Gesture Indicator */}
      {showTapGestureIndicator && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-purple-600 text-white px-6 py-3 rounded-lg shadow-lg border-2 border-purple-300">
          <div className="flex items-center gap-3">
            <span className="text-xl">👆</span>
            <div>
              <div className="font-bold">Tap {tapCount} Detected!</div>
              <div className="text-sm opacity-90">
                {tapCount === 1 ? 'Opening Update Art...' : 
                 tapCount === 2 ? 'Generating Share Link...' : 
                 'Describing Artwork...'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Voice indicator */}
      {voiceState.showIndicator && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-lg border-2 border-blue-300">
          <div className="flex items-center gap-3">
            <span className="text-xl">🎤</span>
            <div>
              <div className="font-bold">Listening...</div>
              <div className="text-sm opacity-90 max-w-xs truncate">"{voiceState.voiceCommand}"</div>
            </div>
          </div>
        </div>
      )}

      {/* Hover Progress Indicator */}
      {isCreateNewHovering && (
        <div className="fixed top-20 right-6 z-50 bg-orange-500 text-white px-4 py-2 rounded-lg shadow-lg border-2 border-orange-300">
          <div className="flex items-center gap-2">
            <span className="text-lg">🖱️</span>
            <div>
              <div className="font-bold">Hold for Create New</div>
              <div className="text-sm opacity-90">Keep hovering...</div>
            </div>
          </div>
        </div>
      )}

      {/* Main reveal screen content */}
      <div
        className="min-h-screen flex flex-col bg-gradient-to-br from-blue-900 to-purple-900 cursor-pointer"
        onClick={handleRevealScreenTap}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-6">
          <div className="bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2 border border-white/20">
            <p className="text-white text-sm font-medium">Default Style</p>
          </div>
          
          <button
            ref={createNewButtonRef}
            onClick={showCreateNewOptions}
            onMouseEnter={() => handleCreateNewHover(true)}
            onMouseLeave={() => handleCreateNewHover(false)}
            className="bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2 text-white hover:bg-white/20 transition-colors border border-white/20 hover:scale-105 transition-transform relative"
          >
            Create New
            {isCreateNewHovering && (
              <div className="absolute -top-2 -right-2 w-4 h-4 bg-orange-500 rounded-full animate-pulse" />
            )}
          </button>
        </div>

        {/* Art Display */}
        <div className={`mx-6 mt-4 mb-6 p-8 bg-white/5 backdrop-blur-sm rounded-xl border-2 ${audioMenuActive ? 'border-purple-400 animate-pulse' : 'border-white/10'} transition-all duration-300`}>
          <div className="text-center text-white">
            <h2 className="text-2xl font-bold mb-4">Your Sound Artwork</h2>
            <p className="text-blue-100">Created from your sound recording</p>
            <div className="mt-4 text-sm text-blue-200">Default Style • {new Date().toLocaleDateString()}</div>
            
            {/* Enhanced Audio Menu Indicator */}
            {audioMenuActive && (
              <div className="mt-6 p-4 bg-purple-500/30 rounded-lg border-2 border-purple-400/60 animate-pulse">
                <p className="text-purple-200 font-semibold mb-2 text-lg">🎧 Audio Menu Active</p>
                <p className="text-purple-100 text-sm mb-2">
                  Try saying: "update art", "share link", "describe again", or "create new"
                </p>
                <p className="text-purple-100 text-sm">
                  Or tap: <span className="font-bold">1 time</span> for update, <span className="font-bold">2 times</span> for share, <span className="font-bold">3 times</span> for describe
                </p>
              </div>
            )}

            {/* Audio Menu Activation Hint */}
            {!audioMenuActive && !voiceState.showIndicator && (
              <div className="mt-6 p-3 bg-blue-500/20 rounded-lg border border-blue-400/40">
                <p className="text-blue-200 text-sm">
                  💡 Say "audio menu" or tap anywhere to activate voice commands
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex justify-center gap-6 px-6 mb-6">
          <button
            onClick={() => {
              stopListening();
              setShowUpdateModal(true);
              setUpdateMode('choice');
              setInstructionMethod('text');
            }}
            className="bg-white/10 backdrop-blur-sm rounded-xl p-4 hover:bg-white/20 transition-colors border border-white/20 hover:scale-110 transition-transform"
          >
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          
          <button
            onClick={() => {
              stopListening();
              describeArtAgain();
            }}
            className="bg-white/10 backdrop-blur-sm rounded-xl p-4 hover:bg-white/20 transition-colors border border-white/20 hover:scale-110 transition-transform"
          >
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
          
          <button
            onClick={() => {
              stopListening();
              generateShareLink();
            }}
            className="bg-white/10 backdrop-blur-sm rounded-xl p-4 hover:bg-white/20 transition-colors border border-white/20 hover:scale-110 transition-transform"
          >
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
          </button>
        </div>

        {/* Voice command hints */}
        <div className="bg-white/10 backdrop-blur-sm rounded-xl mx-6 mb-4 p-4 border border-white/20">
          <h4 className="text-white font-semibold mb-3 text-center text-lg">🎯 Multiple Control Methods</h4>
          <div className="grid grid-cols-1 gap-3 text-sm text-blue-200">
            <div className="flex justify-between items-center bg-white/5 p-2 rounded-lg">
              <span className="flex items-center gap-2">
                <span className="text-lg">👆</span>
                <span>Tap Once</span>
              </span>
              <span className="bg-blue-500/30 px-2 py-1 rounded text-white font-medium">Update Art</span>
            </div>
            <div className="flex justify-between items-center bg-white/5 p-2 rounded-lg">
              <span className="flex items-center gap-2">
                <span className="text-lg">👆👆</span>
                <span>Tap Twice</span>
              </span>
              <span className="bg-green-500/30 px-2 py-1 rounded text-white font-medium">Share Link</span>
            </div>
            <div className="flex justify-between items-center bg-white/5 p-2 rounded-lg">
              <span className="flex items-center gap-2">
                <span className="text-lg">👆👆👆</span>
                <span>Tap Three Times</span>
              </span>
              <span className="bg-purple-500/30 px-2 py-1 rounded text-white font-medium">Describe Again</span>
            </div>
            <div className="flex justify-between items-center bg-white/5 p-2 rounded-lg">
              <span className="flex items-center gap-2">
                <span className="text-lg">🖱️</span>
                <span>Hover Create New (2s)</span>
              </span>
              <span className="text-white font-medium">Auto-open</span>
            </div>
            <div className="flex justify-between items-center bg-white/5 p-2 rounded-lg">
              <span className="flex items-center gap-2">
                <span className="text-lg">🎤</span>
                <span>Say "audio menu"</span>
              </span>
              <span className="text-white font-medium">Activate Voice</span>
            </div>
          </div>
        </div>

        {/* Conversational Companion */}
        <div className="chat-container bg-white/10 backdrop-blur-sm rounded-xl mx-6 mt-4 mb-6 flex-1 flex flex-col border border-white/20">
          <div className="p-4 border-b border-white/10">
            <h3 className="text-white font-semibold">Art Companion</h3>
          </div>
          
          <div className="flex-1 p-4 flex flex-col space-y-3 overflow-y-auto max-h-60">
            {chatMessages.map(message => (
              <div
                key={message.id}
                className={`p-3 rounded-lg max-w-[80%] ${
                  message.type === 'ai' 
                    ? 'bg-blue-500/20 self-start' 
                    : 'bg-purple-500/20 self-end'
                }`}
              >
                <p className="text-white text-sm">{message.text}</p>
              </div>
            ))}
          </div>
          
          <div className="p-4 border-t border-white/10 flex gap-2">
            <input
              ref={chatInputRef}
              type="text"
              placeholder="Ask about your artwork..."
              className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyPress={(e) => {
                if (e.key === 'Enter') handleChatSend();
              }}
            />
            <button
              onClick={handleChatSend}
              className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
            >
              Send
            </button>
          </div>
        </div>
      </div>

      {/* Update Art Modal with Hover Cards */}
      {showUpdateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50 modal-container">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                {updateMode === 'choice' ? 'Update Your Artwork' : 'Add Instruction'}
              </h2>
              <p className="text-gray-600">
                {updateMode === 'choice' 
                  ? 'Choose how you want to update your artwork' 
                  : 'Provide guidance for updating your artwork'}
              </p>
            </div>

            {updateMode === 'choice' ? (
              <div className="space-y-4">
                {/* Try Again Card */}
                <div
                  className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border-2 border-blue-200 hover:border-blue-400 transition-all duration-300 cursor-pointer relative overflow-hidden"
                  onMouseEnter={() => handleHoverCard('tryAgain', true)}
                  onMouseLeave={() => handleHoverCard('tryAgain', false)}
                >
                  {/* Hover Progress Bar */}
                  {hoverCardState.isHovering && hoverCardState.action === 'tryAgain' && (
                    <div className="absolute top-0 left-0 w-full h-1 bg-blue-200">
                      <div 
                        className="h-full bg-blue-500 transition-all duration-100 ease-linear"
                        style={{ width: `${hoverCardState.progress}%` }}
                      />
                    </div>
                  )}
                  
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800 text-lg">Try Again with Same Sound</h3>
                      <p className="text-gray-600 text-sm mt-1">Create a new variation using your original sound source</p>
                    </div>
                    <div className="text-blue-500 font-semibold text-sm">
                      {hoverCardState.isHovering && hoverCardState.action === 'tryAgain' ? 'Hold...' : 'Hover to activate'}
                    </div>
                  </div>
                </div>

                {/* Add Instruction Card */}
                <div
                  className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border-2 border-purple-200 hover:border-purple-400 transition-all duration-300 cursor-pointer relative overflow-hidden"
                  onMouseEnter={() => handleHoverCard('addInstruction', true)}
                  onMouseLeave={() => handleHoverCard('addInstruction', false)}
                >
                  {/* Hover Progress Bar */}
                  {hoverCardState.isHovering && hoverCardState.action === 'addInstruction' && (
                    <div className="absolute top-0 left-0 w-full h-1 bg-purple-200">
                      <div 
                        className="h-full bg-purple-500 transition-all duration-100 ease-linear"
                        style={{ width: `${hoverCardState.progress}%` }}
                      />
                    </div>
                  )}
                  
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800 text-lg">Add Instruction</h3>
                      <p className="text-gray-600 text-sm mt-1">Guide the update with specific creative direction</p>
                    </div>
                    <div className="text-purple-500 font-semibold text-sm">
                      {hoverCardState.isHovering && hoverCardState.action === 'addInstruction' ? 'Hold...' : 'Hover to activate'}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Instruction Method Selection */}
                <div className="flex gap-4 mb-4">
                  <button
                    onClick={() => setInstructionMethod('text')}
                    className={`flex-1 py-3 px-4 rounded-lg border-2 transition-colors ${
                      instructionMethod === 'text' 
                        ? 'border-blue-500 bg-blue-50 text-blue-700' 
                        : 'border-gray-300 text-gray-600 hover:border-gray-400'
                    }`}
                  >
                    📝 Text Input
                  </button>
                  <button
                    onClick={() => setInstructionMethod('mic')}
                    className={`flex-1 py-3 px-4 rounded-lg border-2 transition-colors ${
                      instructionMethod === 'mic' 
                        ? 'border-purple-500 bg-purple-50 text-purple-700' 
                        : 'border-gray-300 text-gray-600 hover:border-gray-400'
                    }`}
                  >
                    🎤 Voice Input
                  </button>
                </div>

                {/* Text Input */}
                {instructionMethod === 'text' && (
                  <div className="space-y-4">
                    <textarea
                      ref={textInputRef}
                      value={userInstruction}
                      onChange={(e) => setUserInstruction(e.target.value)}
                      placeholder="Describe how you want to update your artwork... (e.g., 'Make it more vibrant', 'Add more blue tones', 'Create a darker mood')"
                      className="w-full h-32 p-4 border-2 border-gray-300 rounded-xl resize-none focus:outline-none focus:border-blue-500"
                    />
                    <button
                      onClick={submitInstruction}
                      disabled={!userInstruction.trim()}
                      className="w-full bg-green-500 text-white py-4 px-6 rounded-xl hover:bg-green-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                    >
                      Update Artwork
                    </button>
                  </div>
                )}

                {/* Voice Input */}
                {instructionMethod === 'mic' && (
                  <div className="space-y-4">
                    <div className="p-6 border-2 border-dashed border-gray-300 rounded-xl text-center">
                      {isRecordingInstruction ? (
                        <div className="space-y-3">
                          <div className="w-16 h-16 bg-red-500 rounded-full mx-auto flex items-center justify-center animate-pulse">
                            <span className="text-white text-2xl">●</span>
                          </div>
                          <p className="text-red-600 font-semibold">Recording... {instructionRecordingTime}s</p>
                          <p className="text-gray-600 text-sm">Say "stop" when finished</p>
                          {capturedInstruction && (
                            <div className="mt-4 p-3 bg-gray-100 rounded-lg">
                              <p className="text-sm text-gray-700">{capturedInstruction}</p>
                            </div>
                          )}
                          <button
                            onClick={stopInstructionRecording}
                            className="mt-2 bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600 transition-colors"
                          >
                            Stop Recording
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="w-16 h-16 bg-purple-500 rounded-full mx-auto flex items-center justify-center">
                            <span className="text-white text-2xl">🎤</span>
                          </div>
                          <p className="text-gray-600">Click below to start recording your instruction</p>
                          <button
                            onClick={startInstructionRecording}
                            className="bg-purple-500 text-white px-6 py-3 rounded-lg hover:bg-purple-600 transition-colors"
                          >
                            Start Recording
                          </button>
                        </div>
                      )}
                    </div>

                    {capturedInstruction && !isRecordingInstruction && (
                      <div className="space-y-3">
                        <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <p className="text-sm text-blue-800">{capturedInstruction}</p>
                        </div>
                        <button
                          onClick={submitInstruction}
                          className="w-full bg-green-500 text-white py-4 px-6 rounded-xl hover:bg-green-600 transition-colors"
                        >
                          Update with This Instruction
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => {
                setShowUpdateModal(false);
                setUpdateMode('choice');
                setInstructionMethod('text');
                setCapturedInstruction('');
                setUserInstruction('');
                setTimeout(() => startListening(), 500);
              }}
              className="w-full mt-4 bg-gray-500 text-white py-3 px-6 rounded-xl hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Create New Options Modal with Hover Cards */}
      {showCreateNewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50 modal-container">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Create New Artwork</h2>
              <p className="text-gray-600">Choose how you want to create something new</p>
            </div>

            <div className="space-y-4">
              {/* Try New Artwork Card */}
              <div
                className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border-2 border-blue-200 hover:border-blue-400 transition-all duration-300 cursor-pointer relative overflow-hidden"
                onMouseEnter={() => handleHoverCard('tryNewArtwork', true)}
                onMouseLeave={() => handleHoverCard('tryNewArtwork', false)}
              >
                {/* Hover Progress Bar */}
                {hoverCardState.isHovering && hoverCardState.action === 'tryNewArtwork' && (
                  <div className="absolute top-0 left-0 w-full h-1 bg-blue-200">
                    <div 
                      className="h-full bg-blue-500 transition-all duration-100 ease-linear"
                      style={{ width: `${hoverCardState.progress}%` }}
                    />
                  </div>
                )}
                
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800 text-lg">Try New Artwork</h3>
                    <p className="text-gray-600 text-sm mt-1">Create completely new patterns and color schemes</p>
                  </div>
                  <div className="text-blue-500 font-semibold text-sm">
                    {hoverCardState.isHovering && hoverCardState.action === 'tryNewArtwork' ? 'Hold...' : 'Hover to activate'}
                  </div>
                </div>
              </div>

              {/* Add Instruction for New Art Card */}
              <div
                className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border-2 border-purple-200 hover:border-purple-400 transition-all duration-300 cursor-pointer relative overflow-hidden"
                onMouseEnter={() => handleHoverCard('addNewInstruction', true)}
                onMouseLeave={() => handleHoverCard('addNewInstruction', false)}
              >
                {/* Hover Progress Bar */}
                {hoverCardState.isHovering && hoverCardState.action === 'addNewInstruction' && (
                  <div className="absolute top-0 left-0 w-full h-1 bg-purple-200">
                    <div 
                      className="h-full bg-purple-500 transition-all duration-100 ease-linear"
                      style={{ width: `${hoverCardState.progress}%` }}
                    />
                  </div>
                )}
                
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800 text-lg">Add Instruction for New Art</h3>
                    <p className="text-gray-600 text-sm mt-1">Guide the creation with your creative vision</p>
                  </div>
                  <div className="text-purple-500 font-semibold text-sm">
                    {hoverCardState.isHovering && hoverCardState.action === 'addNewInstruction' ? 'Hold...' : 'Hover to activate'}
                  </div>
                </div>
              </div>

              {/* Start Fresh Card */}
              <div
                className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border-2 border-green-200 hover:border-green-400 transition-all duration-300 cursor-pointer relative overflow-hidden"
                onMouseEnter={() => handleHoverCard('restartFlow', true)}
                onMouseLeave={() => handleHoverCard('restartFlow', false)}
              >
                {/* Hover Progress Bar */}
                {hoverCardState.isHovering && hoverCardState.action === 'restartFlow' && (
                  <div className="absolute top-0 left-0 w-full h-1 bg-green-200">
                    <div 
                      className="h-full bg-green-500 transition-all duration-100 ease-linear"
                      style={{ width: `${hoverCardState.progress}%` }}
                    />
                  </div>
                )}
                
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800 text-lg">Start Fresh</h3>
                    <p className="text-gray-600 text-sm mt-1">Begin a completely new creative journey</p>
                  </div>
                  <div className="text-green-500 font-semibold text-sm">
                    {hoverCardState.isHovering && hoverCardState.action === 'restartFlow' ? 'Hold...' : 'Hover to activate'}
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setShowCreateNewModal(false);
                setTimeout(() => startListening(), 500);
              }}
              className="w-full mt-4 bg-gray-500 text-white py-3 px-6 rounded-xl hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Share Link Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50 modal-container">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Share Your Artwork</h2>
              <p className="text-gray-600">Copy the link below to share your artwork</p>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-100 p-4 rounded-xl border-2 border-gray-200">
                <p className="text-sm text-gray-600 break-all">{shareLink}</p>
              </div>
              
              <button
                onClick={copyShareLink}
                className="w-full bg-blue-500 text-white py-4 px-6 rounded-xl hover:bg-blue-600 transition-colors flex items-center justify-center gap-3"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span>Copy Share Link</span>
              </button>
            </div>

            <button
              onClick={() => {
                setShowShareModal(false);
                setTimeout(() => startListening(), 500);
              }}
              className="w-full mt-4 bg-gray-500 text-white py-3 px-6 rounded-xl hover:bg-gray-600 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Processing Overlay */}
      {isProcessing && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="text-center text-white bg-white/10 backdrop-blur-sm rounded-2xl p-8 max-w-md mx-4 border border-white/20">
            <div className="w-16 h-16 bg-green-400/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold mb-2">Processing</h3>
            <p className="text-blue-100 mb-4">Please wait while we process your request...</p>
            <div className="w-48 h-2 bg-blue-400/30 rounded-full mx-auto overflow-hidden">
              <div className="w-full h-full bg-green-400 animate-pulse" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
