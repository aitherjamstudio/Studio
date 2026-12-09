import React, { useMemo, useRef, useState } from 'react';
import { Camera, ExternalLink, FileText, Plus } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { ScriptsView } from '../script/ScriptsView';
import { ShotInspector } from '../cinematography/ShotInspector';

export const SplitView: React.FC = () => {
  const {
    scriptScenes,
    blocks,
    shots,
    projectReferences,
    selectedSceneId,
    selectedBlockId,
    selectedShotId,
    setSelectedShotId,
    createShot,
  } = useStudio();

  const [leftPct, setLeftPct] = useState(50);
  const [mobilePane, setMobilePane] = useState<'script' | 'cinema'>('script');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const currentScene = useMemo(() => {
    if (scriptScenes.length === 0) return null;
    return scriptScenes.find((s) => s.id === selectedSceneId) ?? scriptScenes[0];
  }, [scriptScenes, selectedSceneId]);

  const sceneBlocks = useMemo(() => {
    if (!currentScene) return [];
    return blocks
      .filter((b) => b.sceneId === currentScene.id)
      .sort((a, b) => a.order - b.order);
  }, [blocks, currentScene]);

  const sceneShots = useMemo(() => {
    if (!currentScene) return [];
    return shots
      .filter((sh) => sh.sceneId === currentScene.id)
      .sort((a, b) => a.order - b.order);
  }, [shots, currentScene]);

  const activeShot = useMemo(() => {
    if (sceneShots.length === 0) return null;
    if (selectedShotId) {
      const found = sceneShots.find((s) => s.id === selectedShotId);
      if (found) return found;
    }
    if (selectedBlockId) {
      const linked = sceneShots.find((s) => s.scriptBlockIds.includes(selectedBlockId));
      if (linked) return linked;
    }
    return sceneShots[0];
  }, [sceneShots, selectedShotId, selectedBlockId]);

  const relevantRefs = useMemo(() => {
    if (!currentScene) return [];
    return projectReferences.filter(
      (r) => r.shotId === activeShot?.id || r.sceneId === currentScene.id
    );
  }, [projectReferences, currentScene, activeShot]);

  const startResize = () => {
    draggingRef.current = true;
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftPct(Math.min(72, Math.max(28, pct)));
    };
    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Mobile Switcher */}
      <div className="split-mobile-tabs">
        <button
          type="button"
          className={`btn btn-sm ${mobilePane === 'script' ? 'btn-primary' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setMobilePane('script')}
        >
          <FileText size={14} /> Script
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mobilePane === 'cinema' ? 'btn-primary' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setMobilePane('cinema')}
        >
          <Camera size={14} /> Cinematography ({sceneShots.length})
        </button>
      </div>

      <div ref={containerRef} className="split-container" style={{ flex: 1, minHeight: 0 }}>
        {/* Left Panel: Script */}
        <div
          className={`split-pane ${mobilePane !== 'script' ? 'hidden-mobile' : ''}`}
          style={{ width: `${leftPct}%`, overflow: 'hidden' }}
        >
          <ScriptsView embeddedInSplit />
        </div>

        {/* Resizable Handle */}
        <div
          className="split-resizer"
          onMouseDown={startResize}
          title="Drag to resize panels"
          role="separator"
          aria-orientation="vertical"
        />

        {/* Right Panel: Cinematography & References */}
        <div
          className={`split-pane ${mobilePane !== 'cinema' ? 'hidden-mobile' : ''}`}
          style={{ flex: 1, background: 'var(--bg-app)' }}
        >
          {currentScene ? (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {/* Shot Switcher Bar */}
              <div
                style={{
                  padding: '10px 14px',
                  background: 'var(--bg-surface)',
                  borderBottom: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--accent)' }}>
                  SHOTS
                </span>
                {sceneShots.map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    className={`btn btn-sm ${activeShot?.id === sh.id ? 'btn-primary' : ''}`}
                    onClick={() => setSelectedShotId(sh.id)}
                  >
                    #{sh.shotNumber} {sh.title}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    void createShot(
                      currentScene.id,
                      selectedBlockId ? [selectedBlockId] : []
                    )
                  }
                >
                  <Plus size={13} /> New Shot
                </button>
              </div>

              {activeShot ? (
                <ShotInspector shot={activeShot} sceneBlocks={sceneBlocks} />
              ) : (
                <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                  No shots in this scene yet. Click &ldquo;New Shot&rdquo; to add one.
                </div>
              )}

              {/* Associated References Strip */}
              {relevantRefs.length > 0 && (
                <div
                  style={{
                    margin: '0 16px 24px',
                    padding: 12,
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div className="field-label" style={{ marginBottom: 8 }}>
                    Scene / Shot Visual References
                  </div>
                  <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
                    {relevantRefs.map((ref) => (
                      <div
                        key={ref.id}
                        style={{
                          width: 170,
                          flexShrink: 0,
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 8,
                          overflow: 'hidden',
                        }}
                      >
                        {(ref.thumbnailUrl || (ref.kind === 'image' && ref.url)) && (
                          <img
                            src={ref.thumbnailUrl || ref.url}
                            alt={ref.title}
                            style={{ width: '100%', height: 90, objectFit: 'cover', display: 'block' }}
                          />
                        )}
                        {ref.kind === 'palette' && ref.colors.length > 0 && (
                          <div style={{ display: 'flex', height: 40 }}>
                            {ref.colors.map((c, idx) => (
                              <div key={idx} style={{ flex: 1, background: c }} />
                            ))}
                          </div>
                        )}
                        <div style={{ padding: 8, fontSize: 12 }}>
                          <div style={{ fontWeight: 600 }}>{ref.title}</div>
                          {ref.url && (
                            <a
                              href={ref.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4 }}
                            >
                              Open <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ padding: 32, color: 'var(--text-muted)' }}>
              No active scene selected.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
