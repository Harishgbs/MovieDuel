import { useState, useEffect, useRef } from 'react';
import { api } from '../../lib/api';
import { IndustryInfo, MovieSuggestion, CastOption } from '../../types';
import { Input } from '../ui/Input';
import { Search, Film, Loader2, Sparkles, Users } from 'lucide-react';

interface MovieSearchPickerProps {
  industry: string;
  onIndustryChange?: (industry: string) => void;
  lockIndustry?: boolean;
  movie: string;
  hero: string;
  heroine: string;
  onChange: (values: { movie: string; hero: string; heroine: string }) => void;
}

const DEFAULT_INDUSTRIES: IndustryInfo[] = [
  { id: 'all', label: 'All Industries', languageCode: null },
  { id: 'hollywood', label: 'Hollywood', languageCode: 'en' },
  { id: 'kollywood', label: 'Kollywood (Tamil)', languageCode: 'ta' },
  { id: 'tollywood', label: 'Tollywood (Telugu)', languageCode: 'te' },
  { id: 'bollywood', label: 'Bollywood (Hindi)', languageCode: 'hi' },
  { id: 'mollywood', label: 'Mollywood (Malayalam)', languageCode: 'ml' },
  { id: 'sandalwood', label: 'Sandalwood (Kannada)', languageCode: 'kn' },
];

export function MovieSearchPicker({
  industry,
  onIndustryChange,
  lockIndustry = false,
  movie,
  hero,
  heroine,
  onChange,
}: MovieSearchPickerProps) {
  const [industries, setIndustries] = useState<IndustryInfo[]>(DEFAULT_INDUSTRIES);
  const [suggestions, setSuggestions] = useState<MovieSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searching, setSearching] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [searchWarning, setSearchWarning] = useState('');
  const [castOptions, setCastOptions] = useState<CastOption[]>([]);
  const skipSearchRef = useRef(false);
  const searchSeqRef = useRef(0);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.movies
      .industries()
      .then((res) => {
        if (res.industries?.length) setIndustries(res.industries);
      })
      .catch(() => {
        // Keep defaults
      });
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }

    const query = movie.trim();
    if (!query) {
      setSuggestions([]);
      setSearchWarning('');
      return;
    }

    const seq = ++searchSeqRef.current;
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchWarning('');
      try {
        const res = await api.movies.search(query, industry);
        if (seq !== searchSeqRef.current) return;
        setSuggestions(res.suggestions || []);
        setShowDropdown(true);
      } catch {
        if (seq !== searchSeqRef.current) return;
        setSuggestions([]);
        setSearchWarning('Online search unavailable right now — you can still enter Movie, Hero & Heroine manually.');
      } finally {
        if (seq === searchSeqRef.current) {
          setSearching(false);
        }
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [movie, industry]);

  const handleSelectSuggestion = async (item: MovieSuggestion) => {
    skipSearchRef.current = true;
    setShowDropdown(false);

    if (item.hero !== undefined && item.heroine !== undefined) {
      setCastOptions([
        { name: item.hero, gender: 'male' },
        { name: item.heroine, gender: 'female' },
      ]);
      onChange({
        movie: item.title,
        hero: item.hero,
        heroine: item.heroine,
      });
      return;
    }

    onChange({ movie: item.title, hero, heroine });
    setLoadingDetails(true);
    try {
      const res = await api.movies.details(item.id);
      if (res.movie) {
        setCastOptions(res.movie.cast || []);
        onChange({
          movie: res.movie.title || item.title,
          hero: res.movie.hero || '',
          heroine: res.movie.heroine || '',
        });
      }
    } catch {
      setCastOptions([]);
    } finally {
      setLoadingDetails(false);
    }
  };

  return (
    <div className="space-y-4">
      {!lockIndustry && onIndustryChange && (
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Movie Type</label>
          <div className="flex flex-wrap gap-2">
            {industries.map((ind) => (
              <button
                key={ind.id}
                type="button"
                onClick={() => onIndustryChange(ind.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  industry === ind.id
                    ? 'bg-duel-purple text-white shadow-md shadow-duel-purple/25'
                    : 'bg-duel-dark border border-duel-border text-gray-400 hover:text-white'
                }`}
              >
                {ind.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div ref={wrapperRef} className="relative">
        <label className="block text-sm font-medium text-gray-300 mb-1.5">
          Movie Name (type to search online)
        </label>
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={movie}
            onFocus={() => {
              if (suggestions.length > 0) setShowDropdown(true);
            }}
            onChange={(e) => onChange({ movie: e.target.value, hero, heroine })}
            placeholder="Type a movie title (e.g. Baahubali, Leo, Inception)..."
            className="w-full pl-10 pr-10 py-2.5 bg-duel-dark border border-duel-border rounded-xl text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-duel-purple/50 focus:border-duel-purple"
            required
          />
          {(searching || loadingDetails) && (
            <Loader2
              size={16}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-duel-purple-light animate-spin"
            />
          )}
        </div>

        {showDropdown && suggestions.length > 0 && (
          <div className="absolute z-30 mt-1.5 w-full bg-duel-card border border-duel-border rounded-xl shadow-2xl max-h-60 overflow-y-auto">
            {suggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSuggestion(item)}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-duel-purple/20 transition-colors border-b border-duel-border/40 last:border-none"
              >
                {item.posterUrl ? (
                  <img
                    src={item.posterUrl}
                    alt={item.title}
                    className="w-8 h-11 object-cover rounded"
                  />
                ) : (
                  <div className="w-8 h-11 rounded bg-duel-dark flex items-center justify-center shrink-0">
                    <Film size={14} className="text-duel-purple-light" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{item.title}</p>
                  <p className="text-xs text-gray-400 truncate">
                    {item.year || 'Movie'} · {item.industry}
                    {item.castPreview ? ` · ${item.castPreview}` : ''}
                  </p>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-duel-purple/20 text-duel-purple-light uppercase">
                  {item.source}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {searchWarning && (
        <p className="text-xs text-amber-400">{searchWarning}</p>
      )}

      {loadingDetails && (
        <p className="flex items-center gap-1.5 text-xs text-duel-accent">
          <Sparkles size={14} />
          Fetching Hero &amp; Heroine online...
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Hero Name"
          value={hero}
          onChange={(e) => onChange({ movie, hero: e.target.value, heroine })}
          placeholder="Auto-filled or enter hero"
          required
        />
        <Input
          label="Heroine Name"
          value={heroine}
          onChange={(e) => onChange({ movie, hero, heroine: e.target.value })}
          placeholder="Auto-filled or enter heroine"
          required
        />
      </div>

      {castOptions.length > 2 && (
        <div className="bg-duel-dark/70 border border-duel-border rounded-xl p-3">
          <p className="text-xs text-gray-400 mb-2 flex items-center gap-1.5">
            <Users size={13} className="text-duel-purple-light" />
            Multi-star cast detected — click to swap Hero / Heroine:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {castOptions.map((c) => (
              <div key={c.name} className="inline-flex items-center gap-1 bg-duel-card border border-duel-border rounded-lg px-2 py-1 text-xs">
                <span className="text-gray-200">{c.name}</span>
                <button
                  type="button"
                  onClick={() => onChange({ movie, hero: c.name, heroine })}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                    hero === c.name
                      ? 'bg-duel-purple text-white'
                      : 'bg-duel-dark text-gray-400 hover:text-white'
                  }`}
                >
                  H
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ movie, hero, heroine: c.name })}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                    heroine === c.name
                      ? 'bg-duel-accent text-black'
                      : 'bg-duel-dark text-gray-400 hover:text-white'
                  }`}
                >
                  Hn
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
