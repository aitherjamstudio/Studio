import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Send,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  askStudioAi,
  DEFAULT_AI_CONFIG,
  loadAiConfig,
  type AiChatMessage,
  type AiConfig,
  type AiLanguageMode,
} from '../../db/aiService';
import { SCRIPT_BLOCK_TYPE_LABELS } from '../../models/defaults';
import { useStudio } from '../../state/StudioContext';

const QUICK_PROMPTS = [
  {
    label: 'Scene Ideas',
    prompt:
      'Based on the selected project context, suggest 3 cinematic scene or beat ideas that fit the tone and pacing.',
  },
  {
    label: 'Polish Script',
    prompt:
      'Rewrite and tighten the selected script boxes to make the dialogue and visual action sharper and more cinematic.',
  },
  {
    label: 'Unity / Cam',
    prompt:
      'Suggest Unity HDRP/URP Cinemachine camera rigs, lenses, lighting/Volume overrides, VFX Graph ideas, and Timeline pacing for the selected scene or shots.',
  },
  {
    label: 'YouTube Tags',
    prompt:
      'Generate 3 catchy YouTube titles, a short SEO-friendly description, 5 hashtags, and comma-separated YouTube tags for publishing this video.',
  },
];

export const StudioAiAssistant: React.FC = () => {
  const {
    activeProject,
    scriptScenes,
    blocks,
    projectShots,
    selectedSceneId,
    selectedBlockId,
    selectedShotId,
    setActiveNav,
  } = useStudio();

  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<AiConfig>(DEFAULT_AI_CONFIG);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [languageMode, setLanguageMode] = useState<AiLanguageMode>('auto');

  const [includeProject, setIncludeProject] = useState(true);
  const [contextScope, setContextScope] = useState<'current' | 'all' | string>('current');
  const [pickedBlockIds, setPickedBlockIds] = useState<string[]>([]);
  const [pickedShotIds, setPickedShotIds] = useState<string[]>([]);
  const [contextExpanded, setContextExpanded] = useState(true);

  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);

  // Refresh AI config from Firestore whenever drawer opens
  useEffect(() => {
    if (!open) return;
    let active = true;
    loadAiConfig()
      .then((cfg) => {
        if (!active) return;
        setConfig(cfg);
        setLanguageMode(cfg.languageMode || 'auto');
        setConfigLoaded(true);
      })
      .catch(() => {
        if (active) setConfigLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [open]);

  // Auto-sync picked block/shot when user opens drawer from Script/Cinema
  useEffect(() => {
    if (!open) return;
    if (selectedBlockId) {
      setPickedBlockIds([selectedBlockId]);
    }
    if (selectedShotId) {
      setPickedShotIds([selectedShotId]);
    }
  }, [open, selectedBlockId, selectedShotId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const targetScenes = useMemo(() => {
    if (contextScope === 'all') return scriptScenes;
    if (contextScope === 'current') {
      const cur = scriptScenes.find((s) => s.id === selectedSceneId) ?? scriptScenes[0];
      return cur ? [cur] : [];
    }
    const found = scriptScenes.find((s) => s.id === contextScope);
    return found ? [found] : [];
  }, [contextScope, scriptScenes, selectedSceneId]);

  const targetBlocks = useMemo(() => {
    const sceneIds = new Set(targetScenes.map((s) => s.id));
    return blocks
      .filter((b) => sceneIds.has(b.sceneId))
      .sort((a, b) => a.order - b.order);
  }, [blocks, targetScenes]);

  const targetShots = useMemo(() => {
    const sceneIds = new Set(targetScenes.map((s) => s.id));
    return projectShots
      .filter((sh) => sceneIds.has(sh.sceneId))
      .sort((a, b) => a.order - b.order);
  }, [projectShots, targetScenes]);

  const toggleId = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const buildContextText = (): string => {
    const parts: string[] = [];

    if (includeProject && activeProject) {
      parts.push(
        `Project: ${activeProject.title}\nStatus: ${activeProject.status}\nDescription / Logline: ${
          activeProject.description || 'N/A'
        }`
      );
    }

    for (const sc of targetScenes) {
      parts.push(`\nScene: ${sc.heading}${sc.summary ? `\nSummary: ${sc.summary}` : ''}`);
      const scBlocks = targetBlocks.filter((b) => b.sceneId === sc.id);
      const selectedScBlocks =
        pickedBlockIds.length > 0
          ? scBlocks.filter((b) => pickedBlockIds.includes(b.id))
          : scBlocks;

      if (selectedScBlocks.length > 0) {
        parts.push('Script Boxes:');
        selectedScBlocks.forEach((b, i) => {
          parts.push(
            `  - Box ${i + 1} [${SCRIPT_BLOCK_TYPE_LABELS[b.type]}]: ${b.plainText || '(empty)'}`
          );
        });
      }

      const scShots = targetShots.filter((sh) => sh.sceneId === sc.id);
      const selectedScShots =
        pickedShotIds.length > 0 ? scShots.filter((sh) => pickedShotIds.includes(sh.id)) : scShots;

      if (selectedScShots.length > 0) {
        parts.push('Unity / Cinematography Shots:');
        for (const sh of selectedScShots) {
          parts.push(
            `  - Shot #${sh.shotNumber} "${sh.title}" | ${sh.renderPipeline ?? 'HDRP'} | ${
              sh.shotSize
            } | ${sh.cameraAngle} | Rig: ${sh.cameraMovement} | Lens: ${
              sh.lensFocalLength
            } | ${sh.durationSec ?? 4}s @ ${sh.fps ?? 24}fps` +
              (sh.description ? ` | Desc: ${sh.description}` : '') +
              (sh.lightingSetup ? ` | Lighting: ${sh.lightingSetup}` : '') +
              (sh.visualEffects ? ` | VFX: ${sh.visualEffects}` : '') +
              (sh.unityInstructions ? ` | Unity: ${sh.unityInstructions}` : '')
          );
        }
      }
    }

    return parts.join('\n');
  };

  const handleSend = async (customPrompt?: string) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text || busy) return;
    setError(null);
    if (!customPrompt) setPrompt('');

    const nextUserMsg: AiChatMessage = { role: 'user', text };
    const priorHistory = [...messages];
    setMessages((prev) => [...prev, nextUserMsg]);
    setBusy(true);

    try {
      const reply = await askStudioAi({
        config,
        contextText: buildContextText(),
        history: priorHistory,
        prompt: text,
        languageMode,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: reply.text,
          modelUsed: reply.modelUsed,
          rotated: reply.rotated,
        },
      ]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong calling the AI.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      // Clipboard may be unavailable
    }
  };

  return (
    <>
      {/* Floating Right-Side AI Button */}
      <button
        type="button"
        className={`ai-fab ${open ? 'active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close Studio AI Assistant' : 'Open Studio AI Assistant'}
        title="Studio AI Assistant (Scripts, Cinemachine, YouTube Tags)"
      >
        {open ? <X size={19} /> : <Sparkles size={19} />}
        <span className="ai-fab-label">AI</span>
      </button>

      {/* Slide-over AI Assistant Panel */}
      {open && (
        <div className="ai-drawer-backdrop" onClick={() => setOpen(false)}>
          <aside
            className="ai-drawer"
            role="dialog"
            aria-label="Studio AI Assistant"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="ai-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="brand-mark" style={{ width: 28, height: 28 }}>
                  <Sparkles size={15} />
                </div>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>Studio AI</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    Scripts • Unity Shots • YouTube SEO
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <select
                  aria-label="AI reply language"
                  className="select"
                  style={{ width: 'auto', padding: '3px 6px', fontSize: 11.5 }}
                  value={languageMode}
                  onChange={(e) => setLanguageMode(e.target.value as AiLanguageMode)}
                >
                  <option value="auto">Auto (EN/ML)</option>
                  <option value="english">English</option>
                  <option value="manglish">Manglish</option>
                </select>
                {messages.length > 0 && (
                  <button
                    type="button"
                    className="tb-btn"
                    title="Clear conversation"
                    onClick={() => {
                      setMessages([]);
                      setError(null);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
                <button
                  type="button"
                  className="tb-btn"
                  title="Close AI Assistant"
                  onClick={() => setOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Missing API Key Banner */}
            {configLoaded && !config.apiKey && (
              <div className="ai-warning-banner">
                <span>AI API key not set in Firestore yet.</span>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    setOpen(false);
                    setActiveNav('settings');
                  }}
                >
                  <Settings size={12} /> Configure
                </button>
              </div>
            )}

            {/* Collapsible Context Picker */}
            <div className="ai-context-box">
              <button
                type="button"
                className="ai-context-toggle"
                onClick={() => setContextExpanded((v) => !v)}
              >
                <span>
                  Context:{' '}
                  <strong>
                    {contextScope === 'all'
                      ? 'All Scenes'
                      : targetScenes[0]?.heading || 'No scene'}
                  </strong>
                  {pickedBlockIds.length > 0 && ` • ${pickedBlockIds.length} box(es)`}
                  {pickedShotIds.length > 0 && ` • ${pickedShotIds.length} shot(s)`}
                </span>
                {contextExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {contextExpanded && (
                <div className="ai-context-body">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 11.5,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={includeProject}
                        onChange={(e) => setIncludeProject(e.target.checked)}
                      />
                      <span>Project</span>
                    </label>

                    <select
                      aria-label="Scene context scope"
                      className="select"
                      style={{ flex: 1, minWidth: 140, padding: '3px 7px', fontSize: 11.5 }}
                      value={contextScope}
                      onChange={(e) => {
                        setContextScope(e.target.value);
                        setPickedBlockIds([]);
                        setPickedShotIds([]);
                      }}
                    >
                      <option value="current">Current Scene</option>
                      <option value="all">All Scenes in Script</option>
                      {scriptScenes.map((sc, i) => (
                        <option key={sc.id} value={sc.id}>
                          Scene {i + 1}: {sc.heading}
                        </option>
                      ))}
                    </select>
                  </div>

                  {targetBlocks.length > 0 && (
                    <div className="ai-chip-row">
                      <span className="ai-chip-label">Boxes:</span>
                      <button
                        type="button"
                        className={`ai-chip ${pickedBlockIds.length === 0 ? 'active' : ''}`}
                        onClick={() => setPickedBlockIds([])}
                      >
                        All ({targetBlocks.length})
                      </button>
                      {targetBlocks.slice(0, 12).map((b, i) => (
                        <button
                          key={b.id}
                          type="button"
                          className={`ai-chip ${pickedBlockIds.includes(b.id) ? 'active' : ''}`}
                          title={b.plainText}
                          onClick={() => toggleId(pickedBlockIds, b.id, setPickedBlockIds)}
                        >
                          #{i + 1}
                        </button>
                      ))}
                    </div>
                  )}

                  {targetShots.length > 0 && (
                    <div className="ai-chip-row">
                      <span className="ai-chip-label">Shots:</span>
                      <button
                        type="button"
                        className={`ai-chip ${pickedShotIds.length === 0 ? 'active' : ''}`}
                        onClick={() => setPickedShotIds([])}
                      >
                        All ({targetShots.length})
                      </button>
                      {targetShots.map((sh) => (
                        <button
                          key={sh.id}
                          type="button"
                          className={`ai-chip ${pickedShotIds.includes(sh.id) ? 'active' : ''}`}
                          title={sh.title}
                          onClick={() => toggleId(pickedShotIds, sh.id, setPickedShotIds)}
                        >
                          Shot {sh.shotNumber}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Action Chips */}
            <div className="ai-quick-row">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  className="ai-quick-btn"
                  disabled={busy}
                  onClick={() => void handleSend(q.prompt)}
                >
                  {q.label}
                </button>
              ))}
            </div>

            {/* Messages Area */}
            <div className="ai-messages">
              {messages.length === 0 && (
                <div className="ai-empty">
                  <Sparkles size={22} style={{ color: 'var(--accent)', marginBottom: 8 }} />
                  <p style={{ margin: '0 0 6px', fontWeight: 500, color: 'var(--text-primary)' }}>
                    Ask in English or Manglish
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                    Pick a scene, script box, or shot above to generate ideas, polish dialogue,
                    plan Unity Cinemachine shots, or write YouTube tags.
                  </p>
                </div>
              )}

              {messages.map((m, idx) => (
                <div key={idx} className={`ai-msg ${m.role}`}>
                  <div className="ai-msg-text">{m.text}</div>
                  {m.role === 'model' && (
                    <div
                      style={{
                        marginTop: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <button
                        type="button"
                        className="ai-copy-btn"
                        style={{ marginTop: 0 }}
                        onClick={() => void handleCopy(m.text, idx)}
                        title="Copy reply"
                      >
                        {copiedIdx === idx ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedIdx === idx ? 'Copied' : 'Copy'}</span>
                      </button>
                      {m.modelUsed && (
                        <span
                          style={{
                            fontSize: 10,
                            fontFamily: 'var(--font-mono)',
                            color: m.rotated ? 'var(--accent)' : 'var(--text-muted)',
                          }}
                          title={
                            m.rotated
                              ? 'Auto-rotated from an earlier exhausted/unavailable model'
                              : 'Model used'
                          }
                        >
                          {m.rotated ? '↻ ' : ''}
                          {m.modelUsed}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {busy && <div className="ai-msg model ai-thinking">Thinking…</div>}
              {error && <div className="auth-error">{error}</div>}
              <div ref={endRef} />
            </div>

            {/* Prompt Input */}
            <form
              className="ai-input-bar"
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
            >
              <textarea
                className="textarea ai-input"
                rows={2}
                placeholder="Ask anything in English or Manglish…"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
              />
              <button
                type="submit"
                className="btn btn-primary ai-send-btn"
                disabled={busy || !prompt.trim()}
                aria-label="Send prompt"
              >
                <Send size={15} />
              </button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
};
