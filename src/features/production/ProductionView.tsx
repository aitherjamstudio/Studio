import React, { useMemo, useState } from 'react';
import { Camera, CheckSquare, Plus, Trash2 } from 'lucide-react';
import { createId, PRODUCTION_STATUS_LABELS } from '../../models/defaults';
import type { ProductionStatus } from '../../models/types';
import { useStudio } from '../../state/StudioContext';

export const ProductionView: React.FC = () => {
  const {
    activeProject,
    scriptScenes,
    projectShots,
    updateShot,
    focusShotInCinematography,
    setActiveNav,
  } = useStudio();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sceneFilter, setSceneFilter] = useState<string>('all');
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});

  const stats = useMemo(() => {
    const totalShots = projectShots.length;
    const completedShots = projectShots.filter((s) => s.productionStatus === 'completed').length;
    const inProgressShots = projectShots.filter((s) => s.productionStatus === 'in_progress').length;
    const totalTasks = projectShots.reduce((sum, s) => sum + s.checklist.length, 0);
    const doneTasks = projectShots.reduce(
      (sum, s) => sum + s.checklist.filter((c) => c.done).length,
      0
    );
    const pct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
    return { totalShots, completedShots, inProgressShots, totalTasks, doneTasks, pct };
  }, [projectShots]);

  const filteredShots = useMemo(() => {
    return projectShots.filter((sh) => {
      if (statusFilter !== 'all' && sh.productionStatus !== statusFilter) return false;
      if (sceneFilter !== 'all' && sh.sceneId !== sceneFilter) return false;
      return true;
    });
  }, [projectShots, statusFilter, sceneFilter]);

  if (!activeProject) {
    return (
      <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p>Select a project to track Unity & post-production progress.</p>
        <button type="button" className="btn btn-primary" onClick={() => setActiveNav('projects')}>
          Open Project Library
        </button>
      </div>
    );
  }

  const toggleChecklistItem = (shotId: string, itemId: string) => {
    const shot = projectShots.find((s) => s.id === shotId);
    if (!shot) return;
    const nextChecklist = shot.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    const allDone = nextChecklist.length > 0 && nextChecklist.every((c) => c.done);
    const anyDone = nextChecklist.some((c) => c.done);
    const nextStatus: ProductionStatus = allDone
      ? 'completed'
      : anyDone && shot.productionStatus === 'not_started'
      ? 'in_progress'
      : shot.productionStatus;

    updateShot(shot.id, { checklist: nextChecklist, productionStatus: nextStatus });
  };

  const addCustomItem = (shotId: string) => {
    const label = (customDrafts[shotId] ?? '').trim();
    if (!label) return;
    const shot = projectShots.find((s) => s.id === shotId);
    if (!shot) return;
    const nextChecklist = [
      ...shot.checklist,
      { id: createId('chk'), label, done: false, isCustom: true },
    ];
    updateShot(shot.id, { checklist: nextChecklist });
    setCustomDrafts((prev) => ({ ...prev, [shotId]: '' }));
  };

  const removeCustomItem = (shotId: string, itemId: string) => {
    const shot = projectShots.find((s) => s.id === shotId);
    if (!shot) return;
    updateShot(shot.id, {
      checklist: shot.checklist.filter((c) => c.id !== itemId),
    });
  };

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Production Tracker</h1>
          <p className="page-subtitle">
            Shot-by-shot Unity build, lighting, rendering, and edit pipeline for{' '}
            <strong>{activeProject.title}</strong>.
          </p>
        </div>
      </div>

      {/* Compact Progress Strip */}
      <div
        className="panel"
        style={{
          padding: '14px 18px',
          marginBottom: 18,
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 20,
        }}
      >
        <div style={{ flex: '1 1 220px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
            <span style={{ color: 'var(--text-secondary)' }}>Overall Pipeline Completion</span>
            <strong style={{ color: 'var(--accent)' }}>{stats.pct}%</strong>
          </div>
          <div
            style={{
              height: 7,
              borderRadius: 99,
              background: 'var(--bg-elevated)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${stats.pct}%`,
                height: '100%',
                background: 'var(--accent)',
                transition: 'width 200ms ease',
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>{stats.totalShots}</strong> Total Shots
          </div>
          <div>
            <strong style={{ color: 'var(--status-in-progress)' }}>{stats.inProgressShots}</strong> In Progress
          </div>
          <div>
            <strong style={{ color: 'var(--status-completed)' }}>{stats.completedShots}</strong> Completed
          </div>
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>
              {stats.doneTasks}/{stats.totalTasks}
            </strong>{' '}
            Tasks
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="toolbar-row">
        <select
          aria-label="Filter by scene"
          className="select"
          style={{ width: 'auto', minWidth: 200 }}
          value={sceneFilter}
          onChange={(e) => setSceneFilter(e.target.value)}
        >
          <option value="all">All Scenes</option>
          {scriptScenes.map((sc, i) => (
            <option key={sc.id} value={sc.id}>
              Scene {i + 1}: {sc.heading}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by production status"
          className="select"
          style={{ width: 'auto', minWidth: 160 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {Object.entries(PRODUCTION_STATUS_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {filteredShots.length === 0 ? (
        <div className="panel" style={{ padding: 36, textAlign: 'center', color: 'var(--text-secondary)' }}>
          <CheckSquare size={28} style={{ color: 'var(--text-muted)', marginBottom: 8 }} />
          <p style={{ margin: 0 }}>
            No shots match the current filter. Create shots in Cinematography mode first.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filteredShots.map((shot) => {
            const sc = scriptScenes.find((s) => s.id === shot.sceneId);
            const doneCount = shot.checklist.filter((c) => c.done).length;

            return (
              <section key={shot.id} className="panel" style={{ padding: 16 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                    paddingBottom: 12,
                    borderBottom: '1px solid var(--border-subtle)',
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 700,
                          color: 'var(--accent)',
                        }}
                      >
                        #{shot.shotNumber}
                      </span>
                      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{shot.title}</h3>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        ({doneCount}/{shot.checklist.length})
                      </span>
                    </div>
                    {sc && (
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {sc.heading} • {shot.shotSize} • {shot.cameraMovement}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <select
                      aria-label={`Status for shot ${shot.shotNumber}`}
                      className="select"
                      style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                      value={shot.productionStatus}
                      onChange={(e) =>
                        updateShot(shot.id, {
                          productionStatus: e.target.value as ProductionStatus,
                        })
                      }
                    >
                      {Object.entries(PRODUCTION_STATUS_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => focusShotInCinematography(shot.sceneId, shot.id)}
                    >
                      <Camera size={13} /> Inspect
                    </button>
                  </div>
                </div>

                {/* Checklist Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                    gap: 8,
                    marginBottom: 12,
                  }}
                >
                  {shot.checklist.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '7px 10px',
                        borderRadius: 6,
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleChecklistItem(shot.id, item.id)}
                      />
                      <span
                        style={{
                          fontSize: 12.5,
                          flex: 1,
                          textDecoration: item.done ? 'line-through' : 'none',
                          color: item.done ? 'var(--text-muted)' : 'var(--text-primary)',
                        }}
                      >
                        {item.label}
                      </span>
                      {item.isCustom && (
                        <button
                          type="button"
                          className="tb-btn"
                          style={{ height: 20, minWidth: 20, color: '#fca5a5' }}
                          onClick={() => removeCustomItem(shot.id, item.id)}
                          title="Remove custom checklist item"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add Custom Checklist Item */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addCustomItem(shot.id);
                  }}
                  style={{ display: 'flex', gap: 8, maxWidth: 420 }}
                >
                  <input
                    className="input"
                    style={{ padding: '5px 9px', fontSize: 12.5 }}
                    placeholder="Add custom task (e.g. Bake lightmaps, Cloth sim)..."
                    value={customDrafts[shot.id] ?? ''}
                    onChange={(e) =>
                      setCustomDrafts((prev) => ({ ...prev, [shot.id]: e.target.value }))
                    }
                  />
                  <button type="submit" className="btn btn-sm">
                    <Plus size={13} /> Add Task
                  </button>
                </form>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
