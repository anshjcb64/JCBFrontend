'use client';

import { useEffect } from 'react';
import { useReference } from '@/providers/ReferenceDataProvider';

/** Sets the browser tab title as "<page> — <company name from settings>". */
export function usePageTitle(title: string) {
  const company = useReference().data?.settings.companyName;
  useEffect(() => {
    document.title = company ? `${title} — ${company}` : title;
  }, [title, company]);
}
