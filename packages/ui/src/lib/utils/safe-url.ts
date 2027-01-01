/** Stands in for the app's own origin, so a relative URL can be told from one that leaves the app. */
const SELF = 'self.invalid';

/** What browsers leave out before they read a URL. */

const IGNORED = /^[\0-\x20]+|[\t\n\r]/g;

const matches = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** The host a URL leads to, or undefined when it has none, such as `javascript:`. */
export function hostOf(url: string): string | undefined {
  try {
    // `https:example.com` leads there from a page that is not on HTTPS itself.
    const absolute = url.replace(IGNORED, '').replace(/^(https?:)[/\\]*/i, '$1//');
    const { hostname } = new URL(absolute, `https://${SELF}`);
    return hostname && hostname !== SELF ? hostname : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Whether a URL written by an agent may be opened or loaded: HTTPS, on one of the domains or a
 * subdomain. `'self'` allows relative URLs. Parsed as the browser does, so `//evil.example` and
 * `https://good.example@evil.example` count as evil.example.
 */
export function isAllowedUrl(url: string | undefined, domains: readonly string[] = []): boolean {
  if (!url) return false;
  // Without `//`, it depends on the page: a path on an HTTPS page, another site on any other.
  if (/^https?:(?![/\\]{2})/i.test(url.replace(IGNORED, ''))) return false;
  let parsed: URL;
  try {
    parsed = new URL(url, `https://${SELF}`);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.hostname === SELF) return domains.includes('self');
  return domains.some(
    (domain) => domain !== 'self' && matches(parsed.hostname, domain.toLowerCase()),
  );
}
