import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseSocialLinks } from './seo';
import {
  cleanSocialAccounts,
  detectSocialPlatformFromUrl,
  formatSocialDisplayLabel,
  getSocialPlatformLabel,
  isSocialPlatform,
  isValidHttpUrl,
  parseSocialAccounts,
  serializeSocialAccounts,
  SOCIAL_LIMITS,
  validateSocialAccounts,
  type SocialAccount,
} from './social';

describe('isSocialPlatform & getSocialPlatformLabel', () => {
  test('recognizes valid platforms and rejects unknown ones', () => {
    assert.equal(isSocialPlatform('instagram'), true);
    assert.equal(isSocialPlatform('x'), true);
    assert.equal(isSocialPlatform('website'), true);
    assert.equal(isSocialPlatform('myspace'), false);
    assert.equal(isSocialPlatform(''), false);
  });

  test('returns localized labels for website and brand labels for others', () => {
    assert.equal(getSocialPlatformLabel('instagram', 'id'), 'Instagram');
    assert.equal(getSocialPlatformLabel('instagram', 'en'), 'Instagram');
    assert.equal(getSocialPlatformLabel('x', 'id'), 'X');
    assert.equal(getSocialPlatformLabel('website', 'id'), 'Situs web');
    assert.equal(getSocialPlatformLabel('website', 'en'), 'Website');
  });
});

describe('isValidHttpUrl & detectSocialPlatformFromUrl', () => {
  test('accepts http/https URLs and rejects unsafe or schemeless URLs', () => {
    assert.equal(isValidHttpUrl('https://instagram.com/dr.yuliana'), true);
    assert.equal(isValidHttpUrl('http://example.com'), true);
    assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
    assert.equal(isValidHttpUrl('data:text/html,hi'), false);
    assert.equal(isValidHttpUrl('instagram.com/dr.yuliana'), false);
    assert.equal(isValidHttpUrl(''), false);
  });

  test('detects all 9 brand domains including subdomains and shortlinks', () => {
    assert.equal(detectSocialPlatformFromUrl('https://www.instagram.com/dr.yuliana'), 'instagram');
    assert.equal(detectSocialPlatformFromUrl('https://m.instagram.com/dr.yuliana'), 'instagram');
    assert.equal(detectSocialPlatformFromUrl('https://instagr.am/dr.yuliana'), 'instagram');
    assert.equal(detectSocialPlatformFromUrl('https://www.tiktok.com/@dr.yuliana'), 'tiktok');
    assert.equal(detectSocialPlatformFromUrl('https://youtube.com/@dr.yuliana'), 'youtube');
    assert.equal(detectSocialPlatformFromUrl('https://youtu.be/abc123'), 'youtube');
    assert.equal(detectSocialPlatformFromUrl('https://mobile.facebook.com/kliniktht'), 'facebook');
    assert.equal(detectSocialPlatformFromUrl('https://fb.me/kliniktht'), 'facebook');
    assert.equal(detectSocialPlatformFromUrl('https://x.com/dryuliana'), 'x');
    assert.equal(detectSocialPlatformFromUrl('https://twitter.com/dryuliana'), 'x');
    assert.equal(detectSocialPlatformFromUrl('https://www.threads.net/@dryuliana'), 'threads');
    assert.equal(detectSocialPlatformFromUrl('https://threads.com/@dryuliana'), 'threads');
    assert.equal(detectSocialPlatformFromUrl('https://id.linkedin.com/in/dryuliana'), 'linkedin');
    assert.equal(detectSocialPlatformFromUrl('https://whatsapp.com/channel/0029Va'), 'whatsapp');
    assert.equal(detectSocialPlatformFromUrl('https://wa.me/628115553556'), 'whatsapp');
    assert.equal(detectSocialPlatformFromUrl('https://t.me/edukasitht'), 'telegram');
    assert.equal(detectSocialPlatformFromUrl('https://telegram.me/edukasitht'), 'telegram');
    assert.equal(detectSocialPlatformFromUrl('https://kliniktht.id/profil'), null);
    assert.equal(detectSocialPlatformFromUrl('not a url'), null);
  });
});

