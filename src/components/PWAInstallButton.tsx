import React, { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="w-full min-h-[52px] py-3 flex items-center justify-between text-left text-sm font-medium text-[#5E4B8A] dark:text-[#CBBBF0] hover:bg-white/45 dark:hover:bg-white/[0.03] transition-colors"
      >
        <span>Install Mino app</span>
        <Smartphone className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full min-h-[52px] py-3 flex items-center justify-between text-left text-sm font-medium text-[#5E4B8A] dark:text-[#CBBBF0] hover:bg-white/45 dark:hover:bg-white/[0.03] transition-colors"
        >
          <span>Install Mino on iPhone / iPad</span>
          <Smartphone className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/30 backdrop-blur-[3px] p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="w-full max-w-sm rounded-3xl glass-modal p-6">
              <h3
                id="ios-install-title"
                className="text-base font-semibold text-[#29252B] dark:text-[#F5F2F8]"
              >
                Install Mino on iOS
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-[#6D6771] dark:text-[#A29CA8] list-decimal list-inside">
                <li>
                  Tap the <strong className="font-medium text-[#29252B] dark:text-[#F5F2F8]">Share</strong> button in Safari.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <strong className="font-medium text-[#29252B] dark:text-[#F5F2F8]">Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#FCE8F0] via-[#EEE9FA] to-[#E5F0FC] border border-[#C9B9E8]/70 text-[#29252B] text-sm font-medium"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
