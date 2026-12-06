interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredInstallPrompt: InstallPromptEvent | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e as InstallPromptEvent;
  });
}

export function installPrompt(): InstallPromptEvent | null {
  return deferredInstallPrompt;
}

export function clearInstallPrompt(): void {
  deferredInstallPrompt = null;
}

export function isStoreApp(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as any;
  return (
    Boolean(w.Capacitor?.isNativePlatform?.()) ||
    Boolean(w.bridgeSwift) ||
    Boolean(w.webkit?.messageHandlers?.bridgeSwift) ||
    window.location?.protocol === 'bridgeaac:'
  );
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    window.matchMedia?.('(display-mode: fullscreen)').matches === true ||
    window.matchMedia?.('(display-mode: window-controls-overlay)').matches === true ||
    (window.navigator as any)?.standalone === true ||
    Boolean((window as any).bridgeDesktop) ||
    Boolean((window as any).bridgeSwift) ||
    Boolean((window as any).webkit?.messageHandlers?.bridgeSwift) ||
    Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
    window.location?.protocol === 'bridgeaac:'
  );
}
