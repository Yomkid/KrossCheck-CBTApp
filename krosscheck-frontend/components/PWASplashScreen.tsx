// components/PWASplashScreen.jsx
"use client";

import { useEffect, useState } from 'react';
import { Smartphone, Download, CheckCircle } from 'lucide-react';

export default function PWASplashScreen() {
  const [showSplash, setShowSplash] = useState(false);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    // Only show on first visit
    const hasVisited = sessionStorage.getItem('hasVisited');
    
    if (!hasVisited) {
      const timer = setTimeout(() => {
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
        
        if (!isStandalone) {
          setShowSplash(true);
          setIsInstallable(true);
        }
        
        sessionStorage.setItem('hasVisited', 'true');
      }, 3000); // Show after 3 seconds
      
      return () => clearTimeout(timer);
    }
  }, []);

  if (!showSplash) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 text-center">
        <div className="w-20 h-20 mx-auto bg-gradient-to-r from-slate-900 to-slate-800 rounded-full flex items-center justify-center mb-6">
          <Smartphone className="h-10 w-10 text-white" />
        </div>
        
        <h2 className="text-2xl font-bold text-slate-900 mb-3">
          Get KrossCheck App
        </h2>
        
        <p className="text-slate-600 mb-6">
          Install our app for faster access, offline CBT practice, and better learning experience.
        </p>
        
        <div className="space-y-3 mb-8">
          <div className="flex items-center gap-3 text-left">
            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
            <span className="text-slate-700">Practice exams offline</span>
          </div>
          <div className="flex items-center gap-3 text-left">
            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
            <span className="text-slate-700">Faster loading times</span>
          </div>
          <div className="flex items-center gap-3 text-left">
            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
            <span className="text-slate-700">Push notifications for updates</span>
          </div>
        </div>
        
        <div className="flex gap-3">
          <button
            onClick={() => setShowSplash(false)}
            className="flex-1 border border-slate-300 text-slate-700 py-3 rounded-lg font-medium hover:bg-slate-50 transition"
          >
            Continue in Browser
          </button>
          {isInstallable && (
            <button
              onClick={() => {
                // Trigger installation
                window.dispatchEvent(new Event('triggerInstall'));
                setShowSplash(false);
              }}
              className="flex-1 bg-gradient-to-r from-slate-900 to-slate-800 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition flex items-center justify-center gap-2"
            >
              <Download className="h-4 w-4" />
              Install App
            </button>
          )}
        </div>
      </div>
    </div>
  );
}