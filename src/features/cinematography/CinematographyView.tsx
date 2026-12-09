import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  FileText,
  GripVertical,
  Plus,
} from 'lucide-react';
import { PRODUCTION_STATUS_LABELS, SCRIPT_BLOCK_TYPE_LABELS } from '../../models/defaults';
import { useStudio } from '../../state/StudioContext';
import { ShotInspector } from './ShotInspector';

export const CinematographyView: React.FC = () => {
  const {
    activeProject,
    activeScript,
    scriptScenes,
    blocks,
    shots,
    selectedSceneId,
    setSelectedSceneId,
    selectedShotId,
    setSelectedShotId,
    selectedBlockId,
    setSelectedBlockId,
    createShot,
    reorderShotsInScene,
    focusBlockInScript,
    setActiveNav,
  } = useStudio();

  const [draggedShotId, setDraggedShotId] = useState<string | null>(null);
  const [filterBlockId, setFilterBlockId] = useState<string | null>(null);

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

  const displayedShots = useMemo(() => {
    if (!filterBlockId) return sceneShots;
    return sceneShots.filter((sh) => sh.scriptBlockIds.includes(filterBlockId));
  }, [sceneShots, filterBlockId]);

  const activeShot = useMemo(() => {
    if (sceneShots.length === 0) return null;
    return sceneShots.find((sh) => sh.id === selectedShotId) ?? sceneShots[0];
  }, [sceneShots, selectedShotId]);

  if (!activeProject || !activeScript || !currentScene) {
    return (
      <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p>Select a project with at least one scene to plan cinematography.</p>
        <button type="button" className="btn btn-primary" onClick={() => setActiveNav('projects')}>
          Open Project Library
        </button>
      </div>
    );
  }

  const handleDropOnShot = (targetShotId: string) => {
    if (!draggedShotId || draggedShotId === targetShotId) return;
    const ids = sceneShots.map((s) => s.id);
    const fromIdx = ids.indexOf(draggedShotId);
    const toIdx = ids.indexOf(targetShotId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...ids];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    reorderShotsInScene(currentScene.id, next);
    setDraggedShotId(null);
  };

  const moveShot = (shotId: string, dir: -1 | 1) => {
    const ids = sceneShots.map((s) => s.id);
    const idx = ids.indexOf(shotId);
    const swap = idx + dir;
    if (idx < 0 || swap < 0 || swap >= ids.length) return;
    const next = [...ids];
    [next[idx], next[swap]] = [next[swap], next[idx]];
    reorderShotsInScene(currentScene.id, next);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Scene Context Header */}
      <div
        style={{
          padding: '10px 18px',
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>
            CINEMATOGRAPHY
          </span>
          <select
            aria-label="Select scene"
            className="select"
            style={{ width: 'auto', minWidth: 220, maxWidth: 360 }}
            value={currentScene.id}
            onChange={(e) => {
              setSelectedSceneId(e.target.value);
              setFilterBlockId(null);
            }}
          >
            {scriptScenes.map((sc, i) => (
              <option key={sc.id} value={sc.id}>
                Scene {i + 1}: {sc.heading}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setActiveNav('scripts')}
            title="Switch to Script Editor"
          >
            <FileText size={13} /> Edit Script
          </button>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() =>
            void createShot(currentScene.id, selectedBlockId ? [selectedBlockId] : [])
          }
        >
          <Plus size={14} /> Add Shot
        </button>
      </div>

      {/* Main Two-Column Cinematography Workspace */}
      <div className="cinema-layout" style={{ padding: 14, flex: 1 }}>
        {/* Left Column: Script Reference + Shot List */}
        <div className="cinema-col">
          {/* Live Scene Script Blocks */}
          <div
            style={{
              padding: '10px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
              SCRIPT BOXES ({sceneBlocks.length})
            </span>
            {filterBlockId && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ padding: '2px 7px', minHeight: 22, fontSize: 11 }}
                onClick={() => setFilterBlockId(null)}
              >
                Show all shots
              </button>
            )}
          </div>

          <div
            style={{
              maxHeight: '36%',
              overflowY: 'auto',
              padding: 8,
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {sceneBlocks.map((b, idx) => {
              const count = sceneShots.filter((sh) => sh.scriptBlockIds.includes(b.id)).length;
              const isFiltered = filterBlockId === b.id;
              return (
                <div
                  key={b.id}
                  onClick={() => {
                    setSelectedBlockId(b.id);
                    setFilterBlockId(isFiltered ? null : b.id);
                  }}
                  style={{
                    padding: '7px 9px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: isFiltered ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    border: `1px solid ${
                      isFiltered ? 'var(--accent-border)' : 'var(--border-subtle)'
                    }`,
                    borderLeft: count > 0 ? '3px solid var(--accent)' : undefined,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 3,
                    }}
                  >
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      Box {idx + 1} • {SCRIPT_BLOCK_TYPE_LABELS[b.type]}
                    </span>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {count > 0 && (
                        <span style={{ fontSize: 10.5, color: 'var(--accent)' }}>
                          {count} shot{count > 1 ? 's' : ''}
                        </span>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ height: 22, minHeight: 22, padding: '0 6px', fontSize: 10.5 }}
                        title="Add shot for this script box"
                        onClick={(e) => {
                          e.stopPropagation();
                          void createShot(currentScene.id, [b.id]);
                        }}
                      >
                        <Plus size={11} /> Shot
                      </button>
                    </div>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                    {b.plainText || <em style={{ color: 'var(--text-muted)' }}>Empty block</em>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Drag-and-Drop Shot List */}
          <div
            style={{
              padding: '10px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
              SHOTS ({displayedShots.length})
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Drag to reorder</span>
          </div>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {displayedShots.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12.5 }}>
                <Camera size={22} style={{ marginBottom: 6 }} />
                <div>No shots yet. Add a shot to start planning.</div>
              </div>
            ) : (
              displayedShots.map((shot) => {
                const isSelected = activeShot?.id === shot.id;
                return (
                  <div
                    key={shot.id}
                    draggable
                    onDragStart={() => setDraggedShotId(shot.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnShot(shot.id)}
                    onDragEnd={() => setDraggedShotId(null)}
                    onClick={() => setSelectedShotId(shot.id)}
                    className={`shot-card ${isSelected ? 'selected' : ''} ${
                      draggedShotId === shot.id ? 'dragging' : ''
                    }`}
                    style={{ cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <GripVertical size={14} style={{ color: 'var(--text-muted)', cursor: 'grab' }} />
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 12,
                          fontWeight: 700,
                          color: 'var(--accent)',
                        }}
                      >
                        #{shot.shotNumber}
                      </span>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          flex: 1,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {shot.title}
                      </span>

                      <div style={{ display: 'flex', gap: 2 }}>
                        <button
                          type="button"
                          className="tb-btn"
                          style={{ height: 22, minWidth: 22 }}
                          title="Move shot up"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveShot(shot.id, -1);
                          }}
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          className="tb-btn"
                          style={{ height: 22, minWidth: 22 }}
                          title="Move shot down"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveShot(shot.id, 1);
                          }}
                        >
                          <ArrowDown size={12} />
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 6,
                        fontSize: 11,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span>{shot.renderPipeline ?? 'HDRP'}</span>
                      <span>•</span>
                      <span>{shot.shotSize}</span>
                      <span>•</span>
                      <span>{shot.cameraMovement}</span>
                      {shot.durationSec ? (
                        <>
                          <span>•</span>
                          <span>
                            {shot.durationSec}s ({Math.round((shot.fps ?? 24) * shot.durationSec)}f)
                          </span>
                        </>
                      ) : null}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className={`status-pill ${shot.productionStatus}`}>
                        {PRODUCTION_STATUS_LABELS[shot.productionStatus]}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {shot.scriptBlockIds.length} block{shot.scriptBlockIds.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Full Shot Inspector */}
        <div className="cinema-col" style={{ overflowY: 'auto' }}>
          {activeShot ? (
            <ShotInspector
              shot={activeShot}
              sceneBlocks={sceneBlocks}
              onJumpToScript={focusBlockInScript}
            />
          ) : (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              Select or create a shot to edit camera, lighting, audio, and Unity details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
