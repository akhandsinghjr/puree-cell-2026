import React, { useState } from 'react';
import { Check, Cloud, Copy, Download, HardDrive, Upload, Users, X } from 'lucide-react';
import { AppState, MemberId } from '../types';
import {
  decodeMemberSyncCode,
  encodeMemberSyncCode,
  SyncMode,
} from '../utils/storage';

interface SyncModalProps {
  open: boolean;
  onClose: () => void;
  state: AppState;
  activeMemberId: MemberId;
  syncMode: SyncMode;
  onMergeMember: (memberId: MemberId, member: AppState['members'][MemberId]) => void;
  onImportFullState: (state: AppState) => void;
}

export const SyncModal: React.FC<SyncModalProps> = ({
  open,
  onClose,
  state,
  activeMemberId,
  syncMode,
  onMergeMember,
  onImportFullState,
}) => {
  const [copied, setCopied] = useState(false);
  const [pasteCode, setPasteCode] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  if (!open) return null;

  const activeMember = state.members[activeMemberId];

  const handleCopyMemberCode = async () => {
    const code = encodeMemberSyncCode(activeMember);
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMergeCode = () => {
    const decoded = decodeMemberSyncCode(pasteCode);
    if (!decoded) {
      setFeedback({ type: 'err', msg: 'Invalid sync code. Make sure you copied the full PUREE26:... string.' });
      return;
    }
    onMergeMember(decoded.memberId, decoded.member);
    setPasteCode('');
    setFeedback({
      type: 'ok',
      msg: `Merged ${decoded.member.name}'s 2026 progress successfully!`,
    });
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `puree-cell-2026-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !parsed.members) throw new Error('Invalid');
        onImportFullState(parsed);
        setFeedback({ type: 'ok', msg: 'Full Puree Cell backup imported!' });
      } catch {
        setFeedback({ type: 'err', msg: 'Could not parse backup JSON file.' });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-xl rounded-3xl border border-white/15 bg-[#111114] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
          {syncMode === 'cloud-server' || syncMode === 'cloud-direct' ? (
            <>
              <Cloud className="h-4 w-4 text-emerald-400" />
              <span className="text-emerald-400">Permanent Cloud Sync Active (Upstash Redis)</span>
            </>
          ) : syncMode === 'server' ? (
            <>
              <Cloud className="h-4 w-4 text-sky-400" />
              <span className="text-sky-400">Live Server Disk Connected</span>
            </>
          ) : (
            <>
              <HardDrive className="h-4 w-4 text-amber-400" />
              <span className="text-amber-400">Static / Local Mode (GitHub Pages Ready)</span>
            </>
          )}
        </div>

        <h2 className="mt-2 font-display text-2xl font-bold text-white">
          Sync &amp; Share with Puree Cell
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          {syncMode === 'cloud-server' || syncMode === 'cloud-direct'
            ? 'All 4 friends auto-save permanently to Upstash Redis cloud storage. Click the refresh icon in the header anytime to pull new edits.'
            : syncMode === 'server'
              ? 'Edits save to the local server disk. Add UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN env vars for permanent free cloud storage on Render.'
              : 'Running without cloud sync? Copy your Sync Code below, drop it in the group chat, and anyone can paste it here to merge everyone into one Group Wrapped!'}
        </p>

        {/* Copy My Sync Code */}
        <div className="mt-5 rounded-2xl border border-white/[0.08] bg-black/40 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-white">
                Share {activeMember.name}&rsquo;s Progress Code
              </div>
              <div className="text-xs text-zinc-400">
                Sends only {activeMember.name}&rsquo;s resolutions &amp; reflections.
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyMemberCode}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-[#08080A] transition hover:brightness-110 cursor-pointer"
              style={{ backgroundColor: activeMember.accent }}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
        </div>

        {/* Paste Friend's Sync Code */}
        <div className="mt-4 rounded-2xl border border-white/[0.08] bg-black/40 p-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-white">
            <Users className="h-4 w-4 text-zinc-400" />
            Merge a Friend&rsquo;s Sync Code
          </label>
          <textarea
            rows={2}
            value={pasteCode}
            onChange={(e) => setPasteCode(e.target.value)}
            placeholder="Paste PUREE26:... code from Prakhar, Anirudh, Akash, or Akhand"
            className="mt-2.5 w-full resize-none rounded-xl border border-white/10 bg-[#0A0A0C] px-3 py-2 font-mono text-xs text-zinc-200 placeholder:text-zinc-600 outline-none focus:border-white/30"
          />
          <button
            type="button"
            onClick={handleMergeCode}
            disabled={!pasteCode.trim()}
            className="mt-2.5 w-full rounded-xl border border-white/15 bg-white/10 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-40 cursor-pointer"
          >
            Merge Friend&rsquo;s Progress
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {/* Full JSON Backup / Restore */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Download Full JSON
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10">
            <Upload className="h-3.5 w-3.5" /> Import Full JSON
            <input type="file" accept="application/json" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>
    </div>
  );
};
