import libsVersionsToml from '../../android/gradle/libs.versions.toml?raw';
import settingsGradleKts from '../../android/settings.gradle.kts?raw';
import rootBuildGradleKts from '../../android/build.gradle.kts?raw';
import appBuildGradleKts from '../../android/app/build.gradle.kts?raw';
import localPropertiesExample from '../../android/local.properties.example?raw';
import initialSchemaSql from '../../android/supabase/migrations/0001_initial_schema.sql?raw';

export interface DeliverableStep {
  stepNumber: number;
  title: string;
  subtitle: string;
  status: 'ready' | 'pending_confirmation';
  summary: string;
}

export interface ProjectTreeNode {
  path: string;
  name: string;
  kind: 'folder' | 'file';
  depth: number;
  layer: string;
  purpose: string;
  fileKey?: BlueprintFileKey;
}

export type BlueprintFileKey =
  | 'libs.versions.toml'
  | 'settings.gradle.kts'
  | 'build.gradle.kts'
  | 'app/build.gradle.kts'
  | 'local.properties.example'
  | '0001_initial_schema.sql';

export interface BlueprintCodeFile {
  key: BlueprintFileKey;
  path: string;
  step: 1 | 2;
  language: 'toml' | 'kotlin' | 'properties' | 'sql';
  title: string;
  summary: string;
  content: string;
}

export interface SchemaColumn {
  name: string;
  type: string;
  constraints: string;
  note: string;
}

export interface SchemaTableDoc {
  name: 'profiles' | 'connected_accounts' | 'upload_logs';
  description: string;
  rlsSummary: string;
  indexes: string[];
  columns: SchemaColumn[];
}

export const DELIVERABLE_STEPS: DeliverableStep[] = [
  {
    stepNumber: 1,
    title: 'Project Folder Structure & Gradle 9.9 / JDK 17',
    subtitle: 'Buildable single-module :app (CI APK) + Version Catalog + BuildConfig placeholders',
    status: 'ready',
    summary:
      'Buildable Kotlin/Compose app module — AGP 9.5.1, Kotlin 2.4.21, Gradle 9.9 — with local.properties secret injection and a GitHub Actions workflow that builds debug + release APKs. The :core:* / :feature:* modules below are the planned roadmap (Steps 3-5).',
  },
  {
    stepNumber: 2,
    title: 'Supabase SQL Schema & RLS Policies',
    subtitle: 'PostgreSQL tables: profiles, connected_accounts, upload_logs',
    status: 'ready',
    summary:
      'Production migration with custom enums, auth.users signup trigger, encrypted token references, query indexes, and strict auth.uid() Row Level Security.',
  },
  {
    stepNumber: 3,
    title: 'Authentication Module',
    subtitle: 'Google Credential Manager + Supabase Auth + Minimalist Login Screen',
    status: 'pending_confirmation',
    summary:
      'Awaiting your confirmation on Steps 1 & 2 before generating Kotlin Credential Manager signInWith(IDToken), profile sync repository, and Compose Login UI.',
  },
  {
    stepNumber: 4,
    title: 'Unified Upload Dashboard UI & ViewModel',
    subtitle: 'Jetpack Compose Material 3 pitch-black dashboard + Media3 preview',
    status: 'pending_confirmation',
    summary:
      'Awaiting confirmation before generating UploadViewModel, StateFlow media validator, single-command form, and platform override sheets.',
  },
  {
    stepNumber: 5,
    title: 'Upload Worker & API Repository',
    subtitle: 'YouTube Data API v3 + Meta Graph API + WorkManager queue',
    status: 'pending_confirmation',
    summary:
      'Awaiting confirmation before generating HiltWorker background upload orchestration, resumable upload clients, and Supabase log synchronization.',
  },
];

