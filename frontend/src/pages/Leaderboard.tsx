import { useState, useEffect } from 'react';
import { PageLayout } from '../components/layout/PageLayout';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { api } from '../lib/api';
import { LeaderboardEntry } from '../types';
import { Trophy, Medal, TrendingUp, Clock } from 'lucide-react';
import clsx from 'clsx';

export function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.leaderboard.get()
      .then((data) => setEntries(data.leaderboard))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy size={20} className="text-duel-gold" />;
    if (rank === 2) return <Medal size={20} className="text-gray-300" />;
    if (rank === 3) return <Medal size={20} className="text-amber-600" />;
    return <span className="text-gray-500 font-mono text-sm w-5 text-center">{rank}</span>;
  };

  const getRankBg = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-duel-gold/10 to-transparent';
    if (rank === 2) return 'bg-gradient-to-r from-gray-300/5 to-transparent';
    if (rank === 3) return 'bg-gradient-to-r from-amber-600/10 to-transparent';
    return '';
  };

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Trophy size={28} className="text-duel-gold" />
          <h1 className="text-2xl font-bold">Leaderboard</h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-duel-purple" />
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => (
              <div
                key={entry.rank}
                className={clsx(
                  'glass rounded-xl p-4 flex items-center gap-4 transition-all hover:border-duel-purple/30',
                  getRankBg(entry.rank)
                )}
              >
                <div className="w-8 flex justify-center">
                  {getRankIcon(entry.rank)}
                </div>

                <Avatar username={entry.username} src={entry.avatar} size="md" />

                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{entry.username}</p>
                  <p className="text-xs text-gray-500">
                    {entry.wins} wins · {entry.gamesPlayed} games
                  </p>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <p className="text-xs text-gray-500">Accuracy</p>
                    <p className="font-bold text-duel-success">{entry.accuracy}%</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500">Fastest Win</p>
                    <p className="font-bold text-duel-accent">
                      {entry.fastestWin ? `${entry.fastestWin}s` : '--'}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {entries.length === 0 && (
              <div className="text-center py-20 text-gray-500">
                <TrendingUp size={48} className="mx-auto mb-4 opacity-50" />
                <p className="text-lg">No players yet</p>
                <p className="text-sm">Play some games to appear on the leaderboard!</p>
              </div>
            )}
          </div>
        )}
      </div>
    </PageLayout>
  );
}
