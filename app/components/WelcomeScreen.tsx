'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function WelcomeScreen() {
  const [isLoaded, setIsLoaded] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const welcomeTimer = setTimeout(() => {
      router.push('/selection');
    }, 1800);

    const loadTimer = setTimeout(() => {
      setIsLoaded(true);
    }, 300);

    return () => {
      clearTimeout(welcomeTimer);
      clearTimeout(loadTimer);
    };
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center text-white">
        <div className={`w-28 h-28 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-8 backdrop-blur-sm ${
          isLoaded ? 'animate-scaleIn' : ''
        }`}>
          <svg className="w-14 h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
          </svg>
        </div>
        
        <h1 className={`text-5xl font-bold mb-4 ${isLoaded ? 'animate-fadeIn' : ''}`}>
          Echo Canvas
        </h1>
        
        <p className={`text-lg text-blue-100 mb-2 ${isLoaded ? 'animate-fadeIn' : ''}`}>
          Transform sounds into beautiful art
        </p>
        
        <div className="w-48 h-1 bg-blue-400/30 rounded-full mx-auto mt-8 overflow-hidden">
          <div className="w-full h-full bg-blue-300 animate-loadingLine" />
        </div>
      </div>
    </div>
  );
}
