// components/InstallPWAHero.jsx
"use client";

import { useState, useEffect } from 'react';
import { Download, Smartphone, CheckCircle, WifiOff, Zap } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallPWAHero() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e: Event) => {
      const event = e as BeforeInstallPromptEvent;
      event.preventDefault();
      setDeferredPrompt(event);
      setIsInstallable(true);
    });

    window.addEventListener('appinstalled', () => {
      setDeferredPrompt(null);
      setIsInstallable(false);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', () => {});
      window.removeEventListener('appinstalled', () => {});
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      console.log('User installed the app');
    }
    
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  if (!isInstallable) return null;

  return (
    <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-100 rounded-xl p-6 my-8">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 p-3 rounded-full">
            <Smartphone className="h-8 w-8 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Get the KrossCheck App</h3>
            <p className="text-gray-600 mt-1">Install for better experience</p>
            <div className="flex flex-wrap gap-3 mt-3">
              <div className="flex items-center gap-1 text-sm text-gray-600">
                <Zap className="h-4 w-4 text-green-600" />
                Faster Loading
              </div>
              <div className="flex items-center gap-1 text-sm text-gray-600">
                <WifiOff className="h-4 w-4 text-green-600" />
                Offline Access
              </div>
              <div className="flex items-center gap-1 text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600" />
                Push Notifications
              </div>
            </div>
          </div>
        </div>
        
        <button
          onClick={handleInstallClick}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition-all duration-300 hover:scale-105 whitespace-nowrap"
        >
          <Download className="h-5 w-5" />
          Install App
        </button>
      </div>
    </div>
  );
}