export const BLUEPRINT_FILES: Record<BlueprintFileKey, BlueprintCodeFile> = {
  'libs.versions.toml': {
    key: 'libs.versions.toml',
    path: 'gradle/libs.versions.toml',
    step: 1,
    language: 'toml',
    title: 'Gradle Version Catalog',
    summary: 'Pinned for Gradle 9.9 + JDK 17: AGP 9.5.1, Kotlin 2.4.21, Compose BOM. Supabase-kt/Ktor/Hilt/WorkManager join when their modules land (Steps 3-5).',
    content: libsVersionsToml,
  },
  'settings.gradle.kts': {
    key: 'settings.gradle.kts',
    path: 'settings.gradle.kts',
    step: 1,
    language: 'kotlin',
    title: 'Settings (single-module today)',
    summary: 'Declares :app today; the five :core and four :feature modules from the roadmap join as Steps 3-5 land.',
    content: settingsGradleKts,
  },
  'build.gradle.kts': {
    key: 'build.gradle.kts',
    path: 'build.gradle.kts',
    step: 1,
    language: 'kotlin',
    title: 'Root Gradle Configuration',
    summary: 'Applies shared Android, Kotlin, and Compose compiler plugin aliases centrally.',
    content: rootBuildGradleKts,
  },
  'app/build.gradle.kts': {
    key: 'app/build.gradle.kts',
    path: 'app/build.gradle.kts',
    step: 1,
    language: 'kotlin',
    title: 'App Module Build & BuildConfig',
    summary: 'Compiles against JDK 17 (jvmTarget = 17) and injects Supabase & OAuth IDs from local.properties into BuildConfig.',
    content: appBuildGradleKts,
  },
  'local.properties.example': {
    key: 'local.properties.example',
    path: 'local.properties.example',
    step: 1,
    language: 'properties',
    title: 'Local Secrets Template',
    summary: 'Gitignored key template keeping all Supabase URLs, anon keys, and OAuth client IDs out of version control.',
    content: localPropertiesExample,
  },
  '0001_initial_schema.sql': {
    key: '0001_initial_schema.sql',
    path: 'supabase/migrations/0001_initial_schema.sql',
    step: 2,
    language: 'sql',
    title: 'Supabase Initial Migration & RLS',
    summary: 'Creates enums, profiles, connected_accounts, upload_logs, automatic auth trigger, performance indexes, and strict RLS.',
    content: initialSchemaSql,
  },
};

