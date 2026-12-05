import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { FALLBACK_SETTINGS } from '../data/fallbackData';
import { fetchSettings } from '../services/api';
import { evaluateStoreStatus } from '../utils/storeStatus';

const SettingsContext = createContext(null);

function normalizeSettings(raw) {
  const merged = { ...FALLBACK_SETTINGS, ...(raw || {}) };
  if (merged.instagram && !merged.instagram_url) {
    const handle = String(merged.instagram).replace(/^@/, '').trim();
    if (handle) {
      merged.instagram_url = `https://instagram.com/${handle}`;
    }
  } else if (merged.instagram) {
    const handle = String(merged.instagram).replace(/^@/, '').trim();
    if (handle && !String(merged.instagram).startsWith('http')) {
      merged.instagram_url = `https://instagram.com/${handle}`;
    }
  }
  return merged;
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => normalizeSettings(FALLBACK_SETTINGS));
  const [now, setNow] = useState(() => new Date());

  const refreshSettings = useCallback(async () => {
    try {
      const data = await fetchSettings();
      if (data) {
        setSettings(normalizeSettings(data));
      }
    } catch {
      // keep existing settings
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = () => {
      fetchSettings()
        .then((data) => {
          if (active && data) {
            setSettings(normalizeSettings(data));
          }
        })
        .catch(() => {});
    };

    load();
    const tickId = window.setInterval(() => setNow(new Date()), 30000);
    const pollId = window.setInterval(load, 30000);

    return () => {
      active = false;
      window.clearInterval(tickId);
      window.clearInterval(pollId);
    };
  }, []);

  const storeStatus = useMemo(() => evaluateStoreStatus(settings, now), [settings, now]);

  const value = useMemo(
    () => ({
      settings,
      storeStatus,
      refreshSettings,
    }),
    [settings, storeStatus, refreshSettings]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    const fallback = normalizeSettings(FALLBACK_SETTINGS);
    return {
      settings: fallback,
      storeStatus: evaluateStoreStatus(fallback, new Date()),
      refreshSettings: async () => {},
    };
  }
  return ctx;
}
