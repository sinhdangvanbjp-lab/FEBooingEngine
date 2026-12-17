import React, { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { getConfig } from '../../config/runtimeConfig';

interface GrecaptchaInstance {
  ready: (cb: () => void) => void;
  render: (
    container: HTMLElement,
    parameters: {
      sitekey: string;
      theme?: 'light' | 'dark';
      size?: 'normal' | 'compact';
      callback?: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    }
  ) => number;
  reset: (widgetId?: number) => void;
}

declare global {
  interface Window {
    grecaptcha?: GrecaptchaInstance;
    __onGoogleRecaptchaLoad?: () => void;
  }
}

let scriptLoadingPromise: Promise<void> | null = null;
let loadedLang: string | null = null;

function loadRecaptchaScript(hl: string): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }

  if (window.grecaptcha && typeof window.grecaptcha.render === 'function' && loadedLang === hl) {
    return Promise.resolve();
  }

  if (scriptLoadingPromise && loadedLang === hl) {
    return scriptLoadingPromise;
  }

  // Nếu đổi ngôn ngữ hoặc chưa nạp script, dọn script cũ để nạp lại đúng locale hl
  const existingScript = document.querySelector('script[data-google-recaptcha="true"]');
  if (existingScript && loadedLang !== hl) {
    existingScript.remove();
    delete window.grecaptcha;
    scriptLoadingPromise = null;
  }

  if (window.grecaptcha && typeof window.grecaptcha.render === 'function') {
    return Promise.resolve();
  }

  loadedLang = hl;
  scriptLoadingPromise = new Promise<void>((resolve, reject) => {
    const callbackName = '__onGoogleRecaptchaLoad';
    window[callbackName] = () => {
      resolve();
    };

    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?onload=${callbackName}&render=explicit&hl=${encodeURIComponent(hl)}`;
    script.async = true;
    script.defer = true;
    script.setAttribute('data-google-recaptcha', 'true');
    script.onerror = () => {
      scriptLoadingPromise = null;
      reject(new Error('Failed to load Google reCAPTCHA script'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadingPromise;
}

export interface GoogleRecaptchaProps {
  siteKey?: string;
  onVerify: (token: string) => void;
  onExpired?: () => void;
  onError?: () => void;
  resetTrigger?: number;
  hasError?: boolean;
}

export const GoogleRecaptcha: React.FC<GoogleRecaptchaProps> = ({
  siteKey,
  onVerify,
  onExpired,
  onError,
  resetTrigger = 0,
  hasError = false,
}) => {
  const resolvedSiteKey = (siteKey && siteKey.trim()) || getConfig().RECAPTCHA_SITE_KEY;
  const { language, t } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const callbacksRef = useRef({ onVerify, onExpired, onError });
  callbacksRef.current = { onVerify, onExpired, onError };

  useEffect(() => {
    let isMounted = true;
    const containerEl = containerRef.current;
    if (!containerEl) return;

    setIsLoading(true);
    setLoadFailed(false);

    const hl = language === 'en' ? 'en' : 'vi';

    loadRecaptchaScript(hl)
      .then(() => {
        if (!isMounted || !containerRef.current || !window.grecaptcha) return;

        window.grecaptcha.ready(() => {
          if (!isMounted || !containerRef.current || !window.grecaptcha) return;

          // Tạo node con sạch mỗi lần mount để tương thích React StrictMode
          const mountNode = document.createElement('div');
          containerRef.current.innerHTML = '';
          containerRef.current.appendChild(mountNode);

          try {
            widgetIdRef.current = window.grecaptcha.render(mountNode, {
              sitekey: resolvedSiteKey,
              theme: 'light',
              size: 'normal',
              callback: (token: string) => {
                callbacksRef.current.onVerify(token);
              },
              'expired-callback': () => {
                callbacksRef.current.onExpired?.();
              },
              'error-callback': () => {
                callbacksRef.current.onError?.();
              },
            });
            setIsLoading(false);
          } catch (err) {
            console.error('[GoogleRecaptcha] Render error:', err);
            setLoadFailed(true);
            setIsLoading(false);
          }
        });
      })
      .catch((err) => {
        console.error('[GoogleRecaptcha] Script load error:', err);
        if (isMounted) {
          setLoadFailed(true);
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      if (widgetIdRef.current !== null && window.grecaptcha?.reset) {
        try {
          window.grecaptcha.reset(widgetIdRef.current);
        } catch {
          // ignore
        }
      }
      widgetIdRef.current = null;
      if (containerEl) {
        containerEl.innerHTML = '';
      }
    };
  }, [resolvedSiteKey, language, retryCount]);

  // Reset widget khi Backend trả lỗi hoặc khi cần làm mới token
  useEffect(() => {
    if (resetTrigger > 0 && widgetIdRef.current !== null && window.grecaptcha?.reset) {
      try {
        window.grecaptcha.reset(widgetIdRef.current);
      } catch {
        // ignore
      }
    }
  }, [resetTrigger]);

  return (
    <div
      className={`max-w-xs mx-auto flex flex-col items-center justify-center rounded-md transition-all ${
        hasError ? 'ring-1 ring-rose-400 p-1' : ''
      }`}
    >
      {isLoading && !loadFailed && (
        <div className="w-[304px] h-[78px] rounded border border-slate-200 bg-[#f9fafb] flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>{t('common.loading')}</span>
        </div>
      )}

      {loadFailed ? (
        <div className="w-[304px] rounded border border-rose-200 bg-rose-50/60 p-3 text-center space-y-2">
          <p className="text-xs text-rose-600">{t('booking.captchaLoadError')}</p>
          <button
            type="button"
            onClick={() => {
              scriptLoadingPromise = null;
              setRetryCount((c) => c + 1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white border border-rose-200 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('booking.captchaRetry')}</span>
          </button>
        </div>
      ) : (
        <div ref={containerRef} className={isLoading ? 'hidden' : 'min-h-[78px]'} />
      )}
    </div>
  );
};
