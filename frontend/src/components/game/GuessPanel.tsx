import { useState, KeyboardEvent } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Send } from 'lucide-react';

interface GuessPanelProps {
  category: 'hero' | 'heroine' | 'movie';
  onSubmit: (category: 'hero' | 'heroine' | 'movie', guess: string) => void;
  disabled?: boolean;
}

const labels: Record<string, string> = {
  hero: 'Hero',
  heroine: 'Heroine',
  movie: 'Movie',
};

export function GuessPanel({ category, onSubmit, disabled }: GuessPanelProps) {
  const [guess, setGuess] = useState('');

  const handleSubmit = () => {
    if (!guess.trim()) return;
    onSubmit(category, guess.trim());
    setGuess('');
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
  };

  return (
    <div className="glass rounded-xl p-3">
      <p className="text-sm text-gray-400 mb-2">Guess {labels[category]}:</p>
      <div className="flex gap-2">
        <Input
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Enter ${labels[category].toLowerCase()} name...`}
          disabled={disabled}
          className="flex-1"
        />
        <Button onClick={handleSubmit} disabled={disabled || !guess.trim()} size="sm">
          <Send size={16} />
        </Button>
      </div>
    </div>
  );
}
