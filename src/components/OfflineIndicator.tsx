import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 px-3.5 py-2.5 rounded-2xl glass-surface flex items-center gap-2 text-xs text-[#6D6771] dark:text-[#C5BFCC]"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>Offline mode — changes are saved locally on this device.</span>
    </div>
  );
};
