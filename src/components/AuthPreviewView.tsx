import { useState } from 'react';
import { LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import type { UserProfile } from '../types';

interface AuthPreviewViewProps {
  user: UserProfile | null;
  onSignInGoogle: () => void;
  onRefreshSession: () => void;
  onSignOut: () => void;
}

export function AuthPreviewView({
  user,
  onSignInGoogle,
  onRefreshSession,
  onSignOut,
}: AuthPreviewViewProps) {
  const [authEventLog, setAuthEventLog] = useState<string>(
    'Session restored automatically from EncryptedSharedPreferences + Supabase GoTrue.'
  );

  const handleSignIn = () => {
    onSignInGoogle();
    setAuthEventLog(
      'CredentialManager returned Google IDToken -> supabase.auth.signInWith(IDToken) -> profiles row synced.'
    );
  };

  const handleRefresh = () => {
    onRefreshSession();
    setAuthEventLog(
      'Supabase refreshCurrentSession() succeeded -> new JWT persisted in Android Keystore.'
    );
  };

  const handleSignOut = () => {
    onSignOut();
    setAuthEventLog(
      'supabase.auth.signOut() cleared session -> CredentialManager.clearCredentialState() completed.'
    );
  };

  return (
    <div className="space-y-10">
      <section className="border-b border-zinc-900 pb-6">
        <p className="text-xs text-zinc-400">
          Google Credential Manager API + Supabase Auth{' '}
          <code className="text-zinc-300">signInWith(IDToken)</code>
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Splash, Login &amp; Session Lifecycle
        </h1>
      </section>

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Pitch-Black Mobile Auth Screen Preview */}
        <div className="flex justify-center lg:col-span-5">
          <div className="flex w-full max-w-sm flex-col justify-between rounded-2xl border border-zinc-800 bg-black p-7 min-h-[460px]">
            <div className="space-y-2">
              <p className="font-mono text-xs text-zinc-500">RelayCast Android · Material 3</p>
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                {user ? 'Session Active' : 'Publish Once. Reach Everywhere.'}
              </h2>
              <p className="text-xs leading-relaxed text-zinc-400">
                {user
                  ? 'Your Supabase JWT is persisted securely via Android Keystore so you stay logged in across launches.'
                  : 'Sign in with Google Credential Manager to synchronize your connected social accounts and background upload queue.'}
              </p>
            </div>

            {user ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-zinc-800 bg-[#0A0A0C] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white font-mono text-xs font-semibold text-black">
                      {user.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
                      <p className="truncate text-xs text-zinc-400">{user.email}</p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-1 border-t border-zinc-900 pt-3 font-mono text-[11px] text-zinc-400">
                    <p>Provider: Google IDToken</p>
                    <p>Refreshed: {user.lastRefreshedAt}</p>
                    <p>Expires: {user.sessionExpiresAt}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-[#0A0A0C] px-3 py-2 text-xs font-medium text-white hover:border-zinc-600"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Refresh Token
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-red-950 bg-red-950/40 px-3 py-2 text-xs font-medium text-red-300 hover:border-red-800"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-black transition-colors hover:bg-zinc-200"
                >
                  Continue with Google
                </button>
                <p className="text-center text-[11px] text-zinc-500">
                  Uses Android Credential Manager · Nonce SHA-256 verified by Supabase Auth
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Auth Architecture & Profile Sync Inspector */}
        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-3 rounded-xl border border-zinc-800 bg-[#070709] p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-white">
                Authentication Flow &amp; Session Persistence
              </h2>
            </div>
            <p className="font-mono text-xs text-zinc-300">{authEventLog}</p>

            <ol className="space-y-2.5 border-t border-zinc-900 pt-4 text-xs leading-relaxed text-zinc-400">
              <li>
                <span className="font-mono text-white">01.</span> Generate a cryptographic raw nonce
                and SHA-256 hash inside <code className="text-zinc-200">:feature:auth</code>.
              </li>
              <li>
                <span className="font-mono text-white">02.</span> Request Google ID token via{' '}
                <code className="text-zinc-200">GetGoogleIdOption</code> using{' '}
                <code className="text-zinc-200">BuildConfig.GOOGLE_WEB_CLIENT_ID</code>.
              </li>
              <li>
                <span className="font-mono text-white">03.</span> Exchange ID token + raw nonce via{' '}
                <code className="text-zinc-200">supabase.auth.signInWith(IDToken)</code>.
              </li>
              <li>
                <span className="font-mono text-white">04.</span> Trigger{' '}
                <code className="text-zinc-200">on_auth_user_created</code> automatically upserts
                the <code className="text-zinc-200">public.profiles</code> row while{' '}
                <code className="text-zinc-200">EncryptedSharedPreferences</code> persists the
                refresh token.
              </li>
            </ol>
          </div>

          {/* Synced profiles Table Preview */}
          <div className="rounded-xl border border-zinc-800 bg-[#070709] p-6">
            <h2 className="text-sm font-semibold text-white">
              Synced <code className="font-mono text-zinc-300">public.profiles</code> Record
            </h2>
            {user ? (
              <dl className="mt-4 grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-zinc-500">id (auth.uid)</dt>
                  <dd className="mt-0.5 truncate text-zinc-200">{user.id}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">email</dt>
                  <dd className="mt-0.5 truncate text-zinc-200">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">full_name</dt>
                  <dd className="mt-0.5 text-zinc-200">{user.fullName}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">created_at</dt>
                  <dd className="mt-0.5 text-zinc-200">{user.createdAt}</dd>
                </div>
              </dl>
            ) : (
              <p className="mt-3 text-xs text-zinc-500">
                No active Supabase session. Sign in with Google on the left to hydrate the profile
                record.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
