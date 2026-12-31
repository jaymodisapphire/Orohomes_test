import { Download, Share, Smartphone, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'oro_pwa_install_dismissed_until';
const DISMISS_DAYS = 7;

interface PwaInstallContextValue {
  canInstall: boolean;
  isIos: boolean;
  isStandalone: boolean;
  promptInstall: () => Promise<void>;
  showBanner: boolean;
  dismissBanner: () => void;
  iosGuideOpen: boolean;
  closeIosGuide: () => void;
}

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null);

function isDismissedRecently(): boolean {
  try {
    const until = Number(window.localStorage.getItem(DISMISS_KEY) ?? '0');
    return Date.now() < until;
  } catch {
    return false;
  }
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

function detectIos(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
}

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const [deferredEvent, setDeferredEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(detectStandalone);
  const [isIos] = useState(detectIos);
  const [dismissed, setDismissed] = useState(isDismissedRecently);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsStandalone(true);
      setDeferredEvent(null);
      setIosGuideOpen(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 86_400_000));
    } catch {
      // ignore storage errors
    }
  }, []);

  const promptInstall = useCallback(async () => {
    if (deferredEvent) {
      await deferredEvent.prompt();
      const choice = await deferredEvent.userChoice;
      if (choice.outcome === 'accepted') {
        setIsStandalone(true);
      }
      setDeferredEvent(null);
      return;
    }
    if (isIos && !isStandalone) {
      setIosGuideOpen(true);
      return;
    }
    // Fallback hint for browsers that show install in the address bar (Firefox / older Safari)
    setIosGuideOpen(true);
  }, [deferredEvent, isIos, isStandalone]);

  const canInstall = !isStandalone && (Boolean(deferredEvent) || isIos);
  const showBanner = canInstall && !dismissed;

  return (
    <PwaInstallContext.Provider
      value={{
        canInstall,
        isIos,
        isStandalone,
        promptInstall,
        showBanner,
        dismissBanner,
        iosGuideOpen,
        closeIosGuide: () => setIosGuideOpen(false),
      }}
    >
      {children}
    </PwaInstallContext.Provider>
  );
}

export function usePwaInstall() {
  const ctx = useContext(PwaInstallContext);
  if (!ctx) throw new Error('usePwaInstall must be used inside PwaInstallProvider');
  return ctx;
}

/**
 * Optional, non-intrusive floating install banner for Mobile (Android/iOS) & Desktop browsers.
 * Users can install with 1 tap OR dismiss it for 7 days.
 */
export function InstallAppPrompt() {
  const { showBanner, dismissBanner, promptInstall, isIos, iosGuideOpen, closeIosGuide } =
    usePwaInstall();

  return (
    <>
      {showBanner && (
        <aside
          role="region"
          aria-label="Install ORO HOME app"
          className="fixed right-3 bottom-3 left-3 z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-emerald-200 bg-white/98 p-3 shadow-[0_12px_36px_rgba(15,107,62,0.2)] backdrop-blur-md sm:right-5 sm:bottom-5 sm:left-auto"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <img
            src="/icons/icon-192.png"
            alt="ORO HOME"
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-xl shadow-xs"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-extrabold text-slate-900">
              Install ORO HOME
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {isIos ? 'Add to Home Screen — optional & fast' : 'Fast app experience · Optional'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#0F6B3E] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#0D5934] active:scale-95"
          >
            <Download className="h-3.5 w-3.5" />
            Install
          </button>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Dismiss install banner"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </aside>
      )}

      {iosGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-[2px] sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#0F6B3E]">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="install-guide-title" className="font-display text-base font-extrabold text-slate-900">
                    Install ORO HOME App
                  </h2>
                  <p className="text-[11px] text-slate-500">100% optional — works in browser too</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeIosGuide}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIos ? (
              <ol className="mt-4 space-y-2.5 text-xs text-slate-700">
                <li className="flex items-center gap-2 rounded-xl bg-[#F6FAF7] p-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F6B3E] font-bold text-white">1</span>
                  <span>Tap the <Share className="mx-0.5 inline h-3.5 w-3.5 text-[#0F6B3E]" /> <strong>Share</strong> button in Safari.</span>
                </li>
                <li className="flex items-center gap-2 rounded-xl bg-[#F6FAF7] p-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F6B3E] font-bold text-white">2</span>
                  <span>Scroll and tap <strong>Add to Home Screen</strong>.</span>
                </li>
                <li className="flex items-center gap-2 rounded-xl bg-[#F6FAF7] p-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F6B3E] font-bold text-white">3</span>
                  <span>Tap <strong>Add</strong> — launch ORO HOME anytime!</span>
                </li>
              </ol>
            ) : (
              <p className="mt-4 rounded-xl bg-[#F6FAF7] p-3 text-xs leading-relaxed text-slate-700">
                In <strong>Chrome / Edge / Brave</strong>, click the <strong>Install icon</strong> in the address bar (or menu → <em>Install ORO HOME</em>) to add it to your desktop or phone home screen.
              </p>
            )}

            <button
              type="button"
              onClick={closeIosGuide}
              className="mt-4 w-full rounded-xl bg-[#0F6B3E] py-2.5 text-sm font-bold text-white hover:bg-[#0D5934]"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
