import type {
  ConnectedAccount,
  MediaAsset,
  PlatformCompatibilityIssue,
  RlsEvaluationResult,
  RlsOperation,
  RlsTableName,
  SocialPlatformId,
  UploadFormInput,
  UploadLog,
  ValidationResult,
} from '../types';

export function parseHashtags(raw: string): string[] {
  if (!raw.trim()) return [];
  const tokens = raw
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      const cleaned = t.replace(/^#+/, '').replace(/[^a-zA-Z0-9_]/g, '');
      return cleaned ? `#${cleaned}` : '';
    })
    .filter(Boolean);

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const tag of tokens) {
    const key = tag.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(tag);
    }
  }
  return unique;
}

export function resolvePlatformHashtags(
  baseHashtags: string[],
  overrideRaw?: string
): string[] {
  if (!overrideRaw?.trim()) return baseHashtags;
  return parseHashtags(`${baseHashtags.join(' ')} ${overrideRaw}`);
}

export function validateUploadForm(input: UploadFormInput): ValidationResult {
  const errors: ValidationResult['errors'] = {};

  if (!input.media) {
    errors.media = 'Select a video, reel, or image asset before publishing.';
  }

  const trimmedTitle = input.title.trim();
  const hasYouTubeTarget = input.selectedPlatforms.some(
    (p) => p === 'youtube_shorts' || p === 'youtube_video'
  );
  if (!trimmedTitle) {
    errors.title = 'Enter a title for this cross-platform publish command.';
  } else if (hasYouTubeTarget) {
    const youtubeInvalid = input.selectedPlatforms.some((p) => {
      if (p !== 'youtube_shorts' && p !== 'youtube_video') return false;
      const effective = input.overrides[p]?.title?.trim() || trimmedTitle;
      return effective.length > 100;
    });
    if (youtubeInvalid) {
      errors.title = 'YouTube title (or YouTube override) must be 100 characters or fewer.';
    }
  }

  if (input.selectedPlatforms.length === 0) {
    errors.platforms = 'Select at least one connected destination platform.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function checkPlatformCompatibility(
  media: MediaAsset | null,
  selectedPlatforms: SocialPlatformId[]
): PlatformCompatibilityIssue[] {
  if (!media) return [];
  const issues: PlatformCompatibilityIssue[] = [];

  for (const platform of selectedPlatforms) {
    if (
      media.mediaType === 'image' &&
      (platform === 'youtube_shorts' ||
        platform === 'youtube_video' ||
        platform === 'instagram_reels' ||
        platform === 'facebook_reels')
    ) {
      issues.push({
        platform,
        severity: 'warning',
        message: `${platform} requires video media; still images cannot be published directly as video/reels.`,
      });
    }

    if (platform === 'youtube_shorts') {
      if (media.aspectRatio !== '9:16' && media.aspectRatio !== '1:1') {
        issues.push({
          platform,
          severity: 'warning',
          message: `YouTube Shorts expects vertical 9:16 framing (current asset is ${media.aspectRatio}).`,
        });
      }
      if (media.durationSec > 60) {
        issues.push({
          platform,
          severity: 'warning',
          message: `Duration ${formatDuration(media.durationSec)} exceeds 60s Shorts threshold; route to YouTube Long Video or trim.`,
        });
      }
    }

    if (platform === 'instagram_reels' || platform === 'facebook_reels') {
      if (media.aspectRatio === '16:9') {
        issues.push({
          platform,
          severity: 'warning',
          message: `${platform === 'instagram_reels' ? 'Instagram' : 'Facebook'} Reels performs best at 9:16; 16:9 will be letterboxed.`,
        });
      }
      if (media.durationSec > 90) {
        issues.push({
          platform,
          severity: 'warning',
          message: `Duration ${formatDuration(media.durationSec)} exceeds 90s Reels limit.`,
        });
      }
    }

    if (platform === 'x_twitter' && media.durationSec > 140) {
      issues.push({
        platform,
        severity: 'warning',
        message: `X standard API video cap is 2m 20s (current asset is ${formatDuration(media.durationSec)}).`,
      });
    }

    if (
      platform === 'snapchat_spotlight' ||
      platform === 'moj' ||
      platform === 'josh' ||
      platform === 'whatsapp_channels'
    ) {
      issues.push({
        platform,
        severity: 'info',
        message: 'Uses persistent in-app WebView or Android Share Intent handoff (restricted public upload API).',
      });
    }
  }

  return issues;
}

export function evaluateRlsPolicy(
  table: RlsTableName,
  operation: RlsOperation,
  authUid: string | null,
  rowOwnerUid: string
): RlsEvaluationResult {
  const column = table === 'profiles' ? 'id' : 'user_id';
  const sqlExpression = `auth.uid() = ${column}`;
  const policyMap: Record<RlsTableName, Record<RlsOperation, string>> = {
    profiles: {
      SELECT: 'profiles_select_own',
      INSERT: 'profiles_insert_own',
      UPDATE: 'profiles_update_own',
      DELETE: 'profiles_delete_denied',
    },
    connected_accounts: {
      SELECT: 'connected_accounts_select_own',
      INSERT: 'connected_accounts_insert_own',
      UPDATE: 'connected_accounts_update_own',
      DELETE: 'connected_accounts_delete_own',
    },
    upload_logs: {
      SELECT: 'upload_logs_select_own',
      INSERT: 'upload_logs_insert_own',
      UPDATE: 'upload_logs_update_own',
      DELETE: 'upload_logs_delete_own',
    },
  };

  const policyName = policyMap[table][operation];

  if (!authUid) {
    return {
      allowed: false,
      policyName,
      sqlExpression,
      reason: 'Denied: JWT auth.uid() is NULL (unauthenticated request blocked by RLS).',
    };
  }

  if (table === 'profiles' && operation === 'DELETE') {
    return {
      allowed: false,
      policyName,
      sqlExpression: 'false (no DELETE policy defined)',
      reason: 'Denied: Profile deletion is restricted to Supabase Auth cascade (ON DELETE CASCADE) to prevent orphaned rows.',
    };
  }

  if (authUid === rowOwnerUid) {
    return {
      allowed: true,
      policyName,
      sqlExpression,
      reason: `Allowed: Authenticated subject (${authUid}) matches ${table}.${column}.`,
    };
  }

  return {
    allowed: false,
    policyName,
    sqlExpression,
    reason: `Denied: Subject (${authUid}) does not match row owner (${rowOwnerUid}). PostgreSQL returns 0 rows / RLS violation.`,
  };
}

export interface AggregatedMetrics {
  totalViews: number;
  totalLikes: number;
  totalFollowers: number;
  connectedCount: number;
  totalPlatforms: number;
  activeQueueCount: number;
  publishedCount: number;
  failedCount: number;
  cancelledCount: number;
}

export function computeAggregatedMetrics(
  accounts: ConnectedAccount[],
  uploads: UploadLog[]
): AggregatedMetrics {
  const connected = accounts.filter(
    (a) => a.tokenStatus !== 'disconnected' && a.tokenStatus !== 'revoked'
  );
  const totalFollowers = connected.reduce((sum, a) => sum + a.followers, 0);
  const totalViews = uploads.reduce((sum, u) => sum + u.views, 0);
  const totalLikes = uploads.reduce((sum, u) => sum + u.likes, 0);
  const activeQueueCount = uploads.filter(
    (u) => u.status === 'queued' || u.status === 'uploading'
  ).length;
  const publishedCount = uploads.filter((u) => u.status === 'published').length;
  const failedCount = uploads.filter((u) => u.status === 'failed').length;
  const cancelledCount = uploads.filter((u) => u.status === 'cancelled').length;

  return {
    totalViews,
    totalLikes,
    totalFollowers,
    connectedCount: connected.length,
    totalPlatforms: accounts.length,
    activeQueueCount,
    publishedCount,
    failedCount,
    cancelledCount,
  };
}

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(value);
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
