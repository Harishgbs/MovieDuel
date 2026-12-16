import { useVoice } from '../../hooks/useVoice';
import { Button } from '../ui/Button';
import { Mic, MicOff, Phone, PhoneOff, Volume2 } from 'lucide-react';

interface VoiceControlsProps {
  roomCode: string;
}

export function VoiceControls({ roomCode }: VoiceControlsProps) {
  const { isMuted, isConnected, hasPeer, toggleMute, joinVoice, leaveVoice } = useVoice(roomCode);

  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center gap-2 mb-2">
        <Volume2 size={16} className="text-duel-accent" />
        <span className="text-sm font-semibold">Voice Chat (Optional)</span>
        {isConnected && (
          <span
            className={`text-xs px-2 py-0.5 rounded-full ml-auto ${
              hasPeer ? 'bg-duel-success/20 text-duel-success' : 'bg-yellow-500/20 text-yellow-400'
            }`}
          >
            {hasPeer ? 'Connected' : 'Waiting...'}
          </span>
        )}
      </div>

      <div className="flex gap-2">
        {!isConnected ? (
          <Button onClick={joinVoice} size="sm" variant="secondary" className="flex-1">
            <Phone size={14} className="mr-1.5" />
            Join Voice
          </Button>
        ) : (
          <>
            <Button
              onClick={toggleMute}
              size="sm"
              variant={isMuted ? 'danger' : 'secondary'}
              className="flex-1"
            >
              {isMuted ? <MicOff size={14} className="mr-1.5" /> : <Mic size={14} className="mr-1.5" />}
              {isMuted ? 'Unmute' : 'Mute'}
            </Button>
            <Button onClick={leaveVoice} size="sm" variant="danger">
              <PhoneOff size={14} />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
