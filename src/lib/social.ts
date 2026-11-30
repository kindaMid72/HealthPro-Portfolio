import { z } from 'zod';

export const SOCIAL_PLATFORMS = [
  {
    id: 'instagram',
    label: 'Instagram',
    publicLabel: 'Instagram',
    placeholder: 'https://instagram.com/username',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    publicLabel: 'TikTok',
    placeholder: 'https://tiktok.com/@username',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    publicLabel: 'YouTube',
    placeholder: 'https://youtube.com/@channel',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    publicLabel: 'Facebook',
    placeholder: 'https://facebook.com/halaman',
  },
  {
    id: 'x',
    label: 'X (Twitter)',
    publicLabel: 'X',
    placeholder: 'https://x.com/username',
  },
  {
    id: 'threads',
    label: 'Threads',
    publicLabel: 'Threads',
    placeholder: 'https://threads.net/@username',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    publicLabel: 'LinkedIn',
    placeholder: 'https://linkedin.com/in/username',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    publicLabel: 'WhatsApp',
    placeholder: 'https://whatsapp.com/channel/...',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    publicLabel: 'Telegram',
    placeholder: 'https://t.me/username',
  },
  {
    id: 'website',
    label: 'Website / Lainnya',
    publicLabel: 'Website',
    placeholder: 'https://...',
  },
] as const;

export const SOCIAL_PLATFORM_IDS = [
  'instagram',
  'tiktok',
  'youtube',
  'facebook',
  'x',
  'threads',
  'linkedin',
  'whatsapp',
  'telegram',
  'website',
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORM_IDS)[number];

export const SOCIAL_LIMITS = {
  maxAccounts: 20,
  maxLabelLength: 60,
  maxUrlLength: 300,
} as const;

export const SocialAccountSchema = z.object({
  platform: z.enum(SOCIAL_PLATFORM_IDS),
  label: z.string().default(''),
  url: z.string(),
});

export type SocialAccount = z.infer<typeof SocialAccountSchema>;

const PLATFORM_META = new Map(SOCIAL_PLATFORMS.map((p) => [p.id, p]));

const DOMAIN_PLATFORM_MAP: readonly { domains: readonly string[]; platform: SocialPlatform }[] = [
  { domains: ['instagram.com', 'instagr.am'], platform: 'instagram' },
  { domains: ['tiktok.com'], platform: 'tiktok' },
  { domains: ['youtube.com', 'youtu.be'], platform: 'youtube' },
  { domains: ['facebook.com', 'fb.com', 'fb.me'], platform: 'facebook' },
  { domains: ['x.com', 'twitter.com'], platform: 'x' },
  { domains: ['threads.net', 'threads.com'], platform: 'threads' },
  { domains: ['linkedin.com'], platform: 'linkedin' },
  { domains: ['whatsapp.com', 'wa.me'], platform: 'whatsapp' },
  { domains: ['t.me', 'telegram.me', 'telegram.org'], platform: 'telegram' },
];

export function isSocialPlatform(value: string): value is SocialPlatform {
  return (SOCIAL_PLATFORM_IDS as readonly string[]).includes(value);
}

export function getSocialPlatformMeta(platform: SocialPlatform) {
  return PLATFORM_META.get(platform) ?? SOCIAL_PLATFORMS[SOCIAL_PLATFORMS.length - 1];
}

export function getSocialPlatformLabel(
  platform: SocialPlatform,
  locale: 'id' | 'en' = 'id',
): string {
  if (platform === 'website') {
    return locale === 'id' ? 'Situs web' : 'Website';
  }
  return getSocialPlatformMeta(platform).publicLabel;
}

export function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function detectSocialPlatformFromUrl(rawUrl: string): SocialPlatform | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase().replace(/^(www|m|mobile)\./, '');
    for (const entry of DOMAIN_PLATFORM_MAP) {
      if (entry.domains.some((d) => host === d || host.endsWith(`.${d}`))) {
        return entry.platform;
      }
    }
    return null;
  } catch {
    return null;
  }
}

function cleanLabel(label: string): string {
  return label.replace(/\s+/g, ' ').trim();
}

function normalizeUrlKey(url: string): string {
  return url.trim().toLowerCase().replace(/\/+$/, '');
}

export function cleanSocialAccounts(accounts: SocialAccount[]): SocialAccount[] {
  return accounts.map((acc) => ({
    platform: acc.platform,
    label: cleanLabel(acc.label ?? ''),
    url: (acc.url ?? '').trim(),
  }));
}

/** Returns an Indonesian validation error message, or null when valid. */
export function validateSocialAccounts(accounts: SocialAccount[]): string | null {
  const cleaned = cleanSocialAccounts(accounts);
  if (cleaned.length > SOCIAL_LIMITS.maxAccounts) {
    return `Maksimal ${SOCIAL_LIMITS.maxAccounts} akun media sosial.`;
  }

  const seen = new Set<string>();
  for (let i = 0; i < cleaned.length; i++) {
    const acc = cleaned[i];
    const num = i + 1;

    if (!isSocialPlatform(acc.platform)) {
      return `Akun media sosial #${num}: aplikasi/platform tidak valid.`;
    }
    if (!acc.url) {
      return `Akun media sosial #${num}: URL akun wajib diisi.`;
    }
    if (acc.url.length > SOCIAL_LIMITS.maxUrlLength) {
      return `Akun media sosial #${num}: URL maksimal ${SOCIAL_LIMITS.maxUrlLength} karakter.`;
    }
    if (!isValidHttpUrl(acc.url)) {
      return `Akun media sosial #${num}: URL harus valid dan dimulai dengan https:// atau http://.`;
    }
    if (acc.label.length > SOCIAL_LIMITS.maxLabelLength) {
      return `Akun media sosial #${num}: label maksimal ${SOCIAL_LIMITS.maxLabelLength} karakter.`;
    }

    const key = normalizeUrlKey(acc.url);
    if (seen.has(key)) {
      return `Akun media sosial #${num}: URL media sosial tidak boleh duplikat.`;
    }
    seen.add(key);
  }

  return null;
}

