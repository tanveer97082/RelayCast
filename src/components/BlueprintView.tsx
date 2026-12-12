import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  FileCode2,
  Folder,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  BLUEPRINT_FILES,
  DELIVERABLE_STEPS,
  PROJECT_FOLDER_TREE,
  SCHEMA_TABLES,
  type BlueprintFileKey,
} from '../data/androidBlueprint';
import type { RlsOperation, RlsTableName } from '../types';
import { evaluateRlsPolicy } from '../utils/uploaderLogic';

const STEP1_FILES: BlueprintFileKey[] = [
  'libs.versions.toml',
  'settings.gradle.kts',
  'build.gradle.kts',
  'app/build.gradle.kts',
  'local.properties.example',
];

export function BlueprintView() {
  const [activeTab, setActiveTab] = useState<'step1' | 'step2'>('step1');
  const [selectedFile, setSelectedFile] = useState<BlueprintFileKey>('app/build.gradle.kts');
  const [selectedTable, setSelectedTable] = useState<RlsTableName>('connected_accounts');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Interactive RLS Policy Simulator state
  const [rlsTable, setRlsTable] = useState<RlsTableName>('connected_accounts');
  const [rlsOp, setRlsOp] = useState<RlsOperation>('SELECT');
  const [rlsActor, setRlsActor] = useState<'owner' | 'other' | 'anon'>('owner');

  const rlsResult = useMemo(() => {
    const rowOwnerUid = '8c4f1d2a-9b3e-47a1-b502-6d9e8a4f1c20';
    const authUid =
      rlsActor === 'owner'
        ? rowOwnerUid
        : rlsActor === 'other'
          ? '3b9a7c11-4e20-4f88-a119-092c1e74d551'
          : null;
    return evaluateRlsPolicy(rlsTable, rlsOp, authUid, rowOwnerUid);
  }, [rlsTable, rlsOp, rlsActor]);

  const currentFile =
    activeTab === 'step2'
      ? BLUEPRINT_FILES['0001_initial_schema.sql']
      : BLUEPRINT_FILES[selectedFile];

  const activeTableDoc =
    SCHEMA_TABLES.find((t) => t.name === selectedTable) ?? SCHEMA_TABLES[0];

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleDownloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.split('/').pop() ?? filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-7">
      {/* Intro & Step Selector */}
      <section className="flex flex-col gap-5 border-b border-zinc-900 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-medium tracking-wide text-zinc-400">
            Kotlin &amp; Jetpack Compose · Gradle 8.5 · JDK 17 · Supabase PostgreSQL
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Android Architecture Blueprint — Steps 1 &amp; 2 Ready
          </h1>
          <p className="text-sm leading-relaxed text-zinc-400">
            Multi-module folder structure, Gradle 8.5 + JDK 17 Version Catalog with{' '}
            <code className="text-zinc-200">local.properties</code> secret injection, and the
            Supabase PostgreSQL schema with Row Level Security. Steps 3–5 await your confirmation.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Deliverable step selector"
          className="inline-flex shrink-0 items-center self-start rounded-lg border border-zinc-800 bg-[#0A0A0C] p-1 lg:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'step1'}
            onClick={() => setActiveTab('step1')}
            className={`min-h-[38px] rounded-md px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'step1'
                ? 'bg-white text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Step 1 · Structure &amp; Gradle
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'step2'}
            onClick={() => setActiveTab('step2')}
            className={`min-h-[38px] rounded-md px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === 'step2'
                ? 'bg-white text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Step 2 · Supabase SQL &amp; RLS
          </button>
        </div>
      </section>

      {/* 5-Step Deliverable Roadmap Strip */}
      <section aria-label="Deliverable roadmap" className="grid grid-cols-1 gap-3 md:grid-cols-5">
        {DELIVERABLE_STEPS.map((step) => {
          const isReady = step.status === 'ready';
          const isSelected =
            (step.stepNumber === 1 && activeTab === 'step1') ||
            (step.stepNumber === 2 && activeTab === 'step2');

          return (
            <button
              key={step.stepNumber}
              type="button"
              disabled={!isReady}
              onClick={() => {
                if (step.stepNumber === 1) setActiveTab('step1');
                if (step.stepNumber === 2) setActiveTab('step2');
              }}
              className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
                isSelected
                  ? 'border-white bg-[#0E0E11]'
                  : isReady
                    ? 'border-zinc-800 bg-[#070709] hover:border-zinc-600'
                    : 'cursor-not-allowed border-zinc-900 bg-black opacity-60'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-zinc-400 tabular-nums">
                    0{step.stepNumber}
                  </span>
                  <span
                    className={`font-medium ${
                      isReady ? 'text-emerald-400' : 'text-zinc-500'
                    }`}
                  >
                    {isReady ? 'Delivered' : 'Queued'}
                  </span>
                </div>
                <h2 className="text-xs font-semibold text-white">{step.title}</h2>
                <p className="text-[11px] leading-relaxed text-zinc-400">{step.subtitle}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* STEP 1 VIEW: Folder Structure & Gradle 8.5 / JDK 17 */}
      {activeTab === 'step1' && (
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Modular Folder Tree */}
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-baseline justify-between border-b border-zinc-900 pb-3">
              <h2 className="text-lg font-semibold text-white">
                01. Multi-Module Project Tree
              </h2>
              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                10 Gradle Modules
              </span>
            </div>

            <div className="divide-y divide-zinc-900 rounded-xl border border-zinc-800 bg-[#070709]">
              {PROJECT_FOLDER_TREE.map((node) => {
                const isClickable = Boolean(node.fileKey);
                const isActive = node.fileKey === selectedFile;

                const rowContent = (
                  <>
                    <div
                      className="flex min-w-0 items-center gap-2.5"
                      style={{ paddingLeft: `${node.depth * 14}px` }}
                    >
                      {node.kind === 'folder' ? (
                        <Folder className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                      ) : (
                        <FileCode2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isActive ? 'text-white' : 'text-blue-400'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`truncate font-mono text-xs ${
                          isActive
                            ? 'font-semibold text-white'
                            : node.kind === 'file'
                              ? 'text-zinc-200'
                              : 'text-zinc-300'
                        }`}
                      >
                        {node.name}
                      </span>
                    </div>
                    <p
                      className="mt-1 text-xs text-zinc-500"
                      style={{ paddingLeft: `${node.depth * 14 + 24}px` }}
                    >
                      {node.purpose}
                    </p>
                  </>
                );

                if (isClickable && node.fileKey) {
                  return (
                    <button
                      key={node.path}
                      type="button"
                      onClick={() => {
                        if (node.fileKey === '0001_initial_schema.sql') {
                          setActiveTab('step2');
                        } else {
                          setSelectedFile(node.fileKey!);
                        }
                      }}
                      className={`block w-full px-4 py-2.5 text-left transition-colors ${
                        isActive ? 'bg-zinc-900' : 'hover:bg-zinc-950'
                      }`}
                    >
                      {rowContent}
                    </button>
                  );
                }

                return (
                  <div key={node.path} className="px-4 py-2.5">
                    {rowContent}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Gradle 8.5 & JDK 17 Code Viewer */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900 pb-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {currentFile.title}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">{currentFile.summary}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(currentFile.key, currentFile.content)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#0A0A0C] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:border-zinc-600"
                >
                  {copiedKey === currentFile.key ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy File
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadFile(currentFile.path, currentFile.content)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-black whitespace-nowrap transition-colors hover:bg-zinc-200"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download
                </button>
              </div>
            </div>

            {/* File Switcher — single horizontal line */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {STEP1_FILES.map((fileKey) => {
                const isSelected = selectedFile === fileKey;
                const shortLabel =
                  fileKey === 'local.properties.example' ? 'local.properties' : fileKey;
                return (
                  <button
                    key={fileKey}
                    type="button"
                    onClick={() => setSelectedFile(fileKey)}
                    className={`min-h-[34px] shrink-0 rounded-md border px-2.5 py-1.5 font-mono text-xs whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'border-white bg-white text-black font-medium'
                        : 'border-zinc-800 bg-[#0A0A0C] text-zinc-400 hover:border-zinc-600 hover:text-white'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Code Surface */}
            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#070709]">
              <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 text-xs text-zinc-400">
                <span className="font-mono text-zinc-200">{currentFile.path}</span>
                <span>Gradle 8.5 · AGP 8.3.2 · JDK 17</span>
              </div>
              <pre className="max-h-[560px] overflow-auto p-4 font-mono text-xs leading-relaxed text-zinc-200">
                <code>{currentFile.content}</code>
              </pre>
            </div>

            {/* Security Guarantee Note */}
            <div className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-[#0A0A0C] p-4">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <div className="space-y-1 text-xs">
                <p className="font-medium text-white">
                  Zero Hardcoded Secrets &amp; Keystore Isolation
                </p>
                <p className="leading-relaxed text-zinc-400">
                  Supabase URL, anon key, and OAuth client IDs are injected exclusively via{' '}
                  <code className="text-zinc-200">local.properties</code> into{' '}
                  <code className="text-zinc-200">BuildConfig</code>. Sensitive OAuth access &amp;
                  refresh tokens are encrypted locally via Android Keystore{' '}
                  <code className="text-zinc-200">EncryptedSharedPreferences</code> in{' '}
                  <code className="text-zinc-200">:core:security</code>.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* STEP 2 VIEW: Supabase SQL Schema & RLS Policies */}
      {activeTab === 'step2' && (
        <section className="space-y-8">
          {/* Schema Tables & RLS Policy Simulator */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Table Inspector */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-900 pb-3">
                <h2 className="text-lg font-semibold text-white">
                  02. Supabase PostgreSQL Tables
                </h2>
                <div className="flex items-center gap-1.5">
                  {SCHEMA_TABLES.map((t) => (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => setSelectedTable(t.name)}
                      className={`min-h-[36px] rounded-md border px-3 py-1.5 font-mono text-xs whitespace-nowrap transition-colors ${
                        selectedTable === t.name
                          ? 'border-white bg-white text-black font-medium'
                          : 'border-zinc-800 bg-[#0A0A0C] text-zinc-400 hover:border-zinc-600 hover:text-white'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-[#070709]">
                <div className="border-b border-zinc-800 p-4">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                    <h3 className="font-mono text-sm font-semibold text-white">
                      public.{activeTableDoc.name}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{activeTableDoc.description}</p>
                  <p className="mt-2 text-xs text-emerald-400">
                    RLS Policy: {activeTableDoc.rlsSummary}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-900 text-zinc-500">
                        <th className="px-4 py-2.5 font-medium">Column</th>
                        <th className="px-4 py-2.5 font-medium">Type</th>
                        <th className="px-4 py-2.5 font-medium">Constraints</th>
                        <th className="px-4 py-2.5 font-medium">Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900">
                      {activeTableDoc.columns.map((col) => (
                        <tr key={col.name} className="hover:bg-zinc-950">
                          <td className="px-4 py-2.5 font-mono font-medium text-white whitespace-nowrap">
                            {col.name}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-blue-400 whitespace-nowrap">
                            {col.type}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-zinc-400">
                            {col.constraints}
                          </td>
                          <td className="px-4 py-2.5 text-zinc-400">{col.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-zinc-900 px-4 py-3 text-xs text-zinc-500">
                  Indexes: {activeTableDoc.indexes.join(' · ')}
                </div>
              </div>
            </div>

            {/* Interactive RLS Policy Simulator */}
            <div className="space-y-4 lg:col-span-5">
              <div className="border-b border-zinc-900 pb-3">
                <h2 className="text-lg font-semibold text-white">
                  Interactive RLS Policy Verifier
                </h2>
              </div>

              <div className="space-y-4 rounded-xl border border-zinc-800 bg-[#070709] p-5">
                <p className="text-xs leading-relaxed text-zinc-400">
                  Simulate how PostgreSQL evaluates Row Level Security policies in{' '}
                  <code className="text-zinc-200">0001_initial_schema.sql</code> for different JWT
                  subjects and SQL operations.
                </p>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="rls-table-select"
                      className="mb-1.5 block text-xs font-medium text-zinc-300"
                    >
                      Target Table
                    </label>
                    <select
                      id="rls-table-select"
                      value={rlsTable}
                      onChange={(e) => setRlsTable(e.target.value as RlsTableName)}
                      className="min-h-[40px] w-full rounded-lg border border-zinc-800 bg-black px-3 py-2 font-mono text-xs text-white focus:border-white focus:outline-none"
                    >
                      <option value="profiles">public.profiles</option>
                      <option value="connected_accounts">public.connected_accounts</option>
                      <option value="upload_logs">public.upload_logs</option>
                    </select>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                      SQL Operation
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['SELECT', 'INSERT', 'UPDATE', 'DELETE'] as RlsOperation[]).map((op) => (
                        <button
                          key={op}
                          type="button"
                          onClick={() => setRlsOp(op)}
                          className={`min-h-[38px] rounded-lg border font-mono text-xs transition-colors ${
                            rlsOp === op
                              ? 'border-white bg-white text-black font-semibold'
                              : 'border-zinc-800 bg-black text-zinc-400 hover:border-zinc-600 hover:text-white'
                          }`}
                        >
                          {op}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Requesting JWT Context
                    </span>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                      {(
                        [
                          { id: 'owner', label: 'Row Owner' },
                          { id: 'other', label: 'Other User' },
                          { id: 'anon', label: 'Unauthenticated' },
                        ] as const
                      ).map((actor) => (
                        <button
                          key={actor.id}
                          type="button"
                          onClick={() => setRlsActor(actor.id)}
                          className={`min-h-[38px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                            rlsActor === actor.id
                              ? 'border-white bg-white text-black'
                              : 'border-zinc-800 bg-black text-zinc-400 hover:border-zinc-600 hover:text-white'
                          }`}
                        >
                          {actor.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Evaluation Output */}
                <div
                  data-testid="rls-result"
                  className={`rounded-lg border p-4 ${
                    rlsResult.allowed
                      ? 'border-emerald-900/80 bg-emerald-950/30'
                      : 'border-red-900/80 bg-red-950/30'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {rlsResult.allowed ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-red-400" aria-hidden="true" />
                    )}
                    <span
                      className={`font-mono text-xs font-semibold ${
                        rlsResult.allowed ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {rlsResult.allowed ? 'ALLOWED' : 'DENIED'} · {rlsResult.policyName}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-xs text-zinc-300">
                    Check: {rlsResult.sqlExpression}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {rlsResult.reason}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full SQL Migration Code Viewer */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Full SQL Migration Script
                </h2>
                <p className="text-xs text-zinc-400">
                  Run directly inside Supabase SQL Editor or via Supabase CLI{' '}
                  <code className="text-zinc-200">supabase db push</code>.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      '0001_initial_schema.sql',
                      BLUEPRINT_FILES['0001_initial_schema.sql'].content
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#0A0A0C] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:border-zinc-600"
                >
                  {copiedKey === '0001_initial_schema.sql' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      Copied SQL
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy SQL
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadFile(
                      '0001_initial_schema.sql',
                      BLUEPRINT_FILES['0001_initial_schema.sql'].content
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-medium text-black whitespace-nowrap transition-colors hover:bg-zinc-200"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download .sql
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#070709]">
              <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 text-xs text-zinc-400">
                <span className="font-mono text-zinc-200">
                  supabase/migrations/0001_initial_schema.sql
                </span>
                <span>PostgreSQL 15+ · Row Level Security Enabled</span>
              </div>
              <pre className="max-h-[540px] overflow-auto p-4 font-mono text-xs leading-relaxed text-zinc-200">
                <code>{BLUEPRINT_FILES['0001_initial_schema.sql'].content}</code>
              </pre>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
