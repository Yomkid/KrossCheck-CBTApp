// components/InstallPWAButton.simple.tsx
"use client";

import { useState, useEffect } from 'react';
import { Download, Smartphone, X, Zap, Shield, WifiOff, Clock, Bell } from 'lucide-react';

// Helper functions
function isIOS(): boolean {
  if (typeof window === 'undefined') return false;
  
  const userAgent = navigator.userAgent;
  const platform = (navigator as any).userAgentData?.platform || navigator.platform;
  
  // Check for iOS
  const isIOSDevice = /iPad|iPhone|iPod/.test(userAgent);
  
  // Check for iPad on iOS 13+ (which reports as Mac)
  const isIPad = platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  
  return isIOSDevice || isIPad;
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && (navigator as any).standalone)
  );
}

export default function InstallPWAButtonSimple() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [ios, setIOS] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);

  useEffect(() => {
    // Check platform and installation status
    setIOS(isIOS());
    setIsInstalled(isStandalone());
    
    if (isStandalone()) {
      setIsInstallable(false);
      return;
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
      
      // Show banner after delay
      setTimeout(() => {
        const hasDismissed = localStorage.getItem('krosscheck_pwa_banner');
        if (!hasDismissed) {
          setShowBanner(true);
        }
      }, 5000);
    };

    // Listen for app installed
    const handleAppInstalled = () => {
      console.log('App installed successfully');
      setDeferredPrompt(null);
      setIsInstallable(false);
      setIsInstalled(true);
      setShowBanner(false);
    };

    // Show iOS modal after delay
    if (isIOS() && !isStandalone()) {
      setTimeout(() => {
        const hasDismissed = localStorage.getItem('krosscheck_ios_banner');
        if (!hasDismissed) {
          setShowIOSModal(true);
        }
      }, 8000);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (ios) {
      setShowIOSModal(true);
      return;
    }

    if (!deferredPrompt) return;
    
    try {
      (deferredPrompt as any).prompt();
      const { outcome } = await (deferredPrompt as any).userChoice;
      
      if (outcome === 'accepted') {
        console.log('User installed the app');
        localStorage.setItem('krosscheck_installed', 'true');
      }
      
      setDeferredPrompt(null);
      setIsInstallable(false);
      setShowBanner(false);
    } catch (error) {
      console.error('Installation error:', error);
    }
  };

  const handleDismissBanner = () => {
    setShowBanner(false);
    localStorage.setItem('krosscheck_pwa_banner', 'true');
  };

  const handleDismissIOS = () => {
    setShowIOSModal(false);
    localStorage.setItem('krosscheck_ios_banner', 'true');
  };

  // Don't show if already installed
  if (isInstalled) return null;

  return (
    <>
      {/* Floating Install Button */}
      {(isInstallable || ios) && !isInstalled && (
        <button
          onClick={handleInstallClick}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-gradient-to-r from-slate-900 to-slate-700 text-white px-5 py-3 rounded-full shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105 animate-pulse"
          title={ios ? "Add to Home Screen" : "Install KrossCheck App"}
          aria-label={ios ? "Add to Home Screen" : "Install KrossCheck App"}
        >
          <div className="relative">
            {ios ? (
              <Smartphone className="h-5 w-5" />
            ) : (
              <Download className="h-5 w-5" />
            )}
            <div className="absolute -top-1 -right-1 h-2 w-2 bg-green-400 rounded-full animate-ping"></div>
          </div>
          <span className="font-bold">{ios ? "Add to Home" : "Get App"}</span>
        </button>
      )}

      {/* Install Banner */}
      {showBanner && isInstallable && !ios && (
        <div className="fixed bottom-4 left-4 right-4 z-50 bg-white border border-slate-200 rounded-xl shadow-2xl p-5 md:max-w-lg mx-auto">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-3 rounded-lg">
                <Smartphone className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Install KrossCheck App</h3>
                <p className="text-slate-600 text-sm mt-1">For better learning experience</p>
              </div>
            </div>
            <button
              onClick={handleDismissBanner}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Dismiss"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="flex items-center gap-2 text-sm">
              <Zap className="h-4 w-4 text-green-600" />
              <span className="text-slate-700">Faster Access</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <WifiOff className="h-4 w-4 text-green-600" />
              <span className="text-slate-700">Offline Exams</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Shield className="h-4 w-4 text-green-600" />
              <span className="text-slate-700">Secure CBT</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-green-600" />
              <span className="text-slate-700">No Loading</span>
            </div>
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={handleInstallClick}
              className="flex-1 bg-gradient-to-r from-slate-900 to-slate-800 text-white py-3 px-4 rounded-lg font-semibold hover:opacity-90 transition flex items-center justify-center gap-2"
            >
              <Download className="h-4 w-4" />
              Install Now
            </button>
            <button
              onClick={handleDismissBanner}
              className="px-4 py-3 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition"
            >
              Later
            </button>
          </div>
        </div>
      )}

      {/* iOS Instructions Modal */}
      {showIOSModal && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-slate-900">Install on iOS</h3>
              <button
                onClick={handleDismissIOS}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-4 mb-6">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                  1
                </div>
                <div>
                  <p className="font-medium text-slate-900">Tap Share button</p>
                  <p className="text-sm text-slate-600">Tap the share icon (⬆️) in Safari's toolbar</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                  2
                </div>
                <div>
                  <p className="font-medium text-slate-900">Add to Home Screen</p>
                  <p className="text-sm text-slate-600">Scroll down and tap "Add to Home Screen"</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                  3
                </div>
                <div>
                  <p className="font-medium text-slate-900">Confirm Installation</p>
                  <p className="text-sm text-slate-600">Tap "Add" in the top right corner</p>
                </div>
              </div>
            </div>
            
            <button
              onClick={handleDismissIOS}
              className="w-full bg-gradient-to-r from-slate-900 to-slate-800 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition"
            >
              Got it, thanks!
            </button>
          </div>
        </div>
      )}
    </>
  );
}