import { useEffect, useRef, useState } from 'react';
export default function PasswordDialog({
  incorrect,
  onSubmit,
  onCancel,
}: {
  incorrect: boolean;
  onSubmit: (password: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  return (
    <div className="dialog-backdrop">
      <div
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="password-title"
        aria-describedby="password-description"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onCancel();
          if (event.key !== 'Tab') return;
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>('input, button:not(:disabled)'),
          );
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <h2 id="password-title">Protected PDF</h2>
        <p id="password-description">Enter the password to view this PDF on your device.</p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (value) onSubmit(value);
          }}
        >
          <label htmlFor="pdf-password">PDF password</label>
          <input
            ref={input}
            id="pdf-password"
            type="password"
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-invalid={incorrect}
            aria-describedby={incorrect ? 'password-error' : undefined}
          />
          {incorrect && (
            <p id="password-error" role="alert">
              Incorrect password. Try again.
            </p>
          )}
          <div className="dialog-actions">
            <button type="button" className="secondary-button" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={!value}>
              Open PDF
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
