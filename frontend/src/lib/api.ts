import {
  AuthResponse,
  User,
  LeaderboardEntry,
  IndustryInfo,
  MovieSuggestion,
  ActorSuggestion,
  MovieDetails,
  SinglePlayerStartResponse,
  SinglePlayerGuessResponse,
  MaskedAnswers,
  PublicRoomEntry,
  MatchHistoryEntry,
  DailyChallengeResponse,
  DailyGuessResponse,
} from '../types';

const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const API_URL = BASE_URL ? `${BASE_URL}/api` : '/api';

type NetworkListener = (state: { waking: boolean; offline: boolean }) => void;
const listeners = new Set<NetworkListener>();
let activeSlowRequests = 0;

function notifyNetwork(offline: boolean) {
  const waking = activeSlowRequests > 0;
  listeners.forEach((fn) => fn({ waking, offline }));
}

export function subscribeNetworkState(fn: NetworkListener): () => void {
  listeners.add(fn);
  fn({ waking: activeSlowRequests > 0, offline: typeof navigator !== 'undefined' ? !navigator.onLine : false });
  return () => {
    listeners.delete(fn);
  };
}

export function warmUpServer(): void {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  fetch(`${API_URL}/health`, { method: 'GET' }).catch(() => {
    // Silent warm-up ping
  });
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    notifyNetwork(true);
    throw new Error('You are offline. Please check your internet connection.');
  }

  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let slowMarked = false;
  const slowTimer = setTimeout(() => {
    slowMarked = true;
    activeSlowRequests += 1;
    notifyNetwork(false);
  }, 3500);

  const maxAttempts = 2;
  try {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await fetchWithTimeout(
          `${API_URL}${endpoint}`,
          { ...options, headers: { ...headers, ...options?.headers } },
          40000
        );

        // Retry transient gateway / cold-start errors once
        if ([502, 503, 504].includes(res.status) && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }

        const text = await res.text();
        let data: Record<string, unknown> = {};
        if (text) {
          try {
            data = JSON.parse(text) as Record<string, unknown>;
          } catch {
            throw new Error(
              res.ok
                ? 'Invalid response from server'
                : `Server unavailable (HTTP ${res.status}). Please try again in a moment.`
            );
          }
        } else if (!res.ok) {
          throw new Error(`Server unavailable (HTTP ${res.status}). Please try again in a moment.`);
        }

        if (!res.ok) {
          throw new Error((data.message as string) || 'Request failed');
        }

        return data as T;
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          if (attempt < maxAttempts) continue;
          throw new Error('Server took too long to respond. Please try again.');
        }

        if (err instanceof TypeError && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }

        if (err instanceof TypeError) {
          throw new Error('Network error — unable to reach the server. Check your connection.');
        }

        throw err;
      }
    }
    throw new Error('Request failed');
  } finally {
    clearTimeout(slowTimer);
    if (slowMarked) {
      activeSlowRequests = Math.max(0, activeSlowRequests - 1);
      notifyNetwork(typeof navigator !== 'undefined' ? !navigator.onLine : false);
    }
  }
}

export const api = {
  auth: {
    signup: (data: { username: string; password: string }) =>
      request<AuthResponse>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    login: (data: { username: string; password: string }) =>
      request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    checkUsername: (username: string) =>
      request<{ available: boolean; message?: string }>(
        `/auth/check-username?username=${encodeURIComponent(username)}`
      ),
    me: () => request<{ user: User }>('/auth/me'),
  },
  profile: {
    get: () => request<{ user: User }>('/profile'),
    update: (data: Partial<User>) =>
      request<{ user: User }>('/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    history: () => request<{ history: MatchHistoryEntry[] }>('/profile/history'),
  },
  leaderboard: {
    get: () => request<{ leaderboard: LeaderboardEntry[] }>('/leaderboard'),
  },
  rooms: {
    get: (code: string) => request<{ room: unknown }>(`/rooms/${code}`),
    public: () => request<{ rooms: PublicRoomEntry[] }>('/rooms/public'),
  },
  daily: {
    get: () => request<DailyChallengeResponse>('/daily'),
    guess: (data: { guess: string; category?: 'hero' | 'heroine' | 'movie' }) =>
      request<DailyGuessResponse>('/daily/guess', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    hint: (category?: 'hero' | 'heroine' | 'movie') =>
      request<{
        category: 'hero' | 'heroine' | 'movie';
        maskedAnswers: MaskedAnswers;
        hintsUsed: number;
        maxHints: number;
        score: number;
      }>('/daily/hint', {
        method: 'POST',
        body: JSON.stringify({ category }),
      }),
    timeout: () =>
      request<{ finished: boolean; won: boolean; score: number; answers: MaskedAnswers }>(
        '/daily/timeout',
        { method: 'POST' }
      ),
  },
  movies: {
    industries: () => request<{ industries: IndustryInfo[] }>('/movies/industries'),
    actors: (q: string = '', industry: string = 'all') =>
      request<{ actors: ActorSuggestion[] }>(
        `/movies/actors?q=${encodeURIComponent(q)}&industry=${encodeURIComponent(industry)}`
      ),
    search: (q: string, industry: string = 'all', actor: string = '') =>
      request<{ suggestions: MovieSuggestion[] }>(
        `/movies/search?q=${encodeURIComponent(q)}&industry=${encodeURIComponent(industry)}${
          actor ? `&actor=${encodeURIComponent(actor)}` : ''
        }`
      ),
    details: (id: string) =>
      request<{ movie: MovieDetails }>(`/movies/${encodeURIComponent(id)}/details`),
  },
  singlePlayer: {
    start: (data: { industry: string; timeLimit?: number; actor?: string }) =>
      request<SinglePlayerStartResponse>('/single-player/start', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    guess: (
      sessionId: string,
      data: { guess: string; category?: 'hero' | 'heroine' | 'movie' }
    ) =>
      request<SinglePlayerGuessResponse>(`/single-player/${sessionId}/guess`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    timeout: (sessionId: string) =>
      request<{ status: 'WON' | 'LOST'; score: number; answers: MaskedAnswers }>(
        `/single-player/${sessionId}/timeout`,
        { method: 'POST' }
      ),
    hint: (sessionId: string, category?: 'hero' | 'heroine' | 'movie') =>
      request<{
        category: 'hero' | 'heroine' | 'movie';
        maskedAnswers: MaskedAnswers;
        hintsUsed: number;
        maxHints: number;
        score: number;
      }>(`/single-player/${sessionId}/hint`, {
        method: 'POST',
        body: JSON.stringify({ category }),
      }),
  },
};
