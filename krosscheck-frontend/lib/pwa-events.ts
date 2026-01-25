// lib/pwa-events.ts
// Extend Window interface for MSStream
declare global {
  interface Window {
    MSStream?: any;
  }
}

class PWAService {
  private static instance: PWAService;
  private deferredPrompt: any = null;
  private listeners: Map<string, Function[]> = new Map();
  private _isIOS: boolean = false;
  private _isInstalled: boolean = false;

  private constructor() {
    if (typeof window !== 'undefined') {
      // Fix for MSStream TypeScript error
      const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const hasMSStream = typeof window !== 'undefined' && 'MSStream' in window;
      
      this._isIOS = isIOSDevice && !hasMSStream;
      this._isInstalled = this.checkIfInstalled();
      this.setupEventListeners();
    }
  }

  static getInstance(): PWAService {
    if (!PWAService.instance) {
      PWAService.instance = new PWAService();
    }
    return PWAService.instance;
  }

  private checkIfInstalled(): boolean {
    if (typeof window === 'undefined') return false;
    
    // Check multiple ways to detect if app is installed
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    const isNavigatorStandalone = ('standalone' in navigator && (navigator as any).standalone);
    
    return isStandalone || isNavigatorStandalone;
  }

  private setupEventListeners() {
    if (typeof window === 'undefined') return;

    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.emit('installable', true);
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this._isInstalled = true;
      this.emit('installed', true);
      this.emit('installable', false);
    });

    // Listen for display mode changes
    window.matchMedia('(display-mode: standalone)').addEventListener('change', (e: MediaQueryListEvent) => {
      this._isInstalled = e.matches;
      this.emit('installed', e.matches);
    });
  }

  // Public methods
  async promptInstall(): Promise<boolean> {
    if (!this.deferredPrompt) {
      console.warn('No install prompt available');
      return false;
    }

    try {
      (this.deferredPrompt as any).prompt();
      const { outcome } = await (this.deferredPrompt as any).userChoice;
      
      if (outcome === 'accepted') {
        this._isInstalled = true;
        this.emit('installed', true);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Installation failed:', error);
      return false;
    } finally {
      this.deferredPrompt = null;
    }
  }

  isInstallable(): boolean {
    return !!this.deferredPrompt;
  }

  isInstalled(): boolean {
    return this._isInstalled;
  }

  isIOS(): boolean {
    return this._isIOS;
  }

  showIOSInstructions() {
    const instructions = {
      title: "Install KrossCheck on iOS",
      steps: [
        "Tap the Share button (⬆️) in Safari",
        "Scroll down and tap 'Add to Home Screen'",
        "Tap 'Add' in the top right corner",
      ],
    };
    
    this.emit('ios-instructions', instructions);
    return instructions;
  }

  // Event system
  on(event: string, callback: (data: any) => void) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  off(event: string, callback: (data: any) => void) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event)!;
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: any) {
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${event} listener:`, error);
        }
      });
    }
  }

  // Utility methods
  clearDeferredPrompt() {
    this.deferredPrompt = null;
    this.emit('installable', false);
  }

  resetBanners() {
    localStorage.removeItem('krosscheck_pwa_banner');
    localStorage.removeItem('krosscheck_ios_banner');
  }

  getPlatform(): 'ios' | 'android' | 'desktop' | 'unknown' {
    if (this._isIOS) return 'ios';
    
    const userAgent = navigator.userAgent.toLowerCase();
    if (userAgent.includes('android')) return 'android';
    if (userAgent.includes('win') || userAgent.includes('mac') || userAgent.includes('linux')) return 'desktop';
    
    return 'unknown';
  }
}

// Singleton instance
export const pwaService = PWAService.getInstance();