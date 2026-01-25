// components/InstallPWAButton.hook.tsx
"use client";

import { useState } from 'react';
import { Download, Smartphone, X, Zap, Shield, WifiOff, Clock, Bell } from 'lucide-react';
import { usePWAStatus } from '@/hooks/usePWAStatus';

export default function InstallPWAButtonHook() {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    platform,
    promptInstall,
    showIOSInstructions,
  } = usePWAStatus();

  const [showBanner, setShowBanner] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);

  // Don't show if already installed
  if (isInstalled) return null;

  // Handle install click
  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSModal(true);
      return;
    }

    const installed = await promptInstall();
    if (installed) {
      setShowBanner(false);
    }
  };

  // Handle banner dismissal
  const handleDismissBanner = () => {
    setShowBanner(false);
    localStorage.setItem('krosscheck_pwa_banner', 'true');
  };

  // Handle iOS modal dismissal
  const handleDismissIOS = () => {
    setShowIOSModal(false);
    localStorage.setItem('krosscheck_ios_banner', 'true');
  };

  // Auto-show banner for non-iOS installable devices
  if (isInstallable && !isIOS && !showBanner) {
    const hasDismissed = localStorage.getItem('krosscheck_pwa_banner');
    if (!hasDismissed) {
      setTimeout(() => setShowBanner(true), 5000);
    }
  }

  // Auto-show iOS modal
  if (isIOS && !isInstalled && !showIOSModal) {
    const hasDismissed = localStorage.getItem('krosscheck_ios_banner');
    if (!hasDismissed) {
      setTimeout(() => setShowIOSModal(true), 8000);
    }
  }

  return (
    <>
      {/* Floating Install Button */}
      {(isInstallable || isIOS) && !isInstalled && (
        <button
          onClick={handleInstallClick}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-gradient-to-r from-slate-900 to-slate-700 text-white px-5 py-3 rounded-full shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105 animate-pulse"
          title={isIOS ? "Add to Home Screen" : "Install KrossCheck App"}
          aria-label={isIOS ? "Add to Home Screen" : "Install KrossCheck App"}
        >
          <div className="relative">
            {isIOS ? (
              <Smartphone className="h-5 w-5" />
            ) : (
              <Download className="h-5 w-5" />
            )}
            <div className="absolute -top-1 -right-1 h-2 w-2 bg-green-400 rounded-full animate-ping"></div>
          </div>
          <span className="font-bold">{isIOS ? "Add to Home" : "Get App"}</span>
        </button>
      )}

      {/* Android/Desktop Install Banner */}
      {showBanner && isInstallable && !isIOS && (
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