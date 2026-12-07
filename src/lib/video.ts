export function isSupportedVideoUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;

  try {
    const url = new URL(value);
    return url.protocol === 'https:' && /\.(mp4|webm)$/i.test(url.pathname);
  } catch {
    return false;
  }
}