/**
 * Parses `profile.social_links` (either structured JSON array or legacy separated URLs)
 * into clean, deduplicated SocialAccount entries.
 */
export function parseSocialAccounts(raw: string | undefined): SocialAccount[] {
  const trimmed = raw?.trim();
  if (!trimmed) return [];

  const result: SocialAccount[] = [];
  const seen = new Set<string>();

  const pushIfValid = (platform: SocialPlatform, label: string, url: string) => {
    if (result.length >= SOCIAL_LIMITS.maxAccounts) return;
    const cleanUrl = url.trim();
    if (!isValidHttpUrl(cleanUrl)) return;
    const key = normalizeUrlKey(cleanUrl);
    if (seen.has(key)) return;
    seen.add(key);
    result.push({
      platform,
      label: cleanLabel(label).slice(0, SOCIAL_LIMITS.maxLabelLength),
      url: cleanUrl,
    });
  };

  if (trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) return [];
      for (const item of parsed) {
        if (!item || typeof item !== 'object') continue;
        const record = item as Record<string, unknown>;
        if (typeof record.url !== 'string') continue;
        const cleanUrl = record.url.trim();
        if (!isValidHttpUrl(cleanUrl)) continue;
        const rawPlatform = typeof record.platform === 'string' ? record.platform : '';
        const platform = isSocialPlatform(rawPlatform)
          ? rawPlatform
          : (detectSocialPlatformFromUrl(cleanUrl) ?? 'website');
        const label = typeof record.label === 'string' ? record.label : '';
        pushIfValid(platform, label, cleanUrl);
      }
      return result;
    } catch {
      return [];
    }
  }

  // Legacy fallback: separated plain https URLs
  for (const token of trimmed.split(/[|,;\s]+/)) {
    const cleanUrl = token.trim();
    if (!cleanUrl) continue;
    try {
      if (new URL(cleanUrl).protocol !== 'https:') continue;
    } catch {
      continue;
    }
    pushIfValid(detectSocialPlatformFromUrl(cleanUrl) ?? 'website', '', cleanUrl);
  }

  return result;
}

export function serializeSocialAccounts(accounts: SocialAccount[]): string {
  const cleaned = cleanSocialAccounts(accounts);
  if (cleaned.length === 0) return '';
  return JSON.stringify(cleaned);
}

function safeDecodeSegment(seg: string): string {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

export function formatSocialDisplayLabel(account: SocialAccount): string {
  const custom = cleanLabel(account.label);
  if (custom) return custom;

  try {
    const parsed = new URL(account.url);
    const host = parsed.hostname.replace(/^www\./i, '');
    const segments = parsed.pathname
      .split('/')
      .filter(Boolean)
      .map(safeDecodeSegment);
    const seg0 = segments[0];
    const seg1 = segments[1];

    switch (account.platform) {
      case 'instagram':
        if (seg0 && !['p', 'reel', 'reels', 'stories', 'explore', 'accounts'].includes(seg0.toLowerCase())) {
          return `@${seg0.replace(/^@/, '')}`;
        }
        return host;
      case 'tiktok':
        if (seg0 && !['discover', 'explore', 'tag', 'music', 'video'].includes(seg0.toLowerCase())) {
          return `@${seg0.replace(/^@/, '')}`;
        }
        return host;
      case 'threads':
        if (seg0) return `@${seg0.replace(/^@/, '')}`;
        return host;
      case 'x':
        if (seg0 && !['home', 'search', 'explore', 'i', 'intent', 'hashtag'].includes(seg0.toLowerCase())) {
          return `@${seg0.replace(/^@/, '')}`;
        }
        return host;
      case 'youtube':
        if (seg0?.startsWith('@')) return seg0;
        if (seg0 && ['c', 'user', 'channel'].includes(seg0.toLowerCase()) && seg1) return seg1;
        if (seg0 && !['watch', 'shorts', 'playlist', 'results'].includes(seg0.toLowerCase())) return seg0;
        return host;
      case 'facebook':
        if (seg0 && !['share', 'sharer', 'sharer.php', 'watch', 'groups', 'pages', 'profile.php', 'reel'].includes(seg0.toLowerCase())) {
          return seg0;
        }
        return host;
      case 'linkedin':
        if ((seg0?.toLowerCase() === 'in' || seg0?.toLowerCase() === 'company') && seg1) {
          return seg1;
        }
        return host;
      case 'telegram':
        if (seg0?.toLowerCase() === 's' && seg1) return `@${seg1.replace(/^@/, '')}`;
        if (seg0 && !['s', 'joinchat', 'addstickers'].includes(seg0.toLowerCase())) {
          return `@${seg0.replace(/^@/, '')}`;
        }
        return host;
      case 'whatsapp':
        if (seg0?.toLowerCase() === 'channel') return 'WhatsApp Channel';
        if (host.toLowerCase() === 'wa.me' && seg0 && /^\d{6,15}$/.test(seg0)) {
          return `+${seg0}`;
        }
        return host;
      default:
        return host;
    }
  } catch {
    return account.url;
  }
}
