import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkPlatformCompatibility,
  computeAggregatedMetrics,
  evaluateRlsPolicy,
  formatCompactNumber,
  formatDuration,
  parseHashtags,
  resolvePlatformHashtags,
  validateUploadForm,
} from './uploaderLogic.ts';
import type { ConnectedAccount, MediaAsset, UploadLog } from '../types.ts';

const sampleReel: MediaAsset = {
  id: 'm1',
  filename: 'studio_light_reel.mp4',
  mediaType: 'reel',
  aspectRatio: '9:16',
  durationSec: 42,
  sizeMb: 38.4,
  resolution: '1080x1920',
  thumbnailUrl: '/thumb.jpg',
};

const sampleLongVideo: MediaAsset = {
  id: 'm2',
  filename: 'desk_tour_4k.mp4',
  mediaType: 'video',
  aspectRatio: '16:9',
  durationSec: 165,
  sizeMb: 245.0,
  resolution: '3840x2160',
  thumbnailUrl: '/thumb2.jpg',
};

test('parseHashtags normalizes, prefixes, strips punctuation, and deduplicates case-insensitively', () => {
  assert.deepEqual(
    parseHashtags('kotlin, #Compose  AndroidDev, #kotlin, filmmaking!'),
    ['#kotlin', '#Compose', '#AndroidDev', '#filmmaking']
  );
  assert.deepEqual(parseHashtags('   '), []);
});

test('validateUploadForm rejects empty title, missing media, and empty platform selection', () => {
  const res = validateUploadForm({
    title: '   ',
    caption: '',
    rawHashtags: '',
    media: null,
    selectedPlatforms: [],
    overrides: {},
  });
  assert.equal(res.valid, false);
  assert.ok(res.errors.title);
  assert.ok(res.errors.media);
  assert.ok(res.errors.platforms);
});

test('validateUploadForm accepts complete form and enforces 100-char YouTube title cap', () => {
  const validRes = validateUploadForm({
    title: 'Minimalist Lighting Breakdown',
    caption: 'Shot on 35mm.',
    rawHashtags: '#studio #lighting',
    media: sampleReel,
    selectedPlatforms: ['youtube_shorts', 'instagram_reels'],
    overrides: {},
  });
  assert.equal(validRes.valid, true);
  assert.deepEqual(validRes.errors, {});

  const tooLong = validateUploadForm({
    title: 'a'.repeat(101),
    caption: '',
    rawHashtags: '',
    media: sampleReel,
    selectedPlatforms: ['youtube_shorts'],
    overrides: {},
  });
  assert.equal(tooLong.valid, false);
  assert.ok(tooLong.errors.title);
});

test('checkPlatformCompatibility warns on aspect ratio and duration mismatches and flags WebView fallbacks', () => {
  const reelIssues = checkPlatformCompatibility(sampleReel, ['youtube_shorts', 'instagram_reels']);
  assert.equal(reelIssues.length, 0);

  const mismatchIssues = checkPlatformCompatibility(sampleLongVideo, [
    'youtube_shorts',
    'x_twitter',
    'snapchat_spotlight',
  ]);
  assert.ok(mismatchIssues.some((i) => i.platform === 'youtube_shorts' && i.severity === 'warning'));
  assert.ok(mismatchIssues.some((i) => i.platform === 'x_twitter' && i.severity === 'warning'));
  assert.ok(mismatchIssues.some((i) => i.platform === 'snapchat_spotlight' && i.severity === 'info'));
});

test('evaluateRlsPolicy strictly enforces auth.uid() isolation and denies direct profile DELETE', () => {
  const ownSelect = evaluateRlsPolicy('connected_accounts', 'SELECT', 'user-1', 'user-1');
  assert.equal(ownSelect.allowed, true);

  const foreignSelect = evaluateRlsPolicy('connected_accounts', 'SELECT', 'user-2', 'user-1');
  assert.equal(foreignSelect.allowed, false);

  const anonInsert = evaluateRlsPolicy('upload_logs', 'INSERT', null, 'user-1');
  assert.equal(anonInsert.allowed, false);

  const profileDelete = evaluateRlsPolicy('profiles', 'DELETE', 'user-1', 'user-1');
  assert.equal(profileDelete.allowed, false);
});

