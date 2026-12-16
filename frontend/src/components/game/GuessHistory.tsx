import { Guess } from '../../types';
import { Check, X } from 'lucide-react';
import clsx from 'clsx';

interface GuessHistoryProps {
  guesses: Guess[];
  currentUserId?: string;
}

const categoryLabels: Record<string, string> = {
  hero: 'Hero',
  heroine: 'Heroine',
  movie: 'Movie',
  any: 'Guess',
};

export function GuessHistory({ guesses }: GuessHistoryProps) {
  if (guesses.length === 0) {
    return (
      <div className="glass rounded-xl p-4">
        <h3 className="font-semibold mb-2">Guess History</h3>
        <p className="text-sm text-gray-500 italic">No guesses yet</p>
      </div>
    );
  }

  return (
    <div className="glass rounded-xl p-4">
      <h3 className="font-semibold mb-2">Guess History</h3>
      <div className="space-y-1.5 max-h-40 overflow-y-auto">
        {[...guesses].reverse().map((g, i) => (
          <div
            key={i}
            className={clsx(
              'flex items-center gap-2 text-sm p-1.5 rounded-lg animate-fade-in',
              g.correct ? 'bg-duel-success/10' : 'bg-red-500/5'
            )}
          >
            {g.correct ? (
              <Check size={14} className="text-duel-success shrink-0" />
            ) : (
              <X size={14} className="text-duel-danger shrink-0" />
            )}
            <span className="text-gray-400 text-xs">{categoryLabels[g.category]}:</span>
            <span className={g.correct ? 'text-duel-success' : 'text-red-400'}>
              {g.guess}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
