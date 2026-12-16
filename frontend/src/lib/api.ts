import {
  AuthResponse,
  User,
  LeaderboardEntry,
  IndustryInfo,
  MovieSuggestion,
  MovieDetails,
  SinglePlayerStartResponse,
  SinglePlayerGuessResponse,
  MaskedAnswers,
} from '../types';

const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const API_URL = BASE_URL ? `${BASE_URL}/api` : '/api';

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: { ...headers, ...options?.headers },
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(
        res.ok
          ? 'Invalid response from server'
          : `Server unavailable (HTTP ${res.status}). Make sure the backend is running.`
      );
    }
  } else if (!res.ok) {
    throw new Error(`Server unavailable (HTTP ${res.status}). Make sure the backend is running.`);
  }

  if (!res.ok) {
    throw new Error((data.message as string) || 'Request failed');
  }

  return data as T;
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
    me: () => request<{ user: User }>('/auth/me'),
  },
  profile: {
    get: () => request<{ user: User }>('/profile'),
    update: (data: Partial<User>) =>
      request<{ user: User }>('/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  },
  leaderboard: {
    get: () => request<{ leaderboard: LeaderboardEntry[] }>('/leaderboard'),
  },
  rooms: {
    get: (code: string) => request<{ room: unknown }>(`/rooms/${code}`),
  },
  movies: {
    industries: () => request<{ industries: IndustryInfo[] }>('/movies/industries'),
    search: (q: string, industry: string = 'all') =>
      request<{ suggestions: MovieSuggestion[] }>(
        `/movies/search?q=${encodeURIComponent(q)}&industry=${encodeURIComponent(industry)}`
      ),
    details: (id: string) =>
      request<{ movie: MovieDetails }>(`/movies/${encodeURIComponent(id)}/details`),
  },
  singlePlayer: {
    start: (data: { industry: string; timeLimit?: number }) =>
      request<SinglePlayerStartResponse>('/single-player/start', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    guess: (
      sessionId: string,
      data: { category: 'hero' | 'heroine' | 'movie'; guess: string }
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
