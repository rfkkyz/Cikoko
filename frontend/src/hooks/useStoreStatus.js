import { useEffect, useMemo, useState } from 'react';
import { FALLBACK_SETTINGS } from '../data/fallbackData';
import { fetchSettings } from '../services/api';
import { evaluateStoreStatus } from '../utils/storeStatus';

export function useStoreStatus() {
  const [settings, setSettings] = useState(FALLBACK_SETTINGS);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let active = true;
    const loadSettings = () => {
      fetchSettings()
        .then((data) => {
          if (active && data) setSettings(data);
        })
        .catch(() => {});
    };

    loadSettings();
    const tickId = window.setInterval(() => {
      setNow(new Date());
    }, 30000);
    const settingsPollId = window.setInterval(loadSettings, 30000);

    return () => {
      active = false;
      window.clearInterval(tickId);
      window.clearInterval(settingsPollId);
    };
  }, []);

  return useMemo(() => evaluateStoreStatus(settings, now), [settings, now]);
}
