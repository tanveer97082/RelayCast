/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Code2, LayoutDashboard, Link2, Shield, Upload } from 'lucide-react';
import { AccountsView } from './components/AccountsView';
import { AuthPreviewView } from './components/AuthPreviewView';
import { BlueprintView } from './components/BlueprintView';
import { OverviewView } from './components/OverviewView';
import { UploadView } from './components/UploadView';
import {
  INITIAL_CONNECTED_ACCOUNTS,
  INITIAL_UPLOAD_LOGS,
  INITIAL_USER_PROFILE,
  SAMPLE_MEDIA_ASSETS,
} from './data/seedData';
import { resolvePlatformHashtags } from './utils/uploaderLogic';
import type {
  AppSection,
  ConnectedAccount,
  MediaAsset,
  PlatformOverride,
  SocialPlatformId,
  UploadLog,
  UserProfile,
} from './types';

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'overview', label: 'Overview' },
  { id: 'upload', label: 'Upload' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'auth', label: 'Auth' },
];

export default function App() {
  const [section, setSection] = useState<AppSection>('blueprint');
  const [user, setUser] = useState<UserProfile | null>(INITIAL_USER_PROFILE);
  const [accounts, setAccounts] = useState<ConnectedAccount[]>(INITIAL_CONNECTED_ACCOUNTS);
  const [uploads, setUploads] = useState<UploadLog[]>(INITIAL_UPLOAD_LOGS);

  const hasActiveJobs = uploads.some(
    (u) => u.status === 'queued' || u.status === 'uploading'
  );

  // Advance simulated WorkManager background upload progress cleanly
  useEffect(() => {
    if (!hasActiveJobs) return;

    const timer = window.setInterval(() => {
      setUploads((prev) =>
        prev.map((job) => {
          if (job.status === 'queued') {
            return { ...job, status: 'uploading', progress: 18 };
          }
          if (job.status === 'uploading') {
            const nextProgress = Math.min(100, job.progress + 22);
            if (nextProgress >= 100) {
              return {
                ...job,
                status: 'published',
                progress: 100,
                updatedAt: 'Just now',
                views: job.views > 0 ? job.views : 124,
                likes: job.likes > 0 ? job.likes : 14,
              };
            }
            return { ...job, progress: nextProgress };
          }
          return job;
        })
      );
    }, 900);

    return () => window.clearInterval(timer);
  }, [hasActiveJobs]);

  const handlePublishBatch = (payload: {
    title: string;
    caption: string;
    hashtags: string[];
    media: MediaAsset;
    platforms: SocialPlatformId[];
    overrides: Partial<Record<SocialPlatformId, PlatformOverride>>;
  }) => {
    const uid = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const batchId = `batch-${uid}`;
    const newLogs: UploadLog[] = payload.platforms.map((platformId, index) => {
      const account = accounts.find((a) => a.platform === platformId);
      const override = payload.overrides[platformId];
      const finalTitle = override?.title?.trim() || payload.title;
      const finalHashtags = resolvePlatformHashtags(payload.hashtags, override?.hashtags);
      return {
        id: `upl-${uid}-${index}`,
        batchId,
        platform: platformId,
        platformName: account?.displayName ?? platformId,
        title: finalTitle,
        caption: payload.caption,
        hashtags: finalHashtags,
        mediaFilename: payload.media.filename,
        mediaType: payload.media.mediaType,
        aspectRatio: payload.media.aspectRatio,
        durationSec: payload.media.durationSec,
        thumbnailUrl: payload.media.thumbnailUrl,
        status: 'queued',
        progress: 6,
        retryCount: 0,
        views: 0,
        likes: 0,
        createdAt: 'Just now',
        updatedAt: 'Just now',
      };
    });

    setUploads((prev) => [...newLogs, ...prev]);
  };

  const handleRetryUpload = (id: string) => {
    setUploads((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'uploading',
              progress: 24,
              retryCount: item.retryCount + 1,
              errorMessage: undefined,
              updatedAt: 'Retrying...',
            }
          : item
      )
    );
  };

  const handleToggleAccountConnection = (accountId: string) => {
    setAccounts((prev) =>
      prev.map((acct) => {
        if (acct.id !== accountId) return acct;
        if (acct.tokenStatus === 'disconnected' || acct.tokenStatus === 'revoked') {
          return {
            ...acct,
            tokenStatus: 'active',
            tokenExpiresAt: 'Expires in 60d',
            keystoreAlias: `rc_keystore_${acct.platform}`,
          };
        }
        return {
          ...acct,
          tokenStatus: 'disconnected',
          tokenExpiresAt: null,
          keystoreAlias: null,
        };
      })
    );
  };

  const handleRefreshAccountToken = (accountId: string) => {
    setAccounts((prev) =>
      prev.map((acct) =>
        acct.id === accountId
          ? {
              ...acct,
              tokenStatus: 'active',
              tokenExpiresAt: 'Refreshed · 60d',
            }
          : acct
      )
    );
  };

  const handleSignInGoogle = () => {
    setUser({
      ...INITIAL_USER_PROFILE,
      lastRefreshedAt: 'Just now',
    });
  };

  const handleRefreshSession = () => {
    setUser((prev) =>
      prev
        ? {
            ...prev,
            lastRefreshedAt: 'Just now (JWT rotated)',
            sessionExpiresAt: 'Expires in 24h',
          }
        : null
    );
  };

  const handleSignOut = () => {
    setUser(null);
  };

  return (
    <div className="min-h-screen bg-black text-white pb-20 md:pb-12">
      {/* Top Bar Contract: 1-line Brand — 5 single-line nav links — 1 primary CTA */}
      <header className="sticky top-0 z-30 border-b border-zinc-900 bg-black/95 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-7xl items-center justify-between gap-8 px-4 sm:h-16 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setSection('blueprint')}
            className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            RelayCast
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setSection(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-white underline decoration-white underline-offset-8'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setSection(section === 'upload' ? 'blueprint' : 'upload')}
              className="min-h-[36px] rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black whitespace-nowrap shrink-0 transition-colors hover:bg-zinc-200"
            >
              {section === 'upload' ? 'View Blueprint' : 'New Upload'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {section === 'blueprint' && <BlueprintView />}
        {section === 'overview' && (
          <OverviewView
            accounts={accounts}
            uploads={uploads}
            onRetryUpload={handleRetryUpload}
            onNavigateUpload={() => setSection('upload')}
            onNavigateAccounts={() => setSection('accounts')}
          />
        )}
        {section === 'upload' && (
          <UploadView
            mediaLibrary={SAMPLE_MEDIA_ASSETS}
            accounts={accounts}
            activeQueue={uploads}
            onPublishBatch={handlePublishBatch}
            onRetryUpload={handleRetryUpload}
          />
        )}
        {section === 'accounts' && (
          <AccountsView
            accounts={accounts}
            onToggleConnection={handleToggleAccountConnection}
            onRefreshToken={handleRefreshAccountToken}
          />
        )}
        {section === 'auth' && (
          <AuthPreviewView
            user={user}
            onSignInGoogle={handleSignInGoogle}
            onRefreshSession={handleRefreshSession}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (56px height; 52px + 56px = 108px < 15% of 844px mobile viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-5 items-center border-t border-zinc-900 bg-black/95 backdrop-blur-md md:hidden"
      >
        {(
          [
            { id: 'blueprint', label: 'Blueprint', icon: Code2 },
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'upload', label: 'Upload', icon: Upload },
            { id: 'accounts', label: 'Accounts', icon: Link2 },
            { id: 'auth', label: 'Auth', icon: Shield },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => setSection(tab.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                isActive ? 'text-white' : 'text-zinc-500'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
