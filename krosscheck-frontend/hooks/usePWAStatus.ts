// hooks/usePWAStatus.ts
import { useState, useEffect } from 'react';
import { pwaService } from '@/lib/pwa-events';

export function usePWAStatus() {
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [platform, setPlatform] = useState<'ios' | 'android' | 'desktop' | 'unknown'>('unknown');

  useEffect(() => {
    // Initial setup
    setIsIOS(pwaService.isIOS());
    setIsInstalled(pwaService.isInstalled());
    setIsInstallable(pwaService.isInstallable());
    setPlatform(pwaService.getPlatform());

    // Event handlers
    const handleInstallable = (installable: boolean) => {
      setIsInstallable(installable);
    };

    const handleInstalled = (installed: boolean) => {
      setIsInstalled(installed);
      setIsInstallable(!installed);
    };

    const handleIOSInstructions = () => {
      // You can handle this in your component if needed
      console.log('iOS instructions requested');
    };

    // Subscribe to events
    pwaService.on('installable', handleInstallable);
    pwaService.on('installed', handleInstalled);
    pwaService.on('ios-instructions', handleIOSInstructions);

    // Check status periodically (useful for detecting installs from other tabs)
    const interval = setInterval(() => {
      setIsInstalled(pwaService.isInstalled());
      setIsInstallable(pwaService.isInstallable());
    }, 5000);

    return () => {
      pwaService.off('installable', handleInstallable);
      pwaService.off('installed', handleInstalled);
      pwaService.off('ios-instructions', handleIOSInstructions);
      clearInterval(interval);
    };
  }, []);

  const promptInstall = async (): Promise<boolean> => {
    try {
      return await pwaService.promptInstall();
    } catch (error) {
      console.error('Installation error:', error);
      return false;
    }
  };

  const showIOSInstructions = (): void => {
    pwaService.showIOSInstructions();
  };

  const clearDeferredPrompt = (): void => {
    pwaService.clearDeferredPrompt();
  };

  const resetBanners = (): void => {
    pwaService.resetBanners();
  };

  return {
    isInstallable,
    isInstalled,
    isIOS,
    platform,
    promptInstall,
    showIOSInstructions,
    clearDeferredPrompt,
    resetBanners,
  };
}