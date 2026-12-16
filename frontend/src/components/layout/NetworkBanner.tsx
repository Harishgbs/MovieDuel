import { useEffect, useState } from 'react';
import { subscribeNetworkState } from '../../lib/api';
import { WifiOff, Loader2 } from 'lucide-react';

export function NetworkBanner() {
  const [netState, setNetState] = useState({ waking: false, offline: false });

  useEffect(() => {
    const unsub = subscribeNetworkState(setNetState);
    const onOnline = () => setNetState((prev) => ({ ...prev, offline: false }));
    const onOffline = () => setNetState((prev) => ({ ...prev, offline: true }));
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      unsub();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (!netState.offline && !netState.waking) return null;

  return (
    <div
      className={`sticky top-0 z-50 px-4 py-2 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 ${
        netState.offline
          ? 'bg-red-500/90 text-white'
          : 'bg-amber-500/90 text-black'
      }`}
    >
      {netState.offline ? (
        <>
          <WifiOff size={15} />
          You are offline. Waiting for internet connection...
        </>
      ) : (
        <>
          <Loader2 size={15} className="animate-spin" />
          Waking up game server (free tier cold start may take ~30s)...
        </>
      )}
    </div>
  );
}
