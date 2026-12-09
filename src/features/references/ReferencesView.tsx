import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  Film,
  Globe,
  Image as ImageIcon,
  Palette,
  Plus,
  Search,
  StickyNote,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type { ReferenceKind } from '../../models/types';
import { useStudio } from '../../state/StudioContext';

function extractYouTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.slice(1) || null;
    }
    if (u.hostname.includes('youtube.com')) {
      return u.searchParams.get('v') || u.pathname.split('/shorts/')[1] || null;
    }
  } catch {
    return null;
  }
  return null;
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const KIND_LABELS: Record<ReferenceKind, string> = {
  image: 'Image URL',
  youtube: 'YouTube',
  video: 'Video URL',
  website: 'Website Link',
  palette: 'Color Palette',
  note: 'Visual Note',
};

export const ReferencesView: React.FC = () => {
  const {
    activeProject,
    scriptScenes,
    projectShots,
    projectReferences,
    createReference,
    deleteReference,
    setActiveNav,
  } = useStudio();

  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [showAdd, setShowAdd] = useState(false);

  const [kind, setKind] = useState<ReferenceKind>('image');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [colorsInput, setColorsInput] = useState('#0E1014, #1C222B, #9E6234, #E09F5A');
  const [tagsInput, setTagsInput] = useState('');
  const [sceneId, setSceneId] = useState<string>('');
  const [shotId, setShotId] = useState<string>('');

  const filteredRefs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projectReferences.filter((r) => {
      if (kindFilter !== 'all' && r.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projectReferences, query, kindFilter]);

  if (!activeProject) {
    return (
      <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p>Select a project first to manage visual references.</p>
        <button type="button" className="btn btn-primary" onClick={() => setActiveNav('projects')}>
          Open Project Library
        </button>
      </div>
    );
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    let computedThumb = thumbnailUrl.trim();
    if (!computedThumb && kind === 'youtube' && url.trim()) {
      const ytId = extractYouTubeId(url.trim());
      if (ytId) computedThumb = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
    }
    if (!computedThumb && kind === 'image' && url.trim()) {
      computedThumb = url.trim();
    }

    const colors =
      kind === 'palette'
        ? colorsInput
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean)
        : [];

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    await createReference({
      projectId: activeProject.id,
      sceneId: sceneId || null,
      shotId: shotId || null,
      kind,
      title: title.trim() || 'Untitled Reference',
      description: description.trim(),
      url: url.trim(),
      thumbnailUrl: computedThumb,
      colors,
      tags,
    });

    setTitle('');
    setDescription('');
    setUrl('');
    setThumbnailUrl('');
    setTagsInput('');
    setSceneId('');
    setShotId('');
    setShowAdd(false);
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">References & Moodboard</h1>
          <p className="page-subtitle">
            Visual inspiration, lighting studies, YouTube clips, and color palettes for{' '}
            <strong>{activeProject.title}</strong>.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add Reference
        </button>
      </div>

      <div className="toolbar-row">
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 340 }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            type="search"
            className="input"
            style={{ paddingLeft: 32 }}
            placeholder="Search references or tags..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select
          aria-label="Filter reference type"
          className="select"
          style={{ width: 'auto', minWidth: 150 }}
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
        >
          <option value="all">All Types</option>
          {Object.entries(KIND_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {filteredRefs.length === 0 ? (
        <div className="panel" style={{ padding: 36, textAlign: 'center', color: 'var(--text-secondary)' }}>
          <ImageIcon size={28} style={{ color: 'var(--text-muted)', marginBottom: 8 }} />
          <p style={{ margin: '0 0 12px' }}>No visual references added for this project yet.</p>
          <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <Plus size={15} /> Add Reference
          </button>
        </div>
      ) : (
        <div className="ref-grid">
          {filteredRefs.map((ref) => {
            const linkedScene = scriptScenes.find((s) => s.id === ref.sceneId);
            const linkedShot = projectShots.find((sh) => sh.id === ref.shotId);

            return (
              <article key={ref.id} className="ref-card">
                <div className="ref-media">
                  {ref.kind === 'palette' && ref.colors.length > 0 ? (
                    <div style={{ display: 'flex', width: '100%', height: '100%' }}>
                      {ref.colors.map((c, idx) => (
                        <div
                          key={idx}
                          style={{
                            flex: 1,
                            background: c,
                            display: 'flex',
                            alignItems: 'flex-end',
                            justifyContent: 'center',
                            paddingBottom: 6,
                          }}
                          title={c}
                        >
                          <span
                            style={{
                              fontSize: 10,
                              fontFamily: 'var(--font-mono)',
                              background: 'rgba(0,0,0,0.55)',
                              padding: '1px 4px',
                              borderRadius: 3,
                            }}
                          >
                            {c}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : ref.thumbnailUrl ? (
                    <img src={ref.thumbnailUrl} alt={ref.title} loading="lazy" />
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 6,
                        color: 'var(--text-muted)',
                        padding: 16,
                        textAlign: 'center',
                      }}
                    >
                      {ref.kind === 'youtube' && <Video size={28} />}
                      {ref.kind === 'video' && <Film size={28} />}
                      {ref.kind === 'website' && <Globe size={28} />}
                      {ref.kind === 'note' && <StickyNote size={28} />}
                      {ref.kind === 'image' && <ImageIcon size={28} />}
                      {ref.url && (
                        <span style={{ fontSize: 11.5 }}>{getDomain(ref.url)}</span>
                      )}
                    </div>
                  )}
                </div>

                <div style={{ padding: 14, flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 600 }}>{ref.title}</h3>
                    <span
                      style={{
                        fontSize: 10.5,
                        color: 'var(--accent)',
                        textTransform: 'uppercase',
                        flexShrink: 0,
                      }}
                    >
                      {KIND_LABELS[ref.kind]}
                    </span>
                  </div>

                  {ref.description && (
                    <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {ref.description}
                    </p>
                  )}

                  {(linkedScene || linkedShot) && (
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {linkedScene && <span>{linkedScene.heading}</span>}
                      {linkedScene && linkedShot && <span> • </span>}
                      {linkedShot && <span>Shot #{linkedShot.shotNumber}</span>}
                    </div>
                  )}

                  {ref.tags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {ref.tags.map((t, i) => (
                        <span
                          key={i}
                          style={{
                            fontSize: 11,
                            padding: '2px 7px',
                            borderRadius: 99,
                            background: 'var(--bg-elevated)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}

                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: 8,
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    {ref.url ? (
                      <a
                        href={ref.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-sm"
                      >
                        <ExternalLink size={12} /> Open Link
                      </a>
                    ) : (
                      <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        <Palette size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        Local reference
                      </span>
                    )}

                    <button
                      type="button"
                      className="tb-btn"
                      style={{ color: '#fca5a5' }}
                      title="Delete reference"
                      onClick={() => void deleteReference(ref.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Reference Modal */}
      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Visual Reference</h2>
              <button type="button" className="tb-btn" onClick={() => setShowAdd(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="field-label" htmlFor="ref-kind">
                  Reference Type
                </label>
                <select
                  id="ref-kind"
                  className="select"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as ReferenceKind)}
                >
                  {Object.entries(KIND_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="ref-title">
                  Title
                </label>
                <input
                  id="ref-title"
                  className="input"
                  required
                  placeholder="e.g. Blade Runner 2049 Orange Haze"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {kind !== 'palette' && kind !== 'note' && (
                <div>
                  <label className="field-label" htmlFor="ref-url">
                    URL
                  </label>
                  <input
                    id="ref-url"
                    type="url"
                    className="input"
                    placeholder="https://..."
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                </div>
              )}

              {kind === 'palette' && (
                <div>
                  <label className="field-label" htmlFor="ref-colors">
                    Hex Colors (comma-separated)
                  </label>
                  <input
                    id="ref-colors"
                    className="input"
                    value={colorsInput}
                    onChange={(e) => setColorsInput(e.target.value)}
                  />
                </div>
              )}

              {(kind === 'website' || kind === 'video') && (
                <div>
                  <label className="field-label" htmlFor="ref-thumb">
                    Thumbnail Image URL (optional fallback preview)
                  </label>
                  <input
                    id="ref-thumb"
                    type="url"
                    className="input"
                    placeholder="https://..."
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                  />
                </div>
              )}

              <div>
                <label className="field-label" htmlFor="ref-desc">
                  Notes / Description
                </label>
                <textarea
                  id="ref-desc"
                  className="textarea"
                  placeholder="Why this reference matters for lighting, framing, or Unity shaders..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="field-label" htmlFor="ref-scene">
                    Associate Scene
                  </label>
                  <select
                    id="ref-scene"
                    className="select"
                    value={sceneId}
                    onChange={(e) => setSceneId(e.target.value)}
                  >
                    <option value="">None</option>
                    {scriptScenes.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.heading}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="field-label" htmlFor="ref-shot">
                    Associate Shot
                  </label>
                  <select
                    id="ref-shot"
                    className="select"
                    value={shotId}
                    onChange={(e) => setShotId(e.target.value)}
                  >
                    <option value="">None</option>
                    {projectShots.map((sh) => (
                      <option key={sh.id} value={sh.id}>
                        #{sh.shotNumber} {sh.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="ref-tags">
                  Tags (comma-separated)
                </label>
                <input
                  id="ref-tags"
                  className="input"
                  placeholder="lighting, volumetric, concrete, lens"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Reference
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