export const PROJECT_FOLDER_TREE: ProjectTreeNode[] = [
  { path: 'RelayCast/', name: 'RelayCast/', kind: 'folder', depth: 0, layer: 'Root', purpose: 'Android Gradle 9.9 + JDK 17 workspace — :app builds in CI today, modules below are roadmap' },
  { path: 'gradle/libs.versions.toml', name: 'gradle/libs.versions.toml', kind: 'file', depth: 1, layer: 'Build', purpose: 'Centralized Version Catalog (AGP 9.5.1, Kotlin 2.4.21, Compose BOM)', fileKey: 'libs.versions.toml' },
  { path: 'settings.gradle.kts', name: 'settings.gradle.kts', kind: 'file', depth: 1, layer: 'Build', purpose: 'Registers :app today; :core:* and :feature:* join as Steps 3-5 land', fileKey: 'settings.gradle.kts' },
  { path: 'build.gradle.kts', name: 'build.gradle.kts', kind: 'file', depth: 1, layer: 'Build', purpose: 'Top-level plugin declarations (Android, Kotlin, Compose compiler)', fileKey: 'build.gradle.kts' },
  { path: 'local.properties.example', name: 'local.properties.example', kind: 'file', depth: 1, layer: 'Security', purpose: 'Placeholder environment keys read into BuildConfig', fileKey: 'local.properties.example' },
  { path: 'app/', name: 'app/', kind: 'folder', depth: 1, layer: 'Shell', purpose: 'Application entry point (MainActivity) — Hilt root, NavHost, WorkManager arrive with Steps 3-5' },
  { path: 'app/build.gradle.kts', name: 'build.gradle.kts', kind: 'file', depth: 2, layer: 'Shell', purpose: 'JDK 17 compilation + BuildConfig injection from local.properties', fileKey: 'app/build.gradle.kts' },
  { path: 'app/src/main/java/com/relaycast/app/', name: 'src/main/java/com/relaycast/app/', kind: 'folder', depth: 2, layer: 'Shell', purpose: 'MainActivity.kt today; RelayCastApp.kt + NavHost planned' },
  { path: 'core/', name: 'core/', kind: 'folder', depth: 1, layer: 'Core', purpose: 'Shared Clean Architecture layers depended on by all features' },
  { path: 'core/model/', name: 'model/', kind: 'folder', depth: 2, layer: 'Domain', purpose: 'Pure Kotlin models: SocialPlatform, UploadRequest, UploadLog, ConnectedAccount' },
  { path: 'core/security/', name: 'security/', kind: 'folder', depth: 2, layer: 'Security', purpose: 'Android Keystore MasterKey + EncryptedSharedPreferences TokenVault' },
  { path: 'core/network/', name: 'network/', kind: 'folder', depth: 2, layer: 'Network', purpose: 'SupabaseClient provider, Ktor HTTP engine, YouTube v3 & Meta Graph Retrofit APIs' },
  { path: 'core/data/', name: 'data/', kind: 'folder', depth: 2, layer: 'Data', purpose: 'Repository implementations, offline-safe Flow streams, Supabase DTO mappers' },
  { path: 'core/ui/', name: 'ui/', kind: 'folder', depth: 2, layer: 'Design', purpose: 'Pitch-black Material 3 theme, typography tokens, reusable Compose components' },
  { path: 'feature/', name: 'feature/', kind: 'folder', depth: 1, layer: 'Features', purpose: 'Isolated MVVM feature modules with independent UI & ViewModels' },
  { path: 'feature/auth/', name: 'auth/', kind: 'folder', depth: 2, layer: 'Feature', purpose: 'Splash, Google Credential Manager IDToken -> Supabase Auth, session refresh' },
  { path: 'feature/accounts/', name: 'accounts/', kind: 'folder', depth: 2, layer: 'Feature', purpose: 'OAuth PKCE Custom Tabs, Telegram Bot linking, persistent WebView & Share Intent' },
  { path: 'feature/upload/', name: 'upload/', kind: 'folder', depth: 2, layer: 'Feature', purpose: 'Media3 picker, single-command form, overrides, HiltWorker multi-platform queue' },
  { path: 'feature/analytics/', name: 'analytics/', kind: 'folder', depth: 2, layer: 'Feature', purpose: 'Unified dashboard, live upload_logs status badges, aggregated API metrics' },
  { path: 'supabase/', name: 'supabase/', kind: 'folder', depth: 1, layer: 'Backend', purpose: 'PostgreSQL migrations, RLS policies, and Edge Functions for token exchange' },
  { path: 'supabase/migrations/0001_initial_schema.sql', name: 'migrations/0001_initial_schema.sql', kind: 'file', depth: 2, layer: 'Backend', purpose: 'profiles, connected_accounts, upload_logs + triggers + RLS', fileKey: '0001_initial_schema.sql' },
];

