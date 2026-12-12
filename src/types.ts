export type SocialPlatformId =
  | 'youtube_shorts'
  | 'youtube_video'
  | 'instagram_reels'
  | 'facebook_reels'
  | 'x_twitter'
  | 'linkedin'
  | 'telegram'
  | 'snapchat_spotlight'
  | 'moj'
  | 'josh'
  | 'whatsapp_channels';

export type ConnectionMethod = 'oauth_api' | 'bot_api' | 'webview_fallback' | 'share_intent';

export type TokenStatus =
  | 'active'
  | 'expiring_soon'
  | 'expired'
  | 'disconnected'
  | 'revoked'
  | 'session_cookie';

export type UploadStatus = 'queued' | 'uploading' | 'published' | 'failed' | 'cancelled';

export type MediaAspectRatio = '9:16' | '16:9' | '1:1' | '4:5';

export type MediaType = 'reel' | 'video' | 'image';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarInitials: string;
  provider: 'google';
  sessionExpiresAt: string;
  lastRefreshedAt: string;
  createdAt: string;
}

export interface ConnectedAccount {
  id: string;
  platform: SocialPlatformId;
  displayName: string;
  apiLabel: string;
  handle: string;
  connectionMethod: ConnectionMethod;
  tokenStatus: TokenStatus;
  tokenExpiresAt: string | null;
  keystoreAlias: string | null;
  scopes: string[];
  followers: number;
  supportsDirectMetrics: boolean;
  webViewUrl?: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  mediaType: MediaType;
  aspectRatio: MediaAspectRatio;
  durationSec: number;
  sizeMb: number;
  resolution: string;
  thumbnailUrl: string;
}

export interface PlatformOverride {
  title?: string;
  hashtags?: string;
}

export interface UploadLog {
  id: string;
  batchId: string;
  platform: SocialPlatformId;
  platformName: string;
  title: string;
  caption: string;
  hashtags: string[];
  mediaFilename: string;
  mediaType: MediaType;
  aspectRatio: MediaAspectRatio;
  durationSec: number;
  thumbnailUrl: string;
  status: UploadStatus;
  progress: number;
  retryCount: number;
  errorMessage?: string;
  remotePostUrl?: string;
  views: number;
  likes: number;
  createdAt: string;
  updatedAt: string;
}

export interface UploadFormInput {
  title: string;
  caption: string;
  rawHashtags: string;
  media: MediaAsset | null;
  selectedPlatforms: SocialPlatformId[];
  overrides: Partial<Record<SocialPlatformId, PlatformOverride>>;
}

export interface ValidationResult {
  valid: boolean;
  errors: {
    title?: string;
    media?: string;
    platforms?: string;
  };
}

export interface PlatformCompatibilityIssue {
  platform: SocialPlatformId;
  severity: 'warning' | 'info';
  message: string;
}

export type RlsTableName = 'profiles' | 'connected_accounts' | 'upload_logs';
export type RlsOperation = 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE';

export interface RlsEvaluationResult {
  allowed: boolean;
  policyName: string;
  sqlExpression: string;
  reason: string;
}

export type AppSection = 'blueprint' | 'overview' | 'upload' | 'accounts' | 'auth';
