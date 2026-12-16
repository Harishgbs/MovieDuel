import { useState, KeyboardEvent } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Send, CheckCircle2 } from 'lucide-react';

interface GuessPanelProps {
  onSubmit: (guess: string) => void;
  solvedCategories: ('hero' | 'heroine' | 'movie')[] | Set<'hero' | 'heroine' | 'movie'>;
  disabled?: boolean;
}

const ITEMS: { key: 'hero' | 'heroine' | 'movie'; label: string; pts: number }[] = [
  { key: 'hero', label: 'Hero', pts: 10 },
  { key: 'heroine', label: 'Heroine', pts: 10 },
  { key: 'movie', label: 'Movie', pts: 20 },
];

export function GuessPanel({ onSubmit, solvedCategories, disabled }: GuessPanelProps) {
  const [guess, setGuess] = useState('');
  const solvedSet = solvedCategories instanceof Set ? solvedCategories : new Set(solvedCategories);
  const allSolved = solvedSet.size >= 3;

  const handleSubmit = () => {
    if (!guess.trim() || disabled || allSolved) return;
    onSubmit(guess.trim());
    setGuess('');
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
  };

  return (
    <div className="cinema-spotlight rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gray-200">
          Guess Hero, Heroine, or Movie
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ITEMS.map((item) => {
            const solved = solvedSet.has(item.key);
            return (
              <span
                key={item.key}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${
                  solved
                    ? 'bg-duel-success/20 text-duel-success border border-duel-success/30'
                    : 'bg-duel-dark text-gray-400 border border-duel-border'
                }`}
              >
                {solved && <CheckCircle2 size={12} />}
                {item.label} ({item.pts}pt)
              </span>
            );
          })}
        </div>
      </div>

      <div className="flex gap-2">
        <Input
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type any Hero, Heroine, or Movie name and press Enter..."
          disabled={disabled || allSolved}
          className="flex-1"
        />
        <Button
          onClick={handleSubmit}
          disabled={disabled || allSolved || !guess.trim()}
          size="md"
        >
          <Send size={16} className="mr-1.5" />
          Guess
        </Button>
      </div>
    </div>
  );
}
