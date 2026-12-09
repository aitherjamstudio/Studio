import React, { useState } from 'react';
import { ExternalLink, FileText, Link2, Plus, Trash2 } from 'lucide-react';
import {
  CAMERA_ANGLE_OPTIONS,
  CAMERA_MOVEMENT_OPTIONS,
  createId,
  PRODUCTION_STATUS_LABELS,
  SHOT_SIZE_OPTIONS,
} from '../../models/defaults';
import type { ProductionStatus, ScriptBlock, Shot } from '../../models/types';
import { useStudio } from '../../state/StudioContext';

interface ShotInspectorProps {
  shot: Shot;
  sceneBlocks: ScriptBlock[];
  onJumpToScript?: (sceneId: string, blockId: string) => void;
}

export const ShotInspector: React.FC<ShotInspectorProps> = ({
  shot,
  sceneBlocks,
  onJumpToScript,
}) => {
  const { updateShot, deleteShot, toggleShotBlockLink } = useStudio();
  const [refTitle, setRefTitle] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [refType, setRefType] = useState<'image' | 'video' | 'other'>('image');

  const handleAddReferenceLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refUrl.trim()) return;
    const next = [
      ...shot.referenceUrls,
      {
        id: createId('sref'),
        title: refTitle.trim() || refUrl.trim(),
        url: refUrl.trim(),
        type: refType,
      },
    ];
    updateShot(shot.id, { referenceUrls: next });
    setRefTitle('');
    setRefUrl('');
  };

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ width: 76 }}>
          <label className="field-label" htmlFor="shot-num">
            Shot #
          </label>
          <input
            id="shot-num"
            className="input"
            style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}
            value={shot.shotNumber}
            onChange={(e) => updateShot(shot.id, { shotNumber: e.target.value })}
          />
        </div>
        <div style={{ flex: '1 1 200px' }}>
          <label className="field-label" htmlFor="shot-title">
            Shot Title
          </label>
          <input
            id="shot-title"
            className="input"
            value={shot.title}
            onChange={(e) => updateShot(shot.id, { title: e.target.value })}
          />
        </div>
        <div style={{ width: 145 }}>
          <label className="field-label" htmlFor="shot-status">
            Status
          </label>
          <select
            id="shot-status"
            className="select"
            value={shot.productionStatus}
            onChange={(e) =>
              updateShot(shot.id, { productionStatus: e.target.value as ProductionStatus })
            }
          >
            {Object.entries(PRODUCTION_STATUS_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="field-label" htmlFor="shot-desc">
          Visual Description
        </label>
        <textarea
          id="shot-desc"
          className="textarea"
          placeholder="What happens in frame, composition, focal subject..."
          value={shot.description}
          onChange={(e) => updateShot(shot.id, { description: e.target.value })}
        />
      </div>

      {/* Connected Script Blocks */}
      <div
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-sm)',
          padding: 12,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            marginBottom: 8,
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--text-secondary)',
          }}
        >
          <Link2 size={13} style={{ color: 'var(--accent)' }} />
          <span>Connected Script Blocks ({shot.scriptBlockIds.length})</span>
        </div>

        {sceneBlocks.length === 0 ? (
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            No script blocks in this scene yet.
          </span>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
            {sceneBlocks.map((b) => {
              const linked = shot.scriptBlockIds.includes(b.id);
              return (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '5px 8px',
                    borderRadius: 5,
                    background: linked ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    border: `1px solid ${linked ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={linked}
                    onChange={() => toggleShotBlockLink(shot.id, b.id)}
                    aria-label={`Link block ${b.plainText.slice(0, 30)}`}
                  />
                  <span
                    style={{
                      fontSize: 12,
                      flex: 1,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {b.plainText || `[Empty ${b.type}]`}
                  </span>
                  {linked && onJumpToScript && (
                    <button
                      type="button"
                      className="tb-btn"
                      title="Open in Script Editor"
                      onClick={() => onJumpToScript(shot.sceneId, b.id)}
                    >
                      <FileText size={13} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Camera & Lens Specs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 12,
        }}
      >
        <div>
          <label className="field-label" htmlFor="shot-size">
            Shot Size
          </label>
          <select
            id="shot-size"
            className="select"
            value={shot.shotSize}
            onChange={(e) => updateShot(shot.id, { shotSize: e.target.value })}
          >
            {SHOT_SIZE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor="shot-angle">
            Camera Angle
          </label>
          <select
            id="shot-angle"
            className="select"
            value={shot.cameraAngle}
            onChange={(e) => updateShot(shot.id, { cameraAngle: e.target.value })}
          >
            {CAMERA_ANGLE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor="shot-move">
            Camera Movement
          </label>
          <select
            id="shot-move"
            className="select"
            value={shot.cameraMovement}
            onChange={(e) => updateShot(shot.id, { cameraMovement: e.target.value })}
          >
            {CAMERA_MOVEMENT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor="shot-lens">
            Lens & Focal Length
          </label>
          <input
            id="shot-lens"
            className="input"
            placeholder="e.g. 35mm Anamorphic f/2.0"
            value={shot.lensFocalLength}
            onChange={(e) => updateShot(shot.id, { lensFocalLength: e.target.value })}
          />
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 12,
        }}
      >
        <div>
          <label className="field-label" htmlFor="shot-pos">
            Camera Position
          </label>
          <textarea
            id="shot-pos"
            className="textarea"
            value={shot.cameraPosition}
            onChange={(e) => updateShot(shot.id, { cameraPosition: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-light">
            Lighting Setup
          </label>
          <textarea
            id="shot-light"
            className="textarea"
            value={shot.lightingSetup}
            onChange={(e) => updateShot(shot.id, { lightingSetup: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-grade">
            Color Grading Notes
          </label>
          <textarea
            id="shot-grade"
            className="textarea"
            value={shot.colorGradingNotes}
            onChange={(e) => updateShot(shot.id, { colorGradingNotes: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-env">
            Environment Details
          </label>
          <textarea
            id="shot-env"
            className="textarea"
            value={shot.environmentDetails}
            onChange={(e) => updateShot(shot.id, { environmentDetails: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-props">
            Props & Objects
          </label>
          <textarea
            id="shot-props"
            className="textarea"
            value={shot.propsAndObjects}
            onChange={(e) => updateShot(shot.id, { propsAndObjects: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-vfx">
            Visual Effects (VFX)
          </label>
          <textarea
            id="shot-vfx"
            className="textarea"
            value={shot.visualEffects}
            onChange={(e) => updateShot(shot.id, { visualEffects: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-audio">
            Audio & Sound Notes
          </label>
          <textarea
            id="shot-audio"
            className="textarea"
            value={shot.audioNotes}
            onChange={(e) => updateShot(shot.id, { audioNotes: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-unity">
            Unity Implementation Instructions
          </label>
          <textarea
            id="shot-unity"
            className="textarea"
            style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
            placeholder="Cinemachine camera, HDRP volume, shaders, Timeline..."
            value={shot.unityInstructions}
            onChange={(e) => updateShot(shot.id, { unityInstructions: e.target.value })}
          />
        </div>
      </div>

      {/* Shot Reference Images & Video Links */}
      <div
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-sm)',
          padding: 12,
        }}
      >
        <div className="field-label" style={{ marginBottom: 8 }}>
          Shot Reference Images & Video Links
        </div>
        {shot.referenceUrls.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
            {shot.referenceUrls.map((ref) => (
              <div
                key={ref.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 8px',
                  background: 'var(--bg-surface)',
                  borderRadius: 5,
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <span style={{ fontSize: 11, color: 'var(--accent)', textTransform: 'uppercase' }}>
                  {ref.type}
                </span>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    flex: 1,
                    fontSize: 12.5,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {ref.title}
                </a>
                <a href={ref.url} target="_blank" rel="noreferrer" className="tb-btn">
                  <ExternalLink size={13} />
                </a>
                <button
                  type="button"
                  className="tb-btn"
                  style={{ color: '#fca5a5' }}
                  onClick={() =>
                    updateShot(shot.id, {
                      referenceUrls: shot.referenceUrls.filter((r) => r.id !== ref.id),
                    })
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAddReferenceLink} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 92 }}
            value={refType}
            onChange={(e) => setRefType(e.target.value as 'image' | 'video' | 'other')}
          >
            <option value="image">Image</option>
            <option value="video">Video</option>
            <option value="other">Link</option>
          </select>
          <input
            className="input"
            style={{ flex: '1 1 120px' }}
            placeholder="Label (optional)"
            value={refTitle}
            onChange={(e) => setRefTitle(e.target.value)}
          />
          <input
            type="url"
            className="input"
            style={{ flex: '2 1 180px' }}
            placeholder="https://..."
            value={refUrl}
            onChange={(e) => setRefUrl(e.target.value)}
          />
          <button type="submit" className="btn btn-sm">
            <Plus size={13} /> Add
          </button>
        </form>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 6 }}>
        <button
          type="button"
          className="btn btn-sm btn-danger"
          onClick={() => void deleteShot(shot.id)}
        >
          <Trash2 size={13} /> Delete Shot
        </button>
      </div>
    </div>
  );
};
