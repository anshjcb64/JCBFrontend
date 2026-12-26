/**
 * Deployment configuration. The only place process.env is read.
 * Everything business-related (company name, contacts, currency, lists, thresholds) comes from the API.
 */
function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`${name} is not set. Copy .env.example to .env.local and set it.`);
  }
  return value;
}

export const APP_CONFIG = {
  apiUrl: required('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL).replace(/\/+$/, ''),
  apiTimeoutMs: Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS) || 20_000,
} as const;

/** Default rows per page for list screens (the API caps page size at reference.maxPageSize). */
export const DEFAULT_PAGE_SIZE = 25;
