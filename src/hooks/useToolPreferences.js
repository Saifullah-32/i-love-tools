import { useState, useEffect, useCallback } from 'react';

const FAVORITES_KEY = 'ilovetools_favorites_v1';
const RECENT_KEY = 'ilovetools_recent_v1';
const SYNC_EVENT = 'ilovetools:preferences-changed';
const MAX_RECENT = 8;

function readStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

export function useToolPreferences() {
  const [favorites, setFavorites] = useState(() => readStorage(FAVORITES_KEY));
  const [recent, setRecent] = useState(() => readStorage(RECENT_KEY));

  useEffect(() => {
    const sync = () => {
      setFavorites(readStorage(FAVORITES_KEY));
      setRecent(readStorage(RECENT_KEY));
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleFavorite = useCallback((toolId) => {
    if (!toolId) return;
    const current = readStorage(FAVORITES_KEY);
    const exists = current.includes(toolId);
    const next = exists ? current.filter((id) => id !== toolId) : [toolId, ...current];
    writeStorage(FAVORITES_KEY, next);
    setFavorites(next);
  }, []);

  const isFavorite = useCallback(
    (toolId) => favorites.includes(toolId),
    [favorites]
  );

  const recordRecent = useCallback((toolId) => {
    if (!toolId) return;
    const current = readStorage(RECENT_KEY);
    const next = [toolId, ...current.filter((id) => id !== toolId)].slice(0, MAX_RECENT);
    writeStorage(RECENT_KEY, next);
    setRecent(next);
  }, []);

  const clearRecent = useCallback(() => {
    writeStorage(RECENT_KEY, []);
    setRecent([]);
  }, []);

  return {
    favorites,
    recent,
    toggleFavorite,
    isFavorite,
    recordRecent,
    clearRecent,
  };
}