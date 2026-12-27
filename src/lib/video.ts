export type HomepageVideoSource =
  | { kind: 'file'; src: string }
  | { kind: 'embed'; src: string; trustedProvider: boolean };

const YOUTUBE_HOSTS = new Set([
  'youtu.be',
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

function isHost(hostname: string, domain: string) {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

function youtubeEmbed(url: URL): HomepageVideoSource | null {
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;

  const pathMatch = url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})(?:\/|$)/);
  const shortMatch = url.hostname.toLowerCase() === 'youtu.be'
    ? url.pathname.match(/^\/([\w-]{11})(?:\/|$)/)
    : null;
  const id = url.searchParams.get('v') || pathMatch?.[1] || shortMatch?.[1];
  if (!id || !/^[\w-]{11}$/.test(id)) return null;

  const embedUrl = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
  embedUrl.searchParams.set('autoplay', '1');
  embedUrl.searchParams.set('controls', '1');
  embedUrl.searchParams.set('loop', '1');
  embedUrl.searchParams.set('mute', '1');
  embedUrl.searchParams.set('playlist', id);
  embedUrl.searchParams.set('playsinline', '1');

  return { kind: 'embed', src: embedUrl.toString(), trustedProvider: true };
}

function googleDriveEmbed(url: URL): HomepageVideoSource | null {
  if (url.hostname.toLowerCase() !== 'drive.google.com') return null;

  const pathMatch = url.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/);
  const id = pathMatch?.[1] || url.searchParams.get('id');
  if (!id || !/^[A-Za-z0-9_-]+$/.test(id)) return null;

  const embedUrl = new URL(`https://drive.google.com/file/d/${id}/preview`);
  return { kind: 'embed', src: embedUrl.toString(), trustedProvider: true };
}

function vimeoEmbed(url: URL): HomepageVideoSource | null {
  const hostname = url.hostname.toLowerCase();
  if (hostname !== 'vimeo.com' && hostname !== 'www.vimeo.com' && hostname !== 'player.vimeo.com') {
    return null;
  }

  const id = url.pathname.match(/\/(?:video\/)?(\d+)(?:\/|$)/)?.[1];
  if (!id) return null;

  const embedUrl = new URL(`https://player.vimeo.com/video/${id}`);
  embedUrl.searchParams.set('autoplay', '1');
  embedUrl.searchParams.set('loop', '1');
  embedUrl.searchParams.set('muted', '1');
  return { kind: 'embed', src: embedUrl.toString(), trustedProvider: true };
}

function instagramEmbed(url: URL): HomepageVideoSource | null {
  if (!isHost(url.hostname.toLowerCase(), 'instagram.com')) return null;

  const match = url.pathname.match(/^\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  if (!match) return null;

  return {
    kind: 'embed',
    src: `https://www.instagram.com/${match[1]}/${match[2]}/embed/`,
    trustedProvider: true,
  };
}

function tiktokEmbed(url: URL): HomepageVideoSource | null {
  if (!isHost(url.hostname.toLowerCase(), 'tiktok.com')) return null;

  const id = url.pathname.match(/\/video\/(\d+)/)?.[1]
    || url.pathname.match(/\/embed\/v2\/(\d+)/)?.[1];
  if (!id) return null;

  return {
    kind: 'embed',
    src: `https://www.tiktok.com/embed/v2/${id}`,
    trustedProvider: true,
  };
}

function facebookEmbed(url: URL): HomepageVideoSource | null {
  const hostname = url.hostname.toLowerCase();
  if (!isHost(hostname, 'facebook.com') && hostname !== 'fb.watch') return null;
  if (url.pathname === '/plugins/video.php') {
    return { kind: 'embed', src: url.toString(), trustedProvider: true };
  }

  const embedUrl = new URL('https://www.facebook.com/plugins/video.php');
  embedUrl.searchParams.set('href', url.toString());
  embedUrl.searchParams.set('show_text', 'false');
  embedUrl.searchParams.set('autoplay', 'true');
  return { kind: 'embed', src: embedUrl.toString(), trustedProvider: true };
}

function xEmbed(url: URL): HomepageVideoSource | null {
  const hostname = url.hostname.toLowerCase();
  if (!isHost(hostname, 'x.com') && !isHost(hostname, 'twitter.com')) return null;

  const id = url.pathname.match(/\/status\/(\d+)/)?.[1];
  if (!id) return null;

  const embedUrl = new URL('https://platform.twitter.com/embed/Tweet.html');
  embedUrl.searchParams.set('id', id);
  embedUrl.searchParams.set('dnt', 'true');
  return { kind: 'embed', src: embedUrl.toString(), trustedProvider: true };
}

export function getHomepageVideoSource(value: unknown): HomepageVideoSource | null {
  if (typeof value !== 'string' || value.length > 2048) return null;

  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password) return null;

    if (/\.(mp4|webm)$/i.test(url.pathname)) {
      return { kind: 'file', src: url.toString() };
    }

    return youtubeEmbed(url)
      || googleDriveEmbed(url)
      || vimeoEmbed(url)
      || instagramEmbed(url)
      || tiktokEmbed(url)
      || facebookEmbed(url)
      || xEmbed(url)
      || { kind: 'embed', src: url.toString(), trustedProvider: false };
  } catch {
    return null;
  }
}

export function isValidHomepageVideoUrl(value: unknown): value is string {
  return getHomepageVideoSource(value) !== null;
}
