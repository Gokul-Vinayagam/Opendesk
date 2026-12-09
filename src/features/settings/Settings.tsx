import { useEffect, useState } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { usePreferences, type Accent, type Theme } from '../../lib/store';
const themes: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'amoled', label: 'AMOLED' },
  { value: 'contrast', label: 'High contrast' },
];
const accents: { value: Accent; label: string; hex: string }[] = [
  { value: 'forest', label: 'Forest', hex: '#254d41' },
  { value: 'blue', label: 'Blue', hex: '#315da8' },
  { value: 'violet', label: 'Violet', hex: '#7150a0' },
  { value: 'coral', label: 'Coral', hex: '#af5747' },
  { value: 'amber', label: 'Amber', hex: '#936419' },
  { value: 'teal', label: 'Teal', hex: '#167982' },
];
export default function Settings() {
  const { theme, accent, setTheme, setAccent } = usePreferences();
  const [storage, setStorage] = useState<{ usage: number; quota: number }>();
  useEffect(() => {
    if (!navigator.storage?.estimate) return;
    void navigator.storage
      .estimate()
      .then(({ usage, quota }) => {
        if (usage !== undefined && quota !== undefined) setStorage({ usage, quota });
      })
      .catch(() => {
        /* Browser storage estimates may be unavailable. */
      });
  }, []);
  const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  const ratio = storage?.quota ? storage.usage / storage.quota : 0;
  return (
    <div className="content settings-page">
      <div className="welcome-eyebrow">
        <span className="eyebrow-line" /> MAKE IT YOURS
      </div>
      <h1>Settings</h1>
      <p className="settings-intro">
        A workspace that feels like yours. These preferences stay on this device.
      </p>
      <section className="settings-card">
        <div>
          <h2>Appearance</h2>
          <p>Choose the look that works for you.</p>
        </div>
        <div className="theme-options" role="group" aria-label="Color theme">
          {themes.map((option) => (
            <button
              key={option.value}
              className={`theme-option ${theme === option.value ? 'selected' : ''}`}
              onClick={() => setTheme(option.value)}
              aria-pressed={theme === option.value}
            >
              <span className={`theme-preview ${option.value}`}>
                <span />
              </span>
              {option.label}
              {theme === option.value && <Check size={16} />}
            </button>
          ))}
        </div>
        <h3>Accent color</h3>
        <div className="accent-options" role="group" aria-label="Accent color">
          {accents.map((option) => (
            <button
              key={option.value}
              className={`accent-choice ${accent === option.value ? 'selected' : ''}`}
              style={{ '--swatch': option.hex } as React.CSSProperties}
              onClick={() => setAccent(option.value)}
              title={option.label}
              aria-label={option.label}
              aria-pressed={accent === option.value}
            >
              {accent === option.value && <Check size={16} />}
            </button>
          ))}
        </div>
      </section>
      <section className="settings-card storage-card">
        <div>
          <h2>Your data, your device</h2>
          <p>
            OpenDesk stores your files and preferences in this browser. Download copies of important
            files to keep a backup.
          </p>
          {storage ? (
            <div className="storage-meter">
              <p>
                {megabytes(storage.usage)} used of approximately {megabytes(storage.quota)}{' '}
                available
              </p>
              <progress
                aria-label="Browser storage used"
                value={storage.usage}
                max={storage.quota || 1}
              />
              {ratio > 0.8 && (
                <p className="storage-warning" role="alert">
                  Storage is over 80% full. Download backups and free space on this device.
                </p>
              )}
            </div>
          ) : (
            <p>Storage estimate is unavailable in this browser.</p>
          )}
        </div>
        <ShieldCheck size={29} />
      </section>
    </div>
  );
}
