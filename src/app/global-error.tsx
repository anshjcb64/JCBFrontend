'use client';

import './globals.css';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <div className="fullscreen-center">
          <div className="panel center-card">
            <h2>Application error</h2>
            <p className="muted">{error.message || 'A critical error occurred.'}</p>
            <button type="button" className="btn btn-primary btn-md" onClick={reset}>Reload</button>
          </div>
        </div>
      </body>
    </html>
  );
}