describe('parseSocialAccounts & serializeSocialAccounts', () => {
  test('returns empty array for empty or undefined input', () => {
    assert.deepEqual(parseSocialAccounts(undefined), []);
    assert.deepEqual(parseSocialAccounts(''), []);
    assert.deepEqual(parseSocialAccounts('   '), []);
  });

  test('parses structured JSON with multiple accounts for the same platform', () => {
    const input: SocialAccount[] = [
      { platform: 'instagram', label: 'Akun Dokter', url: 'https://instagram.com/dr.yuliana' },
      { platform: 'instagram', label: 'Akun Klinik', url: 'https://instagram.com/klinik.tht' },
      { platform: 'tiktok', label: '', url: 'https://tiktok.com/@edukasi.tht' },
    ];
    const json = serializeSocialAccounts(input);
    assert.deepEqual(parseSocialAccounts(json), input);
  });

  test('serializeSocialAccounts returns empty string for empty list and cleans whitespace', () => {
    assert.equal(serializeSocialAccounts([]), '');
    const serialized = serializeSocialAccounts([
      { platform: 'instagram', label: '  Akun   Dokter \n ', url: '  https://instagram.com/dr.yuliana  ' },
    ]);
    assert.deepEqual(parseSocialAccounts(serialized), [
      { platform: 'instagram', label: 'Akun Dokter', url: 'https://instagram.com/dr.yuliana' },
    ]);
  });

  test('returns empty array for malformed JSON and filters unsafe URLs', () => {
    assert.deepEqual(parseSocialAccounts('[{"platform":"instagram"'), []);
    const mixed = JSON.stringify([
      { platform: 'instagram', label: 'Bad', url: 'javascript:alert(1)' },
      { platform: 'unknown_app', label: '  Ok   Profile  ', url: 'https://youtube.com/@klinik' },
      { platform: 'instagram', label: 'Dup', url: 'https://YOUTUBE.com/@klinik/' },
    ]);
    assert.deepEqual(parseSocialAccounts(mixed), [
      { platform: 'youtube', label: 'Ok Profile', url: 'https://youtube.com/@klinik' },
    ]);
  });

  test('parses legacy pipe/newline-separated URLs and auto-detects platforms', () => {
    const legacy = 'https://instagram.com/dr.yuliana | https://youtube.com/@klinik\nhttp://insecure.example\nhttps://example.org/about';
    assert.deepEqual(parseSocialAccounts(legacy), [
      { platform: 'instagram', label: '', url: 'https://instagram.com/dr.yuliana' },
      { platform: 'youtube', label: '', url: 'https://youtube.com/@klinik' },
      { platform: 'website', label: '', url: 'https://example.org/about' },
    ]);
  });
});

describe('validateSocialAccounts', () => {
  test('allows empty list and multiple accounts for the same platform', () => {
    assert.equal(validateSocialAccounts([]), null);
    assert.equal(
      validateSocialAccounts([
        { platform: 'instagram', label: 'Dokter', url: 'https://instagram.com/dr.yuliana' },
        { platform: 'instagram', label: 'Klinik', url: 'https://instagram.com/klinik.tht' },
        { platform: 'tiktok', label: '', url: 'https://tiktok.com/@dr.yuliana' },
      ]),
      null,
    );
  });

  test('rejects invalid URL, missing URL, duplicates, long labels/URLs, invalid platform, and > maxAccounts', () => {
    assert.match(
      validateSocialAccounts([{ platform: 'instagram', label: '', url: '' }]) ?? '',
      /wajib diisi/,
    );
    assert.match(
      validateSocialAccounts([{ platform: 'instagram', label: '', url: 'javascript:alert(1)' }]) ?? '',
      /https:\/\//,
    );
    assert.match(
      validateSocialAccounts([{ platform: 'instagram', label: '', url: 'instagram.com/foo' }]) ?? '',
      /https:\/\//,
    );
    assert.match(
      validateSocialAccounts([
        { platform: 'instagram', label: 'A', url: 'https://instagram.com/dr.yuliana/' },
        { platform: 'instagram', label: 'B', url: 'https://INSTAGRAM.COM/dr.yuliana' },
      ]) ?? '',
      /duplikat/,
    );
    assert.match(
      validateSocialAccounts([
        { platform: 'instagram', label: 'a'.repeat(SOCIAL_LIMITS.maxLabelLength + 1), url: 'https://instagram.com/a' },
      ]) ?? '',
      /label maksimal/,
    );
    assert.match(
      validateSocialAccounts([
        { platform: 'website', label: '', url: `https://example.com/${'a'.repeat(SOCIAL_LIMITS.maxUrlLength)}` },
      ]) ?? '',
      /URL maksimal/,
    );
    assert.match(
      validateSocialAccounts([
        { platform: 'bad' as SocialAccount['platform'], label: '', url: 'https://example.com' },
      ]) ?? '',
      /tidak valid/,
    );
    const tooMany = Array.from({ length: SOCIAL_LIMITS.maxAccounts + 1 }, (_, i) => ({
      platform: 'website' as const,
      label: '',
      url: `https://example.com/${i}`,
    }));
    assert.match(validateSocialAccounts(tooMany) ?? '', /Maksimal 20/);
  });

  test('cleanSocialAccounts trims and collapses whitespace', () => {
    assert.deepEqual(
      cleanSocialAccounts([
        { platform: 'tiktok', label: '  Edukasi \n THT  ', url: '  https://tiktok.com/@tht  ' },
      ]),
      [{ platform: 'tiktok', label: 'Edukasi THT', url: 'https://tiktok.com/@tht' }],
    );
  });
});