export const SCHEMA_TABLES: SchemaTableDoc[] = [
  {
    name: 'profiles',
    description: 'User account profile synced automatically on Google Sign-In via auth.users trigger.',
    rlsSummary: 'SELECT, INSERT, UPDATE restricted to auth.uid() = id. Direct DELETE blocked (cascade only).',
    indexes: ['PRIMARY KEY (id)'],
    columns: [
      { name: 'id', type: 'uuid', constraints: 'PK, FK -> auth.users(id) ON DELETE CASCADE', note: 'Matches Supabase Auth UID' },
      { name: 'email', type: 'text', constraints: 'NOT NULL', note: 'Verified Google email' },
      { name: 'full_name', type: 'text', constraints: 'NULLABLE', note: 'Populated from Google IDToken metadata' },
      { name: 'avatar_url', type: 'text', constraints: 'NULLABLE', note: 'Profile photo URL' },
      { name: 'default_hashtags', type: 'text[]', constraints: "NOT NULL DEFAULT '{}'", note: 'Reusable creator hashtag presets' },
      { name: 'created_at / updated_at', type: 'timestamptz', constraints: 'NOT NULL DEFAULT UTC now()', note: 'Auto-maintained by trigger' },
    ],
  },
  {
    name: 'connected_accounts',
    description: 'Metadata for linked OAuth APIs, Bot APIs, and restricted-API WebView / Share-Intent fallbacks.',
    rlsSummary: 'Full CRUD (SELECT, INSERT, UPDATE, DELETE) restricted strictly to auth.uid() = user_id.',
    indexes: [
      'UNIQUE (user_id, platform, platform_account_id)',
      'idx_connected_accounts_user_id (user_id)',
      'idx_connected_accounts_status (user_id, token_status)',
    ],
    columns: [
      { name: 'id', type: 'uuid', constraints: 'PK DEFAULT gen_random_uuid()', note: 'Row identifier' },
      { name: 'user_id', type: 'uuid', constraints: 'NOT NULL FK -> profiles(id) CASCADE', note: 'RLS ownership column' },
      { name: 'platform', type: 'social_platform', constraints: 'NOT NULL ENUM', note: 'YouTube, Instagram, Facebook, X, LinkedIn, Telegram, Snapchat, Moj, Josh, WhatsApp' },
      { name: 'platform_account_id', type: 'text', constraints: 'NOT NULL', note: 'External channel / page / handle ID' },
      { name: 'account_handle', type: 'text', constraints: 'NOT NULL', note: 'Display handle (e.g. @studio)' },
      { name: 'connection_method', type: 'connection_method', constraints: "NOT NULL DEFAULT 'oauth_api'", note: 'oauth_api | bot_api | webview_fallback | share_intent' },
      { name: 'token_status', type: 'token_status', constraints: "NOT NULL DEFAULT 'active'", note: 'Tracks active / expiring_soon / expired / session_cookie' },
      { name: 'token_expires_at', type: 'timestamptz', constraints: 'NULLABLE', note: 'Used by WorkManager proactive token refresh' },
      { name: 'keystore_alias', type: 'text', constraints: 'NULLABLE', note: 'Alias inside on-device EncryptedSharedPreferences (no raw tokens in DB)' },
      { name: 'encrypted_token_ref', type: 'text', constraints: 'NULLABLE', note: 'Optional Supabase Vault secret ID for server-side refresh' },
      { name: 'follower_count', type: 'bigint', constraints: 'NOT NULL DEFAULT 0 CHECK >= 0', note: 'Cached metric from platform API' },
    ],
  },
  {
    name: 'upload_logs',
    description: 'Unified history and live WorkManager progress state for every cross-platform publish job.',
    rlsSummary: 'Full CRUD (SELECT, INSERT, UPDATE, DELETE) restricted strictly to auth.uid() = user_id.',
    indexes: [
      'idx_upload_logs_user_created (user_id, created_at DESC)',
      'idx_upload_logs_batch_id (batch_id)',
      'idx_upload_logs_status (user_id, status)',
    ],
    columns: [
      { name: 'id', type: 'uuid', constraints: 'PK DEFAULT gen_random_uuid()', note: 'Per-platform job record ID' },
      { name: 'user_id', type: 'uuid', constraints: 'NOT NULL FK -> profiles(id) CASCADE', note: 'RLS ownership column' },
      { name: 'account_id', type: 'uuid', constraints: 'FK -> connected_accounts(id) SET NULL', note: 'Preserves log if account unlinked' },
      { name: 'batch_id', type: 'uuid', constraints: 'NOT NULL DEFAULT gen_random_uuid()', note: 'Groups platforms from one Single-Command publish' },
      { name: 'work_manager_id', type: 'text', constraints: 'NULLABLE', note: 'Android WorkManager UUID string' },
      { name: 'platform', type: 'social_platform', constraints: 'NOT NULL ENUM', note: 'Target destination platform' },
      { name: 'title / caption / hashtags', type: 'text / text[]', constraints: 'NOT NULL', note: 'Resolved publish copy' },
      { name: 'platform_overrides', type: 'jsonb', constraints: "NOT NULL DEFAULT '{}'", note: 'Per-platform custom title/tags/privacy overrides' },
      { name: 'status / progress_pct', type: 'upload_status / smallint', constraints: 'progress 0..100', note: 'Live WorkManager state & percent complete' },
      { name: 'retry_count / error_message', type: 'smallint / text', constraints: 'retry_count >= 0', note: 'Exponential backoff retry telemetry' },
      { name: 'views_count / likes_count', type: 'bigint', constraints: 'DEFAULT 0 CHECK >= 0', note: 'Aggregated analytics where supported' },
    ],
  },
];
