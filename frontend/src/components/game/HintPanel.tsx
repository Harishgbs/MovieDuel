import { useState } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Hint } from '../../types';
import { Lightbulb, Sparkles } from 'lucide-react';

interface HintPanelProps {
  hints: Hint[];
  onSendHint: (label: string, value: string) => void;
  onRevealLetter?: (category: 'hero' | 'heroine' | 'movie') => void;
  solvedCategories?: Set<'hero' | 'heroine' | 'movie'>;
  isHost: boolean;
}

const QUICK_LABELS = ['Director', 'Genre', 'Year', 'Plot', 'Song', 'Dialogue'];

export function HintPanel({
  hints,
  onSendHint,
  onRevealLetter,
  solvedCategories,
  isHost,
}: HintPanelProps) {
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');

  const handleSend = () => {
    if (!label.trim() || !value.trim()) return;
    onSendHint(label.trim(), value.trim());
    setLabel('');
    setValue('');
  };

  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Lightbulb size={18} className="text-duel-gold" />
        <h3 className="font-semibold">Hints</h3>
      </div>

      {isHost && (
        <div className="space-y-3 mb-3">
          {onRevealLetter && (
            <div>
              <p className="text-xs text-gray-400 mb-1.5 flex items-center gap-1">
                <Sparkles size={12} className="text-duel-accent" />
                One-click letter reveal:
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['hero', 'heroine', 'movie'] as const).map((cat) => (
                  <Button
                    key={cat}
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={solvedCategories?.has(cat)}
                    onClick={() => onRevealLetter(cat)}
                  >
                    +1 {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {QUICK_LABELS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setLabel(preset)}
                className={`px-2 py-0.5 rounded text-xs transition-colors ${
                  label === preset
                    ? 'bg-duel-purple text-white'
                    : 'bg-duel-dark border border-duel-border text-gray-400 hover:text-white'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label (e.g. Genre)"
              size={1}
              className="flex-1 text-sm"
            />
            <Input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Clue..."
              size={1}
              className="flex-1 text-sm"
            />
          </div>
          <Button
            onClick={handleSend}
            disabled={!label.trim() || !value.trim()}
            size="sm"
            className="w-full"
          >
            Send Hint
          </Button>
        </div>
      )}

      <div className="space-y-2 max-h-40 overflow-y-auto">
        {hints.length === 0 && (
          <p className="text-sm text-gray-500 italic">
            {isHost ? 'Send quick hints or reveal a letter to help the guesser' : 'Waiting for hints...'}
          </p>
        )}
        {hints.map((hint, i) => (
          <div key={i} className="bg-duel-dark rounded-lg p-2.5 text-sm animate-fade-in">
            <span className="text-duel-purple-light font-medium">{hint.label}:</span>{' '}
            <span className="text-gray-200">{hint.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
