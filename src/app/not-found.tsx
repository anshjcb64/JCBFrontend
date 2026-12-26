import Link from 'next/link';
import { Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="fullscreen-center">
      <div className="panel center-card">
        <h1 className="page-title">404 — Page not found</h1>
        <p className="muted">The page you are looking for does not exist or has moved.</p>
        <Link href="/dashboard" className="btn btn-primary btn-md"><Home size={16} /> Go to dashboard</Link>
      </div>
    </div>
  );
}
