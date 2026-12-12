import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Upload,
} from 'lucide-react';
import type { ConnectedAccount, UploadLog, UploadStatus } from '../types';
import {
  computeAggregatedMetrics,
  formatCompactNumber,
  formatDuration,
} from '../utils/uploaderLogic';

interface OverviewViewProps {
  accounts: ConnectedAccount[];
  uploads: UploadLog[];
  onRetryUpload: (id: string) => void;
  onNavigateUpload: () => void;
  onNavigateAccounts: () => void;
}

type StatusFilter = 'all' | UploadStatus;

export function OverviewView({
  accounts,
  uploads,
  onRetryUpload,
  onNavigateUpload,
  onNavigateAccounts,
}: OverviewViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const metrics = useMemo(
    () => computeAggregatedMetrics(accounts, uploads),
    [accounts, uploads]
  );

  const filteredUploads = useMemo(() => {
    return uploads.filter((item) => {
      if (statusFilter === 'uploading') {
        if (item.status !== 'uploading' && item.status !== 'queued') {
          return false;
        }
      } else if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.platformName.toLowerCase().includes(q) ||
          item.hashtags.some((h) => h.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [uploads, statusFilter, searchQuery]);

  return (
    <div className="space-y-10">
      {/* Page Title */}
      <section className="flex flex-col gap-4 border-b border-zinc-900 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-400">
            Unified Analytics &amp; WorkManager Telemetry Preview
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Home Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={onNavigateUpload}
          className="hidden sm:inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-[#0A0A0C] px-4 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:border-white"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          New Cross-Platform Upload
        </button>
      </section>

      {/* 4-Column Tabular KPI Strip */}
      <section
        aria-label="Aggregated analytics summary"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-zinc-800 bg-[#070709] p-5">
          <p className="text-xs text-zinc-400">Aggregated Views</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatCompactNumber(metrics.totalViews)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            YouTube · Instagram · Facebook APIs
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#070709] p-5">
          <p className="text-xs text-zinc-400">Total Likes</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatCompactNumber(metrics.totalLikes)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Across {metrics.publishedCount} published items
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#070709] p-5">
          <p className="text-xs text-zinc-400">Combined Audience</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatCompactNumber(metrics.totalFollowers)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {metrics.connectedCount} of {metrics.totalPlatforms} platforms linked
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#070709] p-5">
          <p className="text-xs text-zinc-400">Queue Health</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {metrics.activeQueueCount} active
          </p>
          <p
            className={`mt-1 text-xs ${
              metrics.failedCount > 0 ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {metrics.failedCount > 0
              ? `${metrics.failedCount} failed job awaiting retry`
              : 'All recent background jobs healthy'}
          </p>
        </div>
      </section>

      {/* Main Split: Recent Uploads Table + Connected Accounts Status */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Recent Uploads (upload_logs mirror) */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold text-white">
              Recent Uploads (<span className="font-mono text-sm text-zinc-400">upload_logs</span>)
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search uploads"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter title or platform..."
                  className="min-h-[38px] w-48 rounded-lg border border-zinc-800 bg-[#070709] pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-white focus:outline-none sm:w-56"
                />
              </div>
            </div>
          </div>

          {/* Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter uploads by status"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {(
              [
                { id: 'all', label: `All (${uploads.length})` },
                { id: 'uploading', label: `Uploading (${metrics.activeQueueCount})` },
                { id: 'published', label: `Published (${metrics.publishedCount})` },
                { id: 'failed', label: `Failed (${metrics.failedCount})` },
                { id: 'cancelled', label: `Cancelled (${metrics.cancelledCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[36px] shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  statusFilter === tab.id
                    ? 'border-white bg-white text-black'
                    : 'border-zinc-800 bg-[#070709] text-zinc-400 hover:border-zinc-600 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Upload List / Table */}
          {filteredUploads.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-[#070709] p-10 text-center">
              <p className="text-sm font-medium text-white">No uploads match this filter</p>
              <p className="mt-1 text-xs text-zinc-400">
                Clear the search filter or start a new multi-platform publish command.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="mt-4 min-h-[38px] rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium text-white hover:border-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-900 rounded-xl border border-zinc-800 bg-[#070709]">
              {filteredUploads.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-md border border-zinc-800 bg-zinc-950">
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium text-white">{item.title}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
                        <span className="text-zinc-200">{item.platformName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.aspectRatio}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDuration(item.durationSec)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.updatedAt}</span>
                      </div>

                      {item.status === 'uploading' || item.status === 'queued' ? (
                        <div className="pt-1.5">
                          <div className="h-1.5 w-52 overflow-hidden rounded-full bg-zinc-900">
                            <div
                              className="h-full bg-blue-500 transition-all duration-200"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                        </div>
                      ) : null}

                      {item.status === 'failed' && item.errorMessage ? (
                        <p className="text-xs text-red-400">{item.errorMessage}</p>
                      ) : null}
                    </div>
                  </div>

                  {/* Right Status & Action */}
                  <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium">
                      {item.status === 'published' && (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                          <span className="text-emerald-400">Published</span>
                        </>
                      )}
                      {(item.status === 'uploading' || item.status === 'queued') && (
                        <>
                          <Clock className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                          <span className="font-mono text-blue-400 tabular-nums">
                            {item.status === 'queued' ? 'Queued' : `Uploading ${item.progress}%`}
                          </span>
                        </>
                      )}
                      {item.status === 'failed' && (
                        <>
                          <AlertCircle className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                          <span className="text-red-400">Failed</span>
                        </>
                      )}
                      {item.status === 'cancelled' && (
                        <>
                          <Ban className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                          <span className="text-zinc-500">Cancelled</span>
                        </>
                      )}
                    </div>

                    {item.status === 'published' ? (
                      <p className="font-mono text-xs text-zinc-400 tabular-nums">
                        {formatCompactNumber(item.views)} views · {formatCompactNumber(item.likes)} likes
                      </p>
                    ) : item.status === 'failed' ? (
                      <button
                        type="button"
                        onClick={() => onRetryUpload(item.id)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-zinc-700 bg-black px-3 py-1 text-xs font-medium text-white transition-colors hover:border-white"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        Retry Upload
                      </button>
                    ) : item.status === 'cancelled' ? (
                      <span className="font-mono text-xs text-zinc-500">Job cancelled</span>
                    ) : (
                      <span className="font-mono text-xs text-zinc-500">WorkManager active</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Linked Accounts Health Column */}
        <div className="space-y-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Linked Accounts</h2>
            <button
              type="button"
              onClick={onNavigateAccounts}
              className="text-xs font-medium text-zinc-400 underline-offset-4 hover:text-white hover:underline"
            >
              Manage All
            </button>
          </div>

          <div className="divide-y divide-zinc-900 rounded-xl border border-zinc-800 bg-[#070709]">
            {accounts.map((account) => {
              const statusLabel =
                account.tokenStatus === 'active'
                  ? 'Connected'
                  : account.tokenStatus === 'expiring_soon'
                    ? 'Expiring'
                    : account.tokenStatus === 'expired'
                      ? 'Expired'
                      : account.tokenStatus === 'revoked'
                        ? 'Revoked'
                        : account.tokenStatus === 'session_cookie'
                          ? 'Fallback'
                          : 'Disconnected';

              const statusColor =
                account.tokenStatus === 'active'
                  ? 'text-emerald-400'
                  : account.tokenStatus === 'expiring_soon'
                    ? 'text-amber-400'
                    : account.tokenStatus === 'expired' || account.tokenStatus === 'revoked'
                      ? 'text-red-400'
                      : account.tokenStatus === 'session_cookie'
                        ? 'text-blue-400'
                        : 'text-zinc-500';

              return (
                <div
                  key={account.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-white">
                      {account.displayName}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {account.tokenStatus === 'disconnected' ||
                      account.tokenStatus === 'revoked'
                        ? account.apiLabel
                        : `${account.handle} · ${account.tokenExpiresAt ?? ''}`}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`text-xs font-medium ${statusColor}`}>{statusLabel}</p>
                    {account.followers > 0 &&
                      account.tokenStatus !== 'disconnected' &&
                      account.tokenStatus !== 'revoked' && (
                      <p className="font-mono text-xs text-zinc-500 tabular-nums">
                        {formatCompactNumber(account.followers)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
