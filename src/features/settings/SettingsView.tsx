import React, { useEffect, useRef, useState } from 'react';
import { Download, Eye, EyeOff, HardDrive, LogOut, Save, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import {
  clearExhaustedModelsToday,
  DEFAULT_AI_CONFIG,
  DEFAULT_MODEL_QUEUE,
  getExhaustedModelsToday,
  loadAiConfig,
  saveAiConfig,
  type AiConfig,
  type AiLanguageMode,
} from '../../db/aiService';
import { useAuth } from '../../state/AuthContext';
import { useStudio } from '../../state/StudioContext';

const ACCENT_PRESETS = [
  { name: 'Tungsten Amber', hex: '#d49b54' },
  { name: 'Cinema Teal', hex: '#4db6ac' },
  { name: 'Silver Slate', hex: '#94a3b8' },
  { name: 'Crimson Tally', hex: '#e06c75' },
];

export const SettingsView: React.FC = () => {
  const {
    settings,
    activeProject,
    updateSettings,
    exportWorkspaceJson,
    exportProjectJson,
    importJson,
  } = useStudio();
  const { user, signOut } = useAuth();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const [aiConfig, setAiConfig] = useState<AiConfig>(DEFAULT_AI_CONFIG);
  const [queueText, setQueueText] = useState(DEFAULT_MODEL_QUEUE.join('\n'));
  const [exhaustedToday, setExhaustedToday] = useState<string[]>(() =>
    getExhaustedModelsToday()
  );
  const [showKey, setShowKey] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingAi, setSavingAi] = useState(false);

  useEffect(() => {
    void loadAiConfig()
      .then((cfg) => {
        setAiConfig(cfg);
        setQueueText(cfg.modelQueue.join('\n'));
      })
      .catch(() => {});
  }, []);

  const handleSaveAiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAi(true);
    setAiStatus(null);
    try {
      const parsedQueue = queueText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const nextConfig: AiConfig = {
        ...aiConfig,
        modelQueue: parsedQueue.length > 0 ? parsedQueue : [...DEFAULT_MODEL_QUEUE],
      };
      await saveAiConfig(nextConfig);
      setAiConfig(nextConfig);
      setQueueText(nextConfig.modelQueue.join('\n'));
      setAiStatus({
        ok: true,
        text: 'Saved AI settings & rotation queue securely to Firestore (settings/ai_config).',
      });
    } catch {
      setAiStatus({
        ok: false,
        text: 'Failed to save AI settings to Firestore.',
      });
    } finally {
      setSavingAi(false);
    }
  };

  const downloadJsonFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportWorkspace = async () => {
    const json = await exportWorkspaceJson();
    const date = new Date().toISOString().slice(0, 10);
    downloadJsonFile(`aitherjam-workspace-backup-${date}.json`, json);
  };

  const handleExportActiveProject = async () => {
    if (!activeProject) return;
    const json = await exportProjectJson(activeProject.id);
    if (!json) return;
    const slug = activeProject.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadJsonFile(`${slug}-aitherjam.json`, json);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importJson(parsed);
      setImportFeedback({ ok: res.ok, text: res.message });
    } catch {
      setImportFeedback({
        ok: false,
        text: 'Failed to parse JSON file. Ensure it is a valid AitherJam backup.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings & Data</h1>
          <p className="page-subtitle">
            Configure editor preferences, local IndexedDB storage, and JSON backups.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Admin Account */}
        <section className="panel" style={{ padding: 18 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldCheck size={18} style={{ color: 'var(--accent)' }} />
              <div>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Admin Account</h2>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  Signed in as <strong>{user?.email}</strong>
                </div>
              </div>
            </div>
            <button type="button" className="btn btn-sm btn-danger" onClick={() => void signOut()}>
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </section>

        {/* AI Assistant Configuration (Firestore Admin-Only) */}
        <section className="panel" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <Sparkles size={17} style={{ color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>
              Studio AI Assistant (Firestore)
            </h2>
          </div>
          <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
            Stored inside Firestore (<code>settings/ai_config</code>), locked strictly to your
            admin Google login — never committed to GitHub.
          </p>

          <form
            onSubmit={handleSaveAiConfig}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div>
              <label className="field-label" htmlFor="ai-api-key">
                Gemini API Key
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  id="ai-api-key"
                  type={showKey ? 'text' : 'password'}
                  className="input"
                  placeholder="Paste your API key here..."
                  value={aiConfig.apiKey}
                  onChange={(e) => setAiConfig((p) => ({ ...p, apiKey: e.target.value }))}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowKey((v) => !v)}
                  title={showKey ? 'Hide key' : 'Show key'}
                >
                  {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 12,
              }}
            >
              <div>
                <label className="field-label" htmlFor="ai-lang">
                  Default Reply Language
                </label>
                <select
                  id="ai-lang"
                  className="select"
                  value={aiConfig.languageMode}
                  onChange={(e) =>
                    setAiConfig((p) => ({
                      ...p,
                      languageMode: e.target.value as AiLanguageMode,
                    }))
                  }
                >
                  <option value="auto">Auto (English / Manglish)</option>
                  <option value="english">English</option>
                  <option value="manglish">Manglish</option>
                </select>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 13,
                  cursor: 'pointer',
                  paddingTop: 18,
                }}
              >
                <input
                  type="checkbox"
                  checked={aiConfig.autoRotate}
                  onChange={(e) =>
                    setAiConfig((p) => ({ ...p, autoRotate: e.target.checked }))
                  }
                />
                <span>Auto-rotate models when RPD / quota hits</span>
              </label>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 5,
                }}
              >
                <label className="field-label" htmlFor="ai-queue" style={{ marginBottom: 0 }}>
                  Model Rotation Queue (top priority → Flash Lite / Gemma fallback)
                </label>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ minHeight: 24, padding: '2px 8px', fontSize: 11 }}
                  onClick={() => setQueueText(DEFAULT_MODEL_QUEUE.join('\n'))}
                >
                  Load Recommended Queue
                </button>
              </div>
              <textarea
                id="ai-queue"
                className="textarea"
                rows={7}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
                value={queueText}
                onChange={(e) => setQueueText(e.target.value)}
              />
              {exhaustedToday.length > 0 && (
                <div
                  style={{
                    marginTop: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: 11.5,
                    color: 'var(--accent)',
                  }}
                >
                  <span>Skipped today (quota hit): {exhaustedToday.join(', ')}</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      clearExhaustedModelsToday();
                      setExhaustedToday([]);
                    }}
                  >
                    Reset Skips
                  </button>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingAi}>
                <Save size={14} />
                <span>{savingAi ? 'Saving…' : 'Save AI Settings to Firestore'}</span>
              </button>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {aiConfig.apiKey.trim() ? 'Key present' : 'Not configured'}
              </span>
            </div>

            {aiStatus && (
              <div
                style={{
                  padding: '8px 11px',
                  borderRadius: 6,
                  fontSize: 12.5,
                  background: aiStatus.ok
                    ? 'rgba(74, 222, 128, 0.1)'
                    : 'rgba(239, 68, 68, 0.12)',
                  border: `1px solid ${
                    aiStatus.ok ? 'rgba(74, 222, 128, 0.35)' : 'rgba(239, 68, 68, 0.35)'
                  }`,
                  color: aiStatus.ok ? '#86efac' : '#fca5a5',
                }}
              >
                {aiStatus.text}
              </div>
            )}
          </form>
        </section>

        {/* Editor & UI Preferences */}
        <section className="panel" style={{ padding: 18 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 600 }}>
            Workspace & Editor
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
            }}
          >
            <div>
              <label className="field-label" htmlFor="set-fontsize">
                Script Font Size ({settings.defaultFontSize}px)
              </label>
              <input
                id="set-fontsize"
                type="range"
                min={13}
                max={20}
                value={settings.defaultFontSize}
                onChange={(e) => updateSettings({ defaultFontSize: Number(e.target.value) })}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="set-autosave">
                Autosave Debounce (ms)
              </label>
              <select
                id="set-autosave"
                className="select"
                value={settings.autosaveDelayMs}
                onChange={(e) => updateSettings({ autosaveDelayMs: Number(e.target.value) })}
              >
                <option value={250}>250ms (Immediate)</option>
                <option value={450}>450ms (Balanced)</option>
                <option value={900}>900ms (Battery saver)</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: 14 }}>
            <div className="field-label">Studio Accent Color</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  className={`btn btn-sm ${
                    settings.accentColor === preset.hex ? 'btn-primary' : ''
                  }`}
                  onClick={() => updateSettings({ accentColor: preset.hex })}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: preset.hex,
                      border: '1px solid rgba(255,255,255,0.3)',
                    }}
                  />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 16,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={settings.showBlockIds}
              onChange={(e) => updateSettings({ showBlockIds: e.target.checked })}
            />
            <span>Show persistent script block IDs in Script Editor</span>
          </label>
        </section>

        {/* Backup & Restore */}
        <section className="panel" style={{ padding: 18 }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 600 }}>
            Backup & Restore (JSON)
          </h2>
          <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
            All data is synced with Firebase Firestore (<code>studio-e5500</code>) and cached
            locally in IndexedDB for offline PWA editing. Export JSON backups anytime; imports
            never overwrite existing projects.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="btn btn-primary" onClick={handleExportWorkspace}>
              <Download size={15} /> Export Full Workspace
            </button>

            {activeProject && (
              <button type="button" className="btn" onClick={handleExportActiveProject}>
                <Download size={15} /> Export &ldquo;{activeProject.title}&rdquo;
              </button>
            )}

            <button
              type="button"
              className="btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={15} /> Import JSON Backup
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
          </div>

          {importFeedback && (
            <div
              style={{
                marginTop: 12,
                padding: '10px 12px',
                borderRadius: 6,
                fontSize: 13,
                background: importFeedback.ok
                  ? 'rgba(74, 222, 128, 0.1)'
                  : 'rgba(239, 68, 68, 0.12)',
                border: `1px solid ${
                  importFeedback.ok ? 'rgba(74, 222, 128, 0.35)' : 'rgba(239, 68, 68, 0.35)'
                }`,
                color: importFeedback.ok ? '#86efac' : '#fca5a5',
              }}
            >
              {importFeedback.text}
            </div>
          )}
        </section>

        {/* Offline / PWA Info */}
        <section className="panel" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <HardDrive size={17} style={{ color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>
              Offline & PWA Installation
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            AitherJam Film Studio caches its application shell via a Service Worker for full offline
            use. On Chrome, Edge, iOS Safari, or Android, use &ldquo;Install App&rdquo; or &ldquo;Add
            to Home Screen&rdquo; to run it as a standalone studio app.
          </p>
        </section>

        {/* Copyright Notice */}
        <section className="panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            <strong style={{ color: 'var(--text-primary)' }}>
              © 2026 AitherjamStudio. All Rights Reserved.
            </strong>{' '}
            This software, source code, and design are proprietary. Any unauthorized copying,
            redistribution, or use without prior written permission from AitherjamStudio is
            strictly prohibited and subject to monetary penalties, statutory damages, and legal
            action. Contact AitherjamStudio for licensing inquiries.
          </div>
        </section>
      </div>
    </div>
  );
};
