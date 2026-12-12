import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Film,
  Info,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import type {
  ConnectedAccount,
  MediaAsset,
  PlatformOverride,
  SocialPlatformId,
  UploadLog,
} from '../types';
import {
  checkPlatformCompatibility,
  formatDuration,
  parseHashtags,
  validateUploadForm,
} from '../utils/uploaderLogic';

interface UploadViewProps {
  mediaLibrary: MediaAsset[];
  accounts: ConnectedAccount[];
  activeQueue: UploadLog[];
  onPublishBatch: (payload: {
    title: string;
    caption: string;
    hashtags: string[];
    media: MediaAsset;
    platforms: SocialPlatformId[];
    overrides: Partial<Record<SocialPlatformId, PlatformOverride>>;
  }) => void;
  onRetryUpload: (id: string) => void;
}

export function UploadView({
  mediaLibrary,
  accounts,
  activeQueue,
  onPublishBatch,
  onRetryUpload,
}: UploadViewProps) {
  const [selectedMedia, setSelectedMedia] = useState<MediaAsset | null>(mediaLibrary[0] ?? null);
  const [customAsset, setCustomAsset] = useState<MediaAsset | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [rawHashtags, setRawHashtags] = useState('#cinematography #behindthescenes #reels');
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatformId[]>([
    'youtube_shorts',
    'instagram_reels',
    'x_twitter',
  ]);
  const [showOverrides, setShowOverrides] = useState(false);
  const [overrides, setOverrides] = useState<
    Partial<Record<SocialPlatformId, PlatformOverride>>
  >({});
  const [validationErrors, setValidationErrors] = useState<{
    title?: string;
    media?: string;
    platforms?: string;
  }>({});
  const [lastSubmittedSummary, setLastSubmittedSummary] = useState<string | null>(null);

  const connectedAccounts = useMemo(
    () => accounts.filter((a) => a.tokenStatus !== 'disconnected' && a.tokenStatus !== 'revoked'),
    [accounts]
  );

  useEffect(() => {
    const connectedIds = new Set(connectedAccounts.map((a) => a.platform));
    setSelectedPlatforms((prev) => prev.filter((id) => connectedIds.has(id)));
  }, [connectedAccounts]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const parsedTags = useMemo(() => parseHashtags(rawHashtags), [rawHashtags]);

  const compatibilityIssues = useMemo(
    () => checkPlatformCompatibility(selectedMedia, selectedPlatforms),
    [selectedMedia, selectedPlatforms]
  );

  const togglePlatform = (platformId: SocialPlatformId) => {
    setValidationErrors((prev) => ({ ...prev, platforms: undefined }));
    setSelectedPlatforms((prev) =>
      prev.includes(platformId)
        ? prev.filter((id) => id !== platformId)
        : [...prev, platformId]
    );
  };

  const handleLocalFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    const isImage = file.type.startsWith('image/');
    const sizeMb = Number((file.size / (1024 * 1024)).toFixed(2));
    const fallbackThumb = mediaLibrary[0]?.thumbnailUrl ?? '';

    if (isImage) {
      const previewUrl = URL.createObjectURL(file);
      objectUrlRef.current = previewUrl;
      const localMedia: MediaAsset = {
        id: `local-${Date.now()}`,
        filename: file.name,
        mediaType: 'image',
        aspectRatio: '1:1',
        durationSec: 0,
        sizeMb,
        resolution: 'Image',
        thumbnailUrl: previewUrl,
      };
      setCustomAsset(localMedia);
      setSelectedMedia(localMedia);
      setValidationErrors((prev) => ({ ...prev, media: undefined }));
      return;
    }

    const videoUrl = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    const finalizeVideo = (durationSec: number, width: number, height: number) => {
      URL.revokeObjectURL(videoUrl);
      const isPortrait = height > width;
      const isSquare = width > 0 && width === height;
      const aspectRatio = isSquare ? '1:1' : isPortrait ? '9:16' : '16:9';
      const localMedia: MediaAsset = {
        id: `local-${Date.now()}`,
        filename: file.name,
        mediaType: isPortrait ? 'reel' : 'video',
        aspectRatio,
        durationSec: Math.round(durationSec),
        sizeMb,
        resolution: width && height ? `${width} × ${height}` : 'Video',
        thumbnailUrl: fallbackThumb,
      };
      setCustomAsset(localMedia);
      setSelectedMedia(localMedia);
      setValidationErrors((prev) => ({ ...prev, media: undefined }));
    };
    probe.onloadedmetadata = () =>
      finalizeVideo(Number.isFinite(probe.duration) ? probe.duration : 0, probe.videoWidth, probe.videoHeight);
    probe.onerror = () => finalizeVideo(0, 0, 0);
    probe.src = videoUrl;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateUploadForm({
      title,
      caption,
      rawHashtags,
      media: selectedMedia,
      selectedPlatforms,
      overrides,
    });

    if (!check.valid || !selectedMedia) {
      setValidationErrors(check.errors);
      setLastSubmittedSummary(null);
      return;
    }

    setValidationErrors({});
    onPublishBatch({
      title: title.trim(),
      caption: caption.trim(),
      hashtags: parsedTags,
      media: selectedMedia,
      platforms: selectedPlatforms,
      overrides,
    });
    setLastSubmittedSummary(
      `Enqueued ${selectedPlatforms.length} background WorkManager job${
        selectedPlatforms.length === 1 ? '' : 's'
      } for "${title.trim()}".`
    );
    setTitle('');
    setCaption('');
    setOverrides({});
  };

  const allMediaChoices = customAsset ? [customAsset, ...mediaLibrary] : mediaLibrary;

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="border-b border-zinc-900 pb-6">
        <p className="text-xs text-zinc-400">
          Single-Command Cross-Platform Publisher · Android WorkManager Queue
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Unified Upload Dashboard
        </h1>
      </section>

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Media Picker + Metadata Check + Active Queue */}
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">1. Media Asset &amp; Metadata</h2>
              <label className="cursor-pointer text-xs font-medium text-zinc-300 underline underline-offset-4 hover:text-white">
                Pick Device File
                <input
                  type="file"
                  accept="video/*,image/*"
                  onChange={handleLocalFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            {/* Preview Frame */}
            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#070709]">
              <div className="relative flex h-64 items-center justify-center bg-black">
                {selectedMedia ? (
                  <>
                    <img
                      src={selectedMedia.thumbnailUrl}
                      alt={selectedMedia.filename}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover opacity-90"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/75 to-transparent p-4">
                      <p className="truncate font-mono text-xs font-medium text-white">
                        {selectedMedia.filename}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-zinc-300 tabular-nums">
                        {selectedMedia.aspectRatio} · {selectedMedia.resolution} ·{' '}
                        {selectedMedia.durationSec > 0
                          ? formatDuration(selectedMedia.durationSec)
                          : 'Still Image'}{' '}
                        · {selectedMedia.sizeMb} MB
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-zinc-500">Pick a device file to preview media.</p>
                )}
              </div>

              {/* Sample Media Switcher */}
              <div className="grid grid-cols-3 gap-2 border-t border-zinc-800 p-3">
                {allMediaChoices.slice(0, 3).map((asset) => {
                  const isActive = selectedMedia?.id === asset.id;
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => setSelectedMedia(asset)}
                      className={`flex flex-col items-start rounded-lg border p-2 text-left transition-colors ${
                        isActive
                          ? 'border-white bg-zinc-900'
                          : 'border-zinc-800 bg-black hover:border-zinc-600'
                      }`}
                    >
                      <span className="flex items-center gap-1 font-mono text-xs text-white">
                        <Film className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                        {asset.aspectRatio}
                      </span>
                      <span className="mt-0.5 w-full truncate text-[11px] text-zinc-400">
                        {asset.mediaType} · {formatDuration(asset.durationSec)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Background WorkManager Queue */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Background Upload Queue</h2>
              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                {activeQueue.length} tracked
              </span>
            </div>

            {activeQueue.length === 0 ? (
              <div className="rounded-xl border border-zinc-800 bg-[#070709] p-5 text-xs text-zinc-400">
                No active background jobs. Submit the single-command form to dispatch parallel
                WorkManager upload tasks.
              </div>
            ) : (
              <div className="divide-y divide-zinc-900 rounded-xl border border-zinc-800 bg-[#070709]">
                {activeQueue.slice(0, 5).map((job) => (
                  <div key={job.id} className="space-y-2 p-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-white">
                        {job.platformName} · {job.title}
                      </span>
                      <span
                        className={`shrink-0 font-mono tabular-nums ${
                          job.status === 'published'
                            ? 'text-emerald-400'
                            : job.status === 'failed'
                              ? 'text-red-400'
                              : job.status === 'cancelled'
                                ? 'text-zinc-500'
                                : 'text-blue-400'
                        }`}
                      >
                        {job.status === 'published'
                          ? 'Published'
                          : job.status === 'failed'
                            ? 'Failed'
                            : job.status === 'cancelled'
                              ? 'Cancelled'
                              : `${job.progress}%`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                      <div
                        className={`h-full transition-all duration-200 ${
                          job.status === 'published'
                            ? 'bg-emerald-500'
                            : job.status === 'failed'
                              ? 'bg-red-500'
                              : job.status === 'cancelled'
                                ? 'bg-zinc-600'
                                : 'bg-blue-500'
                        }`}
                        style={{ width: `${job.progress}%` }}
                      />
                    </div>
                    {job.status === 'failed' && (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="truncate text-[11px] text-red-400">
                          {job.errorMessage}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRetryUpload(job.id)}
                          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-white underline underline-offset-2"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          Retry
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                {activeQueue.length > 5 && (
                  <p className="px-3.5 py-2 text-[11px] text-zinc-500">
                    Showing latest 5 of {activeQueue.length} jobs (view all in Overview).
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Single-Command Form + Platform Selector + Overrides */}
        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-4 rounded-xl border border-zinc-800 bg-[#070709] p-6">
            <h2 className="text-sm font-semibold text-white">2. Single-Command Copy &amp; Tags</h2>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="upload-title" className="text-xs font-medium text-zinc-300">
                  Unified Title
                </label>
                <span className="font-mono text-xs text-zinc-500 tabular-nums">
                  {title.length}/100
                </span>
              </div>
              <input
                id="upload-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (validationErrors.title) {
                    setValidationErrors((prev) => ({ ...prev, title: undefined }));
                  }
                }}
                placeholder="e.g. Behind the Scenes: Single Key Light Setup"
                className="min-h-[42px] w-full rounded-lg border border-zinc-800 bg-black px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
              />
              {validationErrors.title && (
                <p role="alert" className="mt-1.5 text-xs text-red-400">
                  {validationErrors.title}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="upload-caption"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Caption / Description
              </label>
              <textarea
                id="upload-caption"
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write one description distributed to YouTube, Instagram, Facebook, X, and Telegram..."
                className="w-full rounded-lg border border-zinc-800 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="upload-hashtags"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Hashtags (space or comma separated)
              </label>
              <input
                id="upload-hashtags"
                type="text"
                value={rawHashtags}
                onChange={(e) => setRawHashtags(e.target.value)}
                placeholder="#shorts #reels #filmmaking"
                className="min-h-[42px] w-full rounded-lg border border-zinc-800 bg-black px-3.5 py-2 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
              />
              {parsedTags.length > 0 && (
                <p className="mt-1.5 font-mono text-xs text-zinc-400">
                  Normalized: {parsedTags.join(' · ')}
                </p>
              )}
            </div>
          </div>

          {/* 3. Smart Platform Selector */}
          <div className="space-y-4 rounded-xl border border-zinc-800 bg-[#070709] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">3. Destination Platforms</h2>
              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                {selectedPlatforms.length} selected
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {connectedAccounts.map((acct) => {
                const isSelected = selectedPlatforms.includes(acct.platform);
                return (
                  <button
                    key={acct.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => togglePlatform(acct.platform)}
                    className={`flex min-h-[48px] items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-white bg-white text-black'
                        : 'border-zinc-800 bg-black text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{acct.displayName}</p>
                      <p
                        className={`truncate text-[11px] ${
                          isSelected ? 'text-zinc-700' : 'text-zinc-500'
                        }`}
                      >
                        {acct.handle} ·{' '}
                        {acct.connectionMethod === 'oauth_api'
                          ? 'OAuth API'
                          : acct.connectionMethod === 'bot_api'
                            ? 'Bot API'
                            : 'Fallback'}
                      </p>
                    </div>
                    <span
                      className={`ml-2 shrink-0 font-mono text-[11px] ${
                        isSelected ? 'text-black' : 'text-zinc-500'
                      }`}
                    >
                      {isSelected ? 'Active' : 'Off'}
                    </span>
                  </button>
                );
              })}
            </div>

            {validationErrors.platforms && (
              <p role="alert" className="text-xs text-red-400">
                {validationErrors.platforms}
              </p>
            )}

            {/* Compatibility Advisories */}
            {compatibilityIssues.length > 0 && (
              <div className="space-y-2 border-t border-zinc-900 pt-4">
                {compatibilityIssues.map((issue, idx) => (
                  <div
                    key={`${issue.platform}-${idx}`}
                    className="flex items-start gap-2.5 text-xs"
                  >
                    {issue.severity === 'warning' ? (
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <Info
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={
                        issue.severity === 'warning' ? 'text-amber-300' : 'text-zinc-300'
                      }
                    >
                      {issue.message}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Expandable Platform-Specific Overrides */}
            <div className="border-t border-zinc-900 pt-4">
              <button
                type="button"
                aria-expanded={showOverrides}
                onClick={() => setShowOverrides((prev) => !prev)}
                className="flex w-full items-center justify-between py-1 text-left text-xs font-medium text-zinc-300 hover:text-white"
              >
                <span>Platform-Specific Title &amp; Tag Overrides (Optional)</span>
                {showOverrides ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {showOverrides && selectedPlatforms.length > 0 && (
                <div className="mt-3 space-y-3">
                  {selectedPlatforms.map((platformId) => {
                    const account = accounts.find((a) => a.platform === platformId);
                    const current = overrides[platformId] ?? {};
                    return (
                      <div
                        key={platformId}
                        className="grid grid-cols-1 gap-2 rounded-lg border border-zinc-800 bg-black p-3 sm:grid-cols-2"
                      >
                        <div>
                          <label
                            htmlFor={`override-title-${platformId}`}
                            className="mb-1 block text-[11px] text-zinc-400"
                          >
                            {account?.displayName} Custom Title
                          </label>
                          <input
                            id={`override-title-${platformId}`}
                            type="text"
                            value={current.title ?? ''}
                            onChange={(e) =>
                              setOverrides((prev) => ({
                                ...prev,
                                [platformId]: { ...prev[platformId], title: e.target.value },
                              }))
                            }
                            placeholder="Inherits unified title"
                            className="min-h-[36px] w-full rounded border border-zinc-800 bg-[#0A0A0C] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`override-tags-${platformId}`}
                            className="mb-1 block text-[11px] text-zinc-400"
                          >
                            {account?.displayName} Extra Tags
                          </label>
                          <input
                            id={`override-tags-${platformId}`}
                            type="text"
                            value={current.hashtags ?? ''}
                            onChange={(e) =>
                              setOverrides((prev) => ({
                                ...prev,
                                [platformId]: { ...prev[platformId], hashtags: e.target.value },
                              }))
                            }
                            placeholder="#platformspecific"
                            className="min-h-[36px] w-full rounded border border-zinc-800 bg-[#0A0A0C] px-2.5 py-1.5 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Submit Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-zinc-400">
              {lastSubmittedSummary ? (
                <span className="text-emerald-400">{lastSubmittedSummary}</span>
              ) : (
                <span>
                  Dispatches isolated <code className="text-zinc-200">WorkManager</code> workers
                  with automatic retry on network error.
                </span>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-black whitespace-nowrap transition-colors hover:bg-zinc-200"
            >
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
              Publish to {selectedPlatforms.length}{' '}
              {selectedPlatforms.length === 1 ? 'Platform' : 'Platforms'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
