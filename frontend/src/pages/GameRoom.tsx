import { useState, useEffect, useCallback, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGame } from '../hooks/useGame';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useTimer } from '../hooks/useTimer';
import { sounds } from '../lib/sound';
import { MaskedAnswer } from '../components/game/MaskedAnswer';
import { GuessPanel } from '../components/game/GuessPanel';
import { GuessHistory } from '../components/game/GuessHistory';
import { HintPanel } from '../components/game/HintPanel';
import { MovieSearchPicker } from '../components/game/MovieSearchPicker';
import { PosterImage } from '../components/game/PosterImage';
import { ChatBox } from '../components/chat/ChatBox';
import { VoiceControls } from '../components/voice/VoiceControls';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Crown, Home, RefreshCw, Clock, Users, Zap, Loader2, WifiOff } from 'lucide-react';

export function GameRoom() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const { user } = useAuth();
  const { connectionStatus, isOnline } = useSocket();
  const navigate = useNavigate();
  const {
    game,
    joinRoom,
    submitGuess,
    setRoundMovie,
    sendHint,
    revealLetterHint,
    pressBuzzer,
    submitBuzzerAnswer,
    requestRematch,
    leaveRoom,
    handleTimeout,
  } = useGame();

  const [nextMovie, setNextMovie] = useState('');
  const [nextHero, setNextHero] = useState('');
  const [nextHeroine, setNextHeroine] = useState('');

  const [buzzHero, setBuzzHero] = useState('');
  const [buzzHeroine, setBuzzHeroine] = useState('');
  const [buzzMovie, setBuzzMovie] = useState('');

  const isSetter = game.setterId === user?.id;
  const isGuesser = game.guesserId === user?.id;
  const isPlaying = game.status === 'playing';
  const isChoosing = game.status === 'choosing';
  const isBuzzer = game.status === 'buzzer';
  const isWaiting = game.status === 'waiting';
  const isFinished = game.status === 'finished';

  const onTimeExpire = useCallback(() => {
    if (game.players[0]?.id === user?.id) {
      handleTimeout();
    }
  }, [game.players, user?.id, handleTimeout]);

  const timerActive = isPlaying || isBuzzer;
  const { time, formattedTime, reset } = useTimer(game.timer, onTimeExpire, timerActive);

  useEffect(() => {
    if (timerActive && time > 0 && time <= 10) {
      sounds.tick();
    }
  }, [time, timerActive]);

  useEffect(() => {
    if (roomCode && (game.status === 'idle' || game.roomCode !== roomCode.toUpperCase())) {
      joinRoom(roomCode);
    }
  }, [roomCode, game.status, game.roomCode, joinRoom]);

  useEffect(() => {
    reset();
  }, [game.status, game.currentRound, game.maskedAnswers?.movie, reset]);

  useEffect(() => {
    if (isChoosing) {
      setNextMovie('');
      setNextHero('');
      setNextHeroine('');
    }
  }, [isChoosing, game.currentRound]);

  useEffect(() => {
    if (isBuzzer) {
      setBuzzHero('');
      setBuzzHeroine('');
      setBuzzMovie('');
    }
  }, [isBuzzer, game.maskedAnswers?.movie]);

  const handleNextMovieSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nextMovie.trim() || !nextHero.trim() || !nextHeroine.trim()) return;
    setRoundMovie(nextHero.trim(), nextHeroine.trim(), nextMovie.trim());
  };

  const handleBuzzerSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!buzzHero.trim() || !buzzHeroine.trim() || !buzzMovie.trim()) return;
    submitBuzzerAnswer(buzzHero.trim(), buzzHeroine.trim(), buzzMovie.trim());
  };

  const handleNewGame = () => {
    leaveRoom();
    navigate('/create-room');
  };

  const handleLeave = () => {
    leaveRoom();
    navigate('/dashboard');
  };

  const solvedCategories = new Set<'hero' | 'heroine' | 'movie'>(
    game.guesses
      .filter((g) => g.correct && g.category !== 'any')
      .map((g) => g.category as 'hero' | 'heroine' | 'movie')
  );

  const getTimerColor = () => {
    if (time > 60) return 'text-duel-success';
    if (time > 30) return 'text-duel-gold';
    return 'text-duel-danger';
  };

  const myAttemptedBuzzer = user?.id
    ? game.buzzer.attemptedPlayerIds.includes(user.id)
    : false;
  const buzzerLockedByMe = game.buzzer.activePlayerId === user?.id;
  const buzzerLockedByOther =
    Boolean(game.buzzer.activePlayerId) && game.buzzer.activePlayerId !== user?.id;
  const iRequestedRematch = user?.id ? game.rematchRequestedIds.includes(user.id) : false;

  return (
    <div className="min-h-screen bg-duel-black">
      <div className="h-1 film-strip opacity-70" />
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h1 className="text-base sm:text-lg font-extrabold gradient-text">Movie Duel</h1>
            {roomCode && (
              <span className="mono text-xs sm:text-sm glass px-2.5 py-1 rounded-lg text-duel-purple-light">
                #{roomCode}
              </span>
            )}
            <span className="text-[11px] sm:text-xs px-2 py-1 rounded-lg bg-duel-dark border border-duel-border text-gray-300 uppercase">
              {game.industry}
            </span>
            <span className="text-[11px] sm:text-xs px-2.5 py-1 rounded-lg bg-duel-purple/20 text-duel-purple-light font-semibold">
              {isBuzzer
                ? 'TIE-BREAKER BUZZER'
                : `Round ${game.currentRound} / ${game.maxRounds}`}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {timerActive && (
              <div className={`flex items-center gap-1.5 glass rounded-lg px-3 py-1.5 ${getTimerColor()}`}>
                <Clock size={16} />
                <span className="mono font-bold text-base sm:text-lg">{formattedTime}</span>
              </div>
            )}

            <Button onClick={handleLeave} variant="ghost" size="sm">
              Leave
            </Button>
          </div>
        </div>

        {/* Players & Live Scoreboard */}
        <div className="flex flex-wrap items-center gap-3 mb-4 glass rounded-xl p-3">
          <Users size={16} className="text-gray-400 shrink-0" />
          {game.players.map((player) => (
            <div
              key={player.id}
              className="flex items-center gap-2 bg-duel-dark/70 px-3 py-1.5 rounded-lg border border-duel-border"
            >
              <Avatar username={player.username} src={player.avatar} size="sm" />
              <span className="text-sm font-medium">{player.username}</span>
              {!isBuzzer && (
                <>
                  {player.id === game.setterId && <Crown size={14} className="text-duel-gold" />}
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded ${
                      player.id === game.setterId
                        ? 'bg-duel-purple/20 text-duel-purple-light'
                        : 'bg-duel-accent/20 text-duel-accent'
                    }`}
                  >
                    {player.id === game.setterId ? 'chooser' : 'guesser'}
                  </span>
                </>
              )}
              <span className="mono text-sm font-bold text-duel-gold ml-1">
                {game.scores[player.id] ?? 0} pts
              </span>
            </div>
          ))}
          {isWaiting && (
            <div className="flex items-center gap-2 text-gray-500">
              <div className="w-8 h-8 rounded-full bg-duel-dark border-2 border-dashed border-duel-border flex items-center justify-center">
                <span className="text-xs">?</span>
              </div>
              <span className="text-sm">Waiting for opponent...</span>
            </div>
          )}
        </div>

        {(!isOnline || connectionStatus !== 'connected') && (
          <div className="bg-amber-500/15 border border-amber-500/40 rounded-xl p-3 text-sm text-amber-300 mb-4 flex items-center gap-2">
            <WifiOff size={16} />
            <span>
              {!isOnline
                ? 'You are offline. Reconnecting automatically when internet returns...'
                : 'Reconnecting to live game room...'}
            </span>
          </div>
        )}

        {game.offlinePlayerIds.length > 0 && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3 text-sm text-yellow-300 mb-4 flex items-center gap-2">
            <Loader2 size={16} className="animate-spin" />
            <span>Opponent lost connection — waiting for them to reconnect...</span>
          </div>
        )}

        {game.error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-sm text-red-400 mb-4">
            {game.error}
          </div>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left Column - Game Board */}
          <div className="lg:col-span-2 space-y-4">
            {isChoosing && (
              <Card>
                {game.previousRoundAnswers && (
                  <div className="bg-duel-dark rounded-xl p-3 mb-5 border border-duel-border flex items-center gap-3">
                    {game.previousRoundAnswers.posterUrl && (
                      <PosterImage
                        src={game.previousRoundAnswers.posterUrl}
                        alt={game.previousRoundAnswers.movie}
                        className="w-12 h-16 rounded-lg border border-duel-border"
                        iconSize={16}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-400 mb-2">Previous Round Answers:</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                        <div>
                          <span className="text-gray-500">Hero: </span>
                          <span className="text-duel-purple-light font-medium">
                            {game.previousRoundAnswers.hero}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Heroine: </span>
                          <span className="text-duel-purple-light font-medium">
                            {game.previousRoundAnswers.heroine}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Movie: </span>
                          <span className="text-duel-purple-light font-medium">
                            {game.previousRoundAnswers.movie}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {isSetter ? (
                  <form onSubmit={handleNextMovieSubmit} className="space-y-4">
                    <div>
                      <h2 className="text-xl font-bold">
                        Your Turn! Choose Movie for Round {game.currentRound}
                      </h2>
                      <p className="text-sm text-gray-400">
                        Search online to pick a movie and auto-fill Hero &amp; Heroine
                      </p>
                    </div>

                    <MovieSearchPicker
                      industry={game.industry}
                      lockIndustry
                      movie={nextMovie}
                      hero={nextHero}
                      heroine={nextHeroine}
                      onChange={({ movie: m, hero: h, heroine: he }) => {
                        setNextMovie(m);
                        setNextHero(h);
                        setNextHeroine(he);
                      }}
                    />

                    <Button type="submit" className="w-full" size="lg">
                      Start Round {game.currentRound}
                    </Button>
                  </form>
                ) : (
                  <div className="text-center py-10">
                    <Loader2 size={36} className="text-duel-purple-light animate-spin mx-auto mb-3" />
                    <h2 className="text-xl font-bold mb-1">
                      Round {game.currentRound} Coming Up
                    </h2>
                    <p className="text-gray-400 text-sm">
                      Waiting for your opponent to choose a movie...
                    </p>
                  </div>
                )}
              </Card>
            )}

            {isBuzzer && (
              <div className="space-y-4">
                <Card className="border border-duel-gold/40">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-duel-gold/20 flex items-center justify-center shrink-0">
                      <Zap size={20} className="text-duel-gold" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-duel-gold">
                        Tie-Breaker Buzzer Round!
                      </h2>
                      <p className="text-xs text-gray-400">
                        First to buzz &amp; answer all 3 correctly gets +1 pt. Wrong answer loses 1 pt!
                      </p>
                    </div>
                  </div>

                  {game.buzzer.lastMessage && (
                    <div className="bg-duel-dark rounded-lg px-3 py-2 text-sm text-duel-accent mb-4">
                      {game.buzzer.lastMessage}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                    <MaskedAnswer label="Hero" value={game.maskedAnswers?.hero || ''} />
                    <MaskedAnswer label="Heroine" value={game.maskedAnswers?.heroine || ''} />
                    <MaskedAnswer label="Movie" value={game.maskedAnswers?.movie || ''} />
                  </div>

                  {!game.buzzer.activePlayerId && (
                    <Button
                      onClick={pressBuzzer}
                      disabled={myAttemptedBuzzer}
                      className="w-full bg-gradient-to-r from-duel-gold to-orange-500 text-black font-extrabold text-lg py-4"
                      size="lg"
                    >
                      <Zap size={20} className="mr-2" />
                      {myAttemptedBuzzer ? 'Already Attempted' : 'BUZZ IN!'}
                    </Button>
                  )}

                  {buzzerLockedByOther && (
                    <div className="text-center py-4 text-duel-gold font-semibold">
                      {game.buzzer.activeUsername || 'Opponent'} hit the buzzer! Waiting for their answer...
                    </div>
                  )}

                  {buzzerLockedByMe && (
                    <form onSubmit={handleBuzzerSubmit} className="space-y-3 mt-4 pt-4 border-t border-duel-border">
                      <p className="text-sm font-semibold text-duel-success">
                        You buzzed first! Enter all 3 answers:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Input
                          label="Hero"
                          value={buzzHero}
                          onChange={(e) => setBuzzHero(e.target.value)}
                          placeholder="Hero name"
                          required
                        />
                        <Input
                          label="Heroine"
                          value={buzzHeroine}
                          onChange={(e) => setBuzzHeroine(e.target.value)}
                          placeholder="Heroine name"
                          required
                        />
                        <Input
                          label="Movie"
                          value={buzzMovie}
                          onChange={(e) => setBuzzMovie(e.target.value)}
                          placeholder="Movie name"
                          required
                        />
                      </div>
                      <Button type="submit" className="w-full" size="lg">
                        Submit Buzzer Answer
                      </Button>
                    </form>
                  )}
                </Card>

                <HintPanel hints={game.hints} onSendHint={sendHint} isHost={false} />
              </div>
            )}

            {(isPlaying || isWaiting) && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <MaskedAnswer
                    label="Hero"
                    value={game.maskedAnswers?.hero || ''}
                    revealed={solvedCategories.has('hero')}
                  />
                  <MaskedAnswer
                    label="Heroine"
                    value={game.maskedAnswers?.heroine || ''}
                    revealed={solvedCategories.has('heroine')}
                  />
                  <MaskedAnswer
                    label="Movie"
                    value={game.maskedAnswers?.movie || ''}
                    revealed={solvedCategories.has('movie')}
                  />
                </div>

                {isGuesser && isPlaying && (
                  <GuessPanel
                    onSubmit={(g) => submitGuess(g)}
                    solvedCategories={solvedCategories}
                  />
                )}

                {isPlaying && (
                  <HintPanel
                    hints={game.hints}
                    onSendHint={sendHint}
                    onRevealLetter={revealLetterHint}
                    solvedCategories={solvedCategories}
                    isHost={isSetter}
                  />
                )}

                {game.guesses.length > 0 && (
                  <GuessHistory guesses={game.guesses} currentUserId={user?.id} />
                )}
              </>
            )}
          </div>

          {/* Right Column - Voice (Optional) & Live Text Chat */}
          <div className="space-y-4">
            {roomCode && (isPlaying || isChoosing || isBuzzer) && (
              <VoiceControls roomCode={roomCode} />
            )}

            {roomCode && (
              <div className="h-[380px] sm:h-[430px]">
                <ChatBox roomCode={roomCode} />
              </div>
            )}
          </div>
        </div>

        {/* Game Over Modal */}
        {isFinished && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <Card className="max-w-md w-full text-center animate-bounce-in">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-duel-gold to-yellow-500 flex items-center justify-center mx-auto mb-4">
                <Crown size={40} className="text-white" />
              </div>

              <h2 className="text-3xl font-bold mb-2">
                {game.winner === user?.id
                  ? 'You Won!'
                  : game.winner
                  ? 'Match Over!'
                  : 'Game Ended'}
              </h2>

              <p className="text-gray-400 mb-5">
                {game.winner === user?.id
                  ? 'Amazing cinema mastery!'
                  : game.winner
                  ? 'Your opponent took the crown!'
                  : 'Match ended.'}
              </p>

              <div className="space-y-2 mb-5">
                {game.players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between glass rounded-xl px-4 py-2.5"
                  >
                    <span className="font-medium">{p.username}</span>
                    <span className="mono font-bold text-duel-gold">
                      {game.scores[p.id] ?? 0} pts
                    </span>
                  </div>
                ))}
              </div>

              {game.revealedAnswers && (
                <div className="flex flex-col sm:flex-row gap-4 items-center mb-6 text-left">
                  {game.revealedAnswers.posterUrl && (
                    <PosterImage
                      src={game.revealedAnswers.posterUrl}
                      alt={game.revealedAnswers.movie}
                      className="w-24 h-36 rounded-xl shadow-lg border border-duel-border"
                      iconSize={24}
                    />
                  )}
                  <div className="flex-1 w-full space-y-2">
                    <p className="text-xs text-gray-400 uppercase tracking-wider">Final Question</p>
                    {[
                      { label: 'Hero', value: game.revealedAnswers.hero },
                      { label: 'Heroine', value: game.revealedAnswers.heroine },
                      { label: 'Movie', value: game.revealedAnswers.movie },
                    ].map((item) => (
                      <div key={item.label} className="flex justify-between glass rounded-lg px-3 py-2">
                        <span className="text-gray-400">{item.label}:</span>
                        <span className="text-duel-purple-light font-medium mono">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {game.players.length === 2 && !game.error && (
                  <Button
                    onClick={requestRematch}
                    disabled={iRequestedRematch}
                    className="w-full"
                    size="lg"
                  >
                    <RefreshCw size={16} className="mr-2" />
                    {iRequestedRematch
                      ? 'Waiting for opponent to accept rematch...'
                      : game.rematchRequestedIds.length > 0
                      ? 'Opponent wants a Rematch! Click to Accept'
                      : 'Instant Rematch'}
                  </Button>
                )}

                <div className="flex gap-3">
                  <Button onClick={handleNewGame} variant="secondary" className="flex-1">
                    New Room
                  </Button>
                  <Button onClick={handleLeave} variant="ghost" className="flex-1">
                    <Home size={16} className="mr-2" />
                    Home
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
