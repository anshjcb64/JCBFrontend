import Link from 'next/link';

/** Brand mark showing the organisation name from app_setting (initial letter as the logo). */
export function Brand({ name, tagline, href }: { name: string; tagline?: string | null; href: string }) {
  return (
    <Link href={href} className="brand">
      <span className="brand-mark">{name.charAt(0).toUpperCase()}</span>
      <span>
        <span className="brand-name">{name}</span>
        {tagline && <span className="brand-tagline">{tagline}</span>}
      </span>
    </Link>
  );
}
