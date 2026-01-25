// types/pwa-events.d.ts
declare module '@/lib/pwa-events' {
  interface IOSInstructions {
    title: string;
    steps: string[];
  }

  export class PWAService {
    private constructor();
    static getInstance(): PWAService;
    
    promptInstall(): Promise<boolean>;
    isInstallable(): boolean;
    isInstalled(): boolean;
    isIOS(): boolean;
    showIOSInstructions(): IOSInstructions;
    on(event: string, callback: Function): void;
    off(event: string, callback: Function): void;
    clearDeferredPrompt(): void;
    resetBanners(): void;
    getPlatform(): 'ios' | 'android' | 'desktop' | 'unknown';
  }

  export const pwaService: PWAService;
}