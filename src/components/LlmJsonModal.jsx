import { useState, useEffect } from 'react';
import { X, Terminal, RotateCcw, Copy, Check, History, Sparkles } from 'lucide-react';
import { applyPortfolioBatch, fetchPortfolioVersions, rollbackPortfolioVersion } from '../utils/api';
import { useStore } from '../store/useStore';

const SAMPLE_BATCH = `{
  "summary": "Update softwares list via LLM JSON",
  "operations": [
    {
      "op": "append_unique",
      "section": "softwaresData",
      "values": ["Docker", "Nginx"]
    }
  ]
}`;

// eslint-disable-next-line react/prop-types
export default function LlmJsonModal({ onClose }) {
  const hydrateContent = useStore((s) => s.hydrateContent);
  const [activeTab, setActiveTab] = useState('json'); // 'json' | 'history'
  const [jsonText, setJsonText] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null); // { type: 'ok' | 'err', text: string }
  const [copiedGuide, setCopiedGuide] = useState(false);

  const [versionsData, setVersionsData] = useState(null);
  const [confirmRollbackVer, setConfirmRollbackVer] = useState(null);

  const guideUrl = 'https://api.yashv.space/api/llm-guide';

  const loadHistory = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const data = await fetchPortfolioVersions();
      setVersionsData(data);
    } catch (err) {
      setStatusMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory();
    }
  }, [activeTab]);

  const handleApplyJson = async () => {
    setStatusMsg(null);
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (e) {
      setStatusMsg({ type: 'err', text: `Invalid JSON syntax: ${e.message}` });
      return;
    }

    setBusy(true);
    try {
      const res = await applyPortfolioBatch(parsed);
      hydrateContent(res.content, res.version);
      setStatusMsg({
        type: 'ok',
        text: `Applied batch (now at v${res.version}): ${res.summary}`,
      });
      setJsonText('');
    } catch (err) {
      setStatusMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleRollback = async (ver) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await rollbackPortfolioVersion(ver);
      hydrateContent(res.content, res.newVersion);
      setConfirmRollbackVer(null);
      setStatusMsg({
        type: 'ok',
        text: `Restored snapshot v${res.restoredVersion} (saved as v${res.newVersion}).`,
      });
      await loadHistory();
    } catch (err) {
      setStatusMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const copyGuidePrompt = async () => {
    const promptText = `Read the live portfolio schema & voice guide at ${guideUrl} and generate a valid /api/portfolio/batch JSON payload for the following update:\n\n`;
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedGuide(true);
      setTimeout(() => setCopiedGuide(false), 2500);
    } catch {
      setStatusMsg({ type: 'err', text: `Copy manually: ${guideUrl}` });
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden text-slate-900 dark:text-stone-100">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-blue-600 dark:text-stone-300" />
            <h2 className="text-lg font-bold">LLM Auto-Updater & Version Snapshots</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 hover:bg-slate-100 dark:hover:bg-stone-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 px-6 pt-3 border-b border-slate-200 dark:border-stone-800 bg-slate-50/70 dark:bg-stone-950/50">
          <button
            onClick={() => { setActiveTab('json'); setStatusMsg(null); }}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
              activeTab === 'json'
                ? 'border-blue-600 text-blue-600 dark:border-stone-200 dark:text-stone-100'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-stone-300'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" /> Apply LLM JSON Patch
          </button>
          <button
            onClick={() => { setActiveTab('history'); setStatusMsg(null); }}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
              activeTab === 'history'
                ? 'border-blue-600 text-blue-600 dark:border-stone-200 dark:text-stone-100'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-stone-300'
            }`}
          >
            <History className="w-3.5 h-3.5" /> Version History & Undo
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {statusMsg && (
            <div
              className={`p-3 rounded-xl text-sm font-medium border ${
                statusMsg.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                  : 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800'
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          {activeTab === 'json' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-stone-950 p-3 rounded-xl border border-slate-200 dark:border-stone-800">
                <p className="text-xs text-slate-600 dark:text-stone-400">
                  Chatting in Claude/ChatGPT Web? Copy the starter prompt with your live schema guide URL:
                </p>
                <button
                  onClick={copyGuidePrompt}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 transition"
                >
                  {copiedGuide ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedGuide ? 'Copied Prompt!' : 'Copy LLM Starter Prompt'}
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
                    Paste Batch JSON Payload
                  </label>
                  <button
                    onClick={() => setJsonText(SAMPLE_BATCH)}
                    className="text-xs text-blue-600 dark:text-stone-400 hover:underline font-medium"
                  >
                    Insert sample payload
                  </button>
                </div>
                <textarea
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  placeholder={SAMPLE_BATCH}
                  rows={12}
                  className="w-full font-mono text-xs p-3.5 rounded-xl border border-slate-300 dark:border-stone-700 bg-slate-50 dark:bg-stone-950 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-blue-500 resize-y"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-stone-400 hover:bg-slate-100 dark:hover:bg-stone-800 transition"
                >
                  Close
                </button>
                <button
                  onClick={handleApplyJson}
                  disabled={busy || !jsonText.trim()}
                  className="px-5 py-2 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white shadow transition disabled:opacity-50"
                >
                  {busy ? 'Validating & Applying...' : 'Validate & Apply Live'}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {versionsData && (
                <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-stone-950 border border-blue-200/70 dark:border-stone-800 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-bold">Current Live Version: v{versionsData.currentVersion}</span>
                    {versionsData.currentSummary && (
                      <span className="text-slate-600 dark:text-stone-400 ml-2">— {versionsData.currentSummary}</span>
                    )}
                  </div>
                </div>
              )}

              {!versionsData && busy && (
                <p className="text-sm text-slate-500 py-6 text-center">Loading snapshot history...</p>
              )}

              {versionsData?.versions?.length === 0 && (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No snapshots recorded yet. Every future edit automatically creates a restore point here.
                </p>
              )}

              {versionsData?.versions?.map((v) => (
                <div
                  key={`${v.version}-${v.snapshotCreatedAt}`}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-stone-800 bg-slate-50/60 dark:bg-stone-950/60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-stone-800">
                        v{v.version}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-stone-400">
                        {new Date(v.snapshotCreatedAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs font-medium mt-1 truncate text-slate-700 dark:text-stone-300">
                      Before: {v.replacedBySummary || 'Update'} ({v.replacedByActor || 'admin'})
                    </p>
                  </div>

                  {confirmRollbackVer === v.version ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleRollback(v.version)}
                        disabled={busy}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition"
                      >
                        Confirm Restore
                      </button>
                      <button
                        onClick={() => setConfirmRollbackVer(null)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-200 dark:hover:bg-stone-800 transition"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmRollbackVer(v.version)}
                      disabled={busy}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-300 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 transition shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Restore
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