describe('formatSocialDisplayLabel', () => {
  test('prefers custom label when provided', () => {
    assert.equal(
      formatSocialDisplayLabel({
        platform: 'instagram',
        label: 'Klinik Simpang',
        url: 'https://instagram.com/klinik.simpang',
      }),
      'Klinik Simpang',
    );
  });

  test('extracts handles across platforms and falls back gracefully on reserved or malformed paths', () => {
    assert.equal(
      formatSocialDisplayLabel({ platform: 'instagram', label: '', url: 'https://instagram.com/dr.yuliana/' }),
      '@dr.yuliana',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'instagram', label: '', url: 'https://instagram.com/reel/abc123' }),
      'instagram.com',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'tiktok', label: '', url: 'https://www.tiktok.com/@dr.yuliana' }),
      '@dr.yuliana',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'threads', label: '', url: 'https://threads.net/@dr.yuliana' }),
      '@dr.yuliana',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'x', label: '', url: 'https://x.com/dryuliana' }),
      '@dryuliana',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'youtube', label: '', url: 'https://youtube.com/@edukasitht' }),
      '@edukasitht',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'youtube', label: '', url: 'https://youtube.com/c/KlinikTHT' }),
      'KlinikTHT',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'facebook', label: '', url: 'https://facebook.com/kliniktht' }),
      'kliniktht',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'linkedin', label: '', url: 'https://linkedin.com/in/dr-yuliana' }),
      'dr-yuliana',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'telegram', label: '', url: 'https://t.me/s/edukasitht' }),
      '@edukasitht',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'whatsapp', label: '', url: 'https://whatsapp.com/channel/0029Va123' }),
      'WhatsApp Channel',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'whatsapp', label: '', url: 'https://wa.me/628115553556' }),
      '+628115553556',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'website', label: '', url: 'https://www.kliniktht.id/profil' }),
      'kliniktht.id',
    );
    assert.equal(
      formatSocialDisplayLabel({ platform: 'instagram', label: '', url: 'https://instagram.com/%E0%A4%A' }),
      '@%E0%A4%A',
    );
  });
});

describe('parseSocialLinks compatibility (seo.ts)', () => {
  test('extracts only https URLs from both structured JSON and legacy strings', () => {
    const json = JSON.stringify([
      { platform: 'instagram', label: 'A', url: 'https://instagram.com/a' },
      { platform: 'website', label: 'B', url: 'http://insecure.example' },
      { platform: 'instagram', label: 'C', url: 'https://instagram.com/c' },
    ]);
    assert.deepEqual(parseSocialLinks(json), [
      'https://instagram.com/a',
      'https://instagram.com/c',
    ]);
    assert.deepEqual(
      parseSocialLinks('https://instagram.com/a | http://insecure.example | https://x.com/b'),
      ['https://instagram.com/a', 'https://x.com/b'],
    );
  });
});