test('computeAggregatedMetrics aggregates connected followers and upload counts accurately', () => {
  const accounts: ConnectedAccount[] = [
    {
      id: '1',
      platform: 'youtube_shorts',
      displayName: 'YouTube',
      apiLabel: 'YouTube Data API v3',
      handle: '@studio',
      connectionMethod: 'oauth_api',
      tokenStatus: 'active',
      tokenExpiresAt: '2026-12-01T00:00:00Z',
      keystoreAlias: 'rc_yt_oauth',
      scopes: ['youtube.upload'],
      followers: 42000,
      supportsDirectMetrics: true,
    },
    {
      id: '2',
      platform: 'linkedin',
      displayName: 'LinkedIn',
      apiLabel: 'LinkedIn Share API',
      handle: 'Not linked',
      connectionMethod: 'oauth_api',
      tokenStatus: 'disconnected',
      tokenExpiresAt: null,
      keystoreAlias: null,
      scopes: [],
      followers: 5000,
      supportsDirectMetrics: true,
    },
  ];
  const uploads: UploadLog[] = [
    {
      id: 'u1',
      batchId: 'b1',
      platform: 'youtube_shorts',
      platformName: 'YouTube Shorts',
      title: 'Test',
      caption: '',
      hashtags: [],
      mediaFilename: 'a.mp4',
      mediaType: 'reel',
      aspectRatio: '9:16',
      durationSec: 30,
      thumbnailUrl: '',
      status: 'published',
      progress: 100,
      retryCount: 0,
      views: 15200,
      likes: 1120,
      createdAt: '2026-11-30T10:00:00Z',
      updatedAt: '2026-11-30T10:02:00Z',
    },
    {
      id: 'u2',
      batchId: 'b1',
      platform: 'instagram_reels',
      platformName: 'Instagram Reels',
      title: 'Test',
      caption: '',
      hashtags: [],
      mediaFilename: 'a.mp4',
      mediaType: 'reel',
      aspectRatio: '9:16',
      durationSec: 30,
      thumbnailUrl: '',
      status: 'failed',
      progress: 64,
      retryCount: 2,
      errorMessage: 'Timeout',
      views: 0,
      likes: 0,
      createdAt: '2026-11-30T10:00:00Z',
      updatedAt: '2026-11-30T10:01:00Z',
    },
  ];

  const metrics = computeAggregatedMetrics(accounts, uploads);
  assert.equal(metrics.connectedCount, 1);
  assert.equal(metrics.totalFollowers, 42000);
  assert.equal(metrics.totalViews, 15200);
  assert.equal(metrics.totalLikes, 1120);
  assert.equal(metrics.publishedCount, 1);
  assert.equal(metrics.failedCount, 1);
});

test('computeAggregatedMetrics excludes revoked accounts and counts cancelled uploads', () => {
  const revokedAccount: ConnectedAccount = {
    id: 'r1',
    platform: 'linkedin',
    displayName: 'LinkedIn',
    apiLabel: 'LinkedIn Share API',
    handle: '@revoked',
    connectionMethod: 'oauth_api',
    tokenStatus: 'revoked',
    tokenExpiresAt: null,
    keystoreAlias: null,
    scopes: [],
    followers: 99999,
    supportsDirectMetrics: true,
  };
  const cancelledUpload = {
    id: 'u3',
    batchId: 'b2',
    platform: 'x_twitter',
    platformName: 'X (Twitter)',
    title: 'Cancelled job',
    caption: '',
    hashtags: [],
    mediaFilename: 'a.mp4',
    mediaType: 'reel',
    aspectRatio: '9:16',
    durationSec: 30,
    thumbnailUrl: '',
    status: 'cancelled',
    progress: 12,
    retryCount: 0,
    views: 0,
    likes: 0,
    createdAt: '2026-11-30T10:00:00Z',
    updatedAt: '2026-11-30T10:01:00Z',
  } satisfies UploadLog;

  const metrics = computeAggregatedMetrics([revokedAccount], [cancelledUpload]);
  assert.equal(metrics.connectedCount, 0);
  assert.equal(metrics.totalFollowers, 0);
  assert.equal(metrics.cancelledCount, 1);
  assert.equal(metrics.activeQueueCount, 0);
});

test('formatCompactNumber and formatDuration format display metrics cleanly', () => {
  assert.equal(formatCompactNumber(840), '840');
  assert.equal(formatCompactNumber(14500), '14.5K');
  assert.equal(formatCompactNumber(2000000), '2M');
  assert.equal(formatDuration(42), '0:42');
  assert.equal(formatDuration(165), '2:45');
});

test('validateUploadForm allows >100 char titles when YouTube is not selected and checks YouTube overrides', () => {
  const nonYt = validateUploadForm({
    title: 'a'.repeat(120),
    caption: '',
    rawHashtags: '',
    media: sampleReel,
    selectedPlatforms: ['x_twitter', 'linkedin'],
    overrides: {},
  });
  assert.equal(nonYt.valid, true);

  const ytWithShortOverride = validateUploadForm({
    title: 'a'.repeat(120),
    caption: '',
    rawHashtags: '',
    media: sampleReel,
    selectedPlatforms: ['youtube_shorts', 'x_twitter'],
    overrides: { youtube_shorts: { title: 'Short YT Title' } },
  });
  assert.equal(ytWithShortOverride.valid, true);

  const ytLongOverride = validateUploadForm({
    title: 'Valid base title',
    caption: '',
    rawHashtags: '',
    media: sampleReel,
    selectedPlatforms: ['youtube_shorts'],
    overrides: { youtube_shorts: { title: 'a'.repeat(101) } },
  });
  assert.equal(ytLongOverride.valid, false);
});

test('checkPlatformCompatibility warns on still images targeting video-only platforms and resolvePlatformHashtags merges overrides', () => {
  const imageAsset: MediaAsset = {
    ...sampleReel,
    id: 'img-1',
    filename: 'frame.jpg',
    mediaType: 'image',
    aspectRatio: '1:1',
    durationSec: 0,
  };
  const issues = checkPlatformCompatibility(imageAsset, ['youtube_shorts', 'instagram_reels', 'x_twitter']);
  assert.ok(issues.some((i) => i.platform === 'youtube_shorts' && i.severity === 'warning'));
  assert.ok(issues.some((i) => i.platform === 'instagram_reels' && i.severity === 'warning'));
  assert.deepEqual(
    resolvePlatformHashtags(['#studio', '#reels'], '#YouTubeShorts, #reels'),
    ['#studio', '#reels', '#YouTubeShorts']
  );
});
