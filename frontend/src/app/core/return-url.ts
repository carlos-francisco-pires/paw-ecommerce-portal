/**
 * Returns true when `url` is a route inside this app (for example
 * "/checkout"). Absolute URLs ("https://..."), protocol-relative URLs
 * ("//evil.com") and backslash tricks ("/\evil.com") are rejected, so the
 * login page cannot be used as an open redirect.
 */
export function isInternalUrl(url: string | null | undefined): url is string {
  return (
    typeof url === 'string' &&
    url.startsWith('/') &&
    !url.startsWith('//') &&
    !url.startsWith('/\\')
  );
}
