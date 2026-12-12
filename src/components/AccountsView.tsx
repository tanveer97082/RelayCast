import { useEffect, useState } from 'react';
import {
  Globe,
  KeyRound,
  Link2,
  RefreshCw,
  Share2,
  ShieldCheck,
  Unlink,
  X,
} from 'lucide-react';
import type { ConnectedAccount } from '../types';
import { formatCompactNumber } from '../utils/uploaderLogic';

interface AccountsViewProps {
  accounts: ConnectedAccount[];
  onToggleConnection: (accountId: string) => void;
  onRefreshToken: (accountId: string) => void;
}

export function AccountsView({
  accounts,
  onToggleConnection,
  onRefreshToken,
}: AccountsViewProps) {
  const [fallbackModalAccount, setFallbackModalAccount] = useState<ConnectedAccount | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!fallbackModalAccount) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFallbackModalAccount(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fallbackModalAccount]);

  const officialAccounts = accounts.filter(
    (a) => a.connectionMethod === 'oauth_api' || a.connectionMethod === 'bot_api'
  );
  const fallbackAccounts = accounts.filter(
    (a) => a.connectionMethod === 'webview_fallback' || a.connectionMethod === 'share_intent'
  );

  const handleFallbackAction = (acct: ConnectedAccount) => {
    setFallbackNotice(null);
    setFallbackModalAccount(acct);
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="flex flex-col gap-3 border-b border-zinc-900 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-400">
            Supabase <code className="text-zinc-300">connected_accounts</code> + Android Keystore
            Token Vault
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Connected Accounts Manager
          </h1>
        </div>
        <p className="flex items-center gap-2 text-xs text-emerald-400">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          AES-256-GCM EncryptedSharedPreferences active
        </p>
      </section>

      {/* Section 1: Official OAuth & Bot API Integrations */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-white">
            01. Official OAuth &amp; API Integrations
          </h2>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            {
              officialAccounts.filter(
                (a) => a.tokenStatus !== 'disconnected' && a.tokenStatus !== 'revoked'
              ).length
            }
            /{officialAccounts.length} linked
          </span>
        </div>

        <div className="divide-y divide-zinc-900 rounded-xl border border-zinc-800 bg-[#070709]">
          {officialAccounts.map((account) => {
            const isConnected =
              account.tokenStatus !== 'disconnected' && account.tokenStatus !== 'revoked';
            const isExpiring = account.tokenStatus === 'expiring_soon';
            const isRevoked = account.tokenStatus === 'revoked';

            return (
              <div
                key={account.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h3 className="text-sm font-semibold text-white">{account.displayName}</h3>
                    <span className="text-xs text-zinc-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-zinc-400">{account.apiLabel}</span>
                    <span className="text-xs text-zinc-500" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        isRevoked
                          ? 'text-red-400'
                          : !isConnected
                            ? 'text-zinc-500'
                            : isExpiring
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                      }`}
                    >
                      {isRevoked
                        ? 'Revoked — reconnect required'
                        : !isConnected
                          ? 'Disconnected'
                          : isExpiring
                            ? `Token ${account.tokenExpiresAt}`
                            : `Active · ${account.tokenExpiresAt}`}
                    </span>
                  </div>

                  <p className="font-mono text-xs text-zinc-400">
                    {isConnected ? account.handle : 'OAuth 2.0 PKCE handshake required'}
                    {account.followers > 0 && isConnected
                      ? ` · ${formatCompactNumber(account.followers)} followers`
                      : ''}
                  </p>

                  {account.keystoreAlias && isConnected && (
                    <p className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-500">
                      <KeyRound className="h-3 w-3 shrink-0" aria-hidden="true" />
                      Keystore alias: {account.keystoreAlias} · Scopes: {account.scopes.join(', ')}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {isConnected && (
                    <button
                      type="button"
                      onClick={() => onRefreshToken(account.id)}
                      aria-label={`Refresh token for ${account.displayName}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-800 bg-black px-3 py-1.5 text-xs font-medium text-zinc-300 whitespace-nowrap transition-colors hover:border-zinc-600 hover:text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Refresh
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleConnection(account.id)}
                    aria-label={
                      isConnected
                        ? `Disconnect ${account.displayName}`
                        : `Connect ${account.displayName}`
                    }
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      isConnected
                        ? 'border border-zinc-800 bg-[#0E0E11] text-zinc-300 hover:border-red-900 hover:text-red-400'
                        : 'bg-white text-black hover:bg-zinc-200'
                    }`}
                  >
                    {isConnected ? (
                      <>
                        <Unlink className="h-3.5 w-3.5" aria-hidden="true" />
                        Disconnect
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Connect OAuth
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Restricted-API WebView & Share-Intent Fallbacks */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-white">
            02. In-App Persistent WebView &amp; Android Share-Intent Fallbacks
          </h2>
          <p className="text-xs text-zinc-400">
            For platforms without public video upload APIs (Snapchat Spotlight, Moj, Josh, WhatsApp
            Channels), RelayCast maintains persistent WebView cookie sessions or triggers native{' '}
            <code className="text-zinc-200">Intent.ACTION_SEND</code> handoffs.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {fallbackAccounts.map((account) => {
            const isWebView = account.connectionMethod === 'webview_fallback';
            return (
              <div
                key={account.id}
                className="flex flex-col justify-between space-y-4 rounded-xl border border-zinc-800 bg-[#070709] p-5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{account.displayName}</span>
                    <span className="text-blue-400">
                      {isWebView ? 'WebView' : 'Share Intent'}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-zinc-400">{account.handle}</p>
                  <p className="text-xs text-zinc-500">
                    {account.apiLabel}
                    {account.tokenExpiresAt ? ` · ${account.tokenExpiresAt}` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleFallbackAction(account)}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-black px-3.5 py-2 text-xs font-medium text-white transition-colors hover:border-white"
                >
                  {isWebView ? (
                    <>
                      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                      Open Persistent WebView
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Test Android Share Intent
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Accessible Fallback Simulation Dialog */}
      {fallbackModalAccount && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fallback-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFallbackModalAccount(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-xl border border-zinc-700 bg-[#0A0A0C] p-6">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <h3 id="fallback-dialog-title" className="text-base font-semibold text-white">
                  {fallbackModalAccount.displayName} ·{' '}
                  {fallbackModalAccount.connectionMethod === 'webview_fallback'
                    ? 'Persistent WebView Session'
                    : 'Android Share Intent Handoff'}
                </h3>
                <p className="mt-1 font-mono text-xs text-zinc-400">
                  {fallbackModalAccount.webViewUrl ??
                    'Intent(Intent.ACTION_SEND).apply { type = "video/*" }'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close fallback preview"
                onClick={() => setFallbackModalAccount(null)}
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 py-5 text-xs leading-relaxed text-zinc-300">
              {fallbackModalAccount.connectionMethod === 'webview_fallback' ? (
                <>
                  <p>
                    Android <code className="text-white">CookieManager.getInstance()</code> persists
                    authenticated cookies across launches inside{' '}
                    <code className="text-white">:feature:accounts</code> so the creator stays signed
                    in without re-authenticating on every Spotlight upload.
                  </p>
                  <p className="font-mono text-zinc-400">
                    Session Key: {fallbackModalAccount.keystoreAlias ?? 'rc_webview_cookie_store'} ·
                    Handle: {fallbackModalAccount.handle}
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Grants temporary URI read permission via{' '}
                    <code className="text-white">FileProvider.getUriForFile()</code> and passes the
                    selected video + pre-copied caption directly into the native Android share sheet
                    for {fallbackModalAccount.displayName}.
                  </p>
                  <p className="font-mono text-zinc-400">
                    Flag: FLAG_GRANT_READ_URI_PERMISSION · Clipboard caption prefilled
                  </p>
                </>
              )}

              {fallbackNotice && (
                <p className="rounded-lg border border-emerald-900 bg-emerald-950/40 p-3 text-emerald-300">
                  {fallbackNotice}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-zinc-800 pt-4">
              <button
                type="button"
                onClick={() => setFallbackModalAccount(null)}
                className="min-h-[38px] rounded-lg border border-zinc-800 px-4 py-2 text-xs font-medium text-zinc-300 hover:border-zinc-600 hover:text-white"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() =>
                  setFallbackNotice(
                    fallbackModalAccount.connectionMethod === 'webview_fallback'
                      ? `Cookie session verified and synced to Supabase connected_accounts for ${fallbackModalAccount.handle}.`
                      : `Simulated Android ACTION_SEND intent dispatched with FileProvider URI for ${fallbackModalAccount.displayName}.`
                  )
                }
                className="min-h-[38px] rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200"
              >
                {fallbackModalAccount.connectionMethod === 'webview_fallback'
                  ? 'Verify Cookie Session'
                  : 'Simulate Share Intent'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
