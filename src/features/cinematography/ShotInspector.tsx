import React, { useState } from 'react';
import { ExternalLink, FileText, Link2, Plus, Trash2 } from 'lucide-react';
import {
  BLEND_TYPE_OPTIONS,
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

  const fps = shot.fps ?? 24;
  const durationSec = shot.durationSec ?? 4;
  const totalFrames = Math.round(fps * durationSec);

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
            Timeline Clip / Shot Title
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

      {/* Unity Timeline & Render Specs Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: 10,
          padding: 12,
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-sm)',
        }}
      >
        <div>
          <label className="field-label" htmlFor="shot-pipeline">
            Render Pipeline
          </label>
          <select
            id="shot-pipeline"
            className="select"
            value={shot.renderPipeline ?? 'HDRP'}
            onChange={(e) =>
              updateShot(shot.id, {
                renderPipeline: e.target.value as 'HDRP' | 'URP' | 'Built-in',
              })
            }
          >
            <option value="HDRP">HDRP</option>
            <option value="URP">URP</option>
            <option value="Built-in">Built-in</option>
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor="shot-fps">
            Timeline FPS
          </label>
          <select
            id="shot-fps"
            className="select"
            value={fps}
            onChange={(e) => updateShot(shot.id, { fps: Number(e.target.value) })}
          >
            <option value={24}>24 fps</option>
            <option value={30}>30 fps</option>
            <option value={60}>60 fps</option>
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor="shot-dur">
            Duration ({totalFrames}f)
          </label>
          <input
            id="shot-dur"
            type="number"
            min={0.5}
            step={0.5}
            className="input"
            style={{ fontFamily: 'var(--font-mono)' }}
            value={durationSec}
            onChange={(e) => updateShot(shot.id, { durationSec: Number(e.target.value) || 1 })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-blend">
            Cinemachine Blend
          </label>
          <select
            id="shot-blend"
            className="select"
            value={shot.blendType ?? 'EaseInOut (0.5s)'}
            onChange={(e) => updateShot(shot.id, { blendType: e.target.value })}
          >
            {BLEND_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="field-label" htmlFor="shot-desc">
          Director Beat & Framing Summary
        </label>
        <textarea
          id="shot-desc"
          className="textarea"
          placeholder="What happens in frame, focal subject, camera beat..."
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

      {/* Cinemachine Virtual Camera & Physical Lens */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 12,
        }}
      >
        <div>
          <label className="field-label" htmlFor="shot-size">
            Framing / Shot Size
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
            Cinemachine Rig / Motion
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
            {!CAMERA_MOVEMENT_OPTIONS.includes(shot.cameraMovement) && (
              <option value={shot.cameraMovement}>{shot.cameraMovement}</option>
            )}
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor="shot-lens">
            Physical Camera / Lens
          </label>
          <input
            id="shot-lens"
            className="input"
            placeholder="e.g. 35mm f/2.0 • DoF Focus"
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
            Transform, Follow & LookAt Targets
          </label>
          <textarea
            id="shot-pos"
            className="textarea"
            placeholder="Follow: Player_Root | LookAt: Head_Target | Offset (0, 1.6, -2.5)"
            value={shot.cameraPosition}
            onChange={(e) => updateShot(shot.id, { cameraPosition: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-light">
            Lighting, Fog & Volume Profile
          </label>
          <textarea
            id="shot-light"
            className="textarea"
            placeholder="Volumetric Fog, Area/Spot lights, Baked GI, Bloom, Exposure..."
            value={shot.lightingSetup}
            onChange={(e) => updateShot(shot.id, { lightingSetup: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-grade">
            Post-Processing & Color Grading (ACES / LUT)
          </label>
          <textarea
            id="shot-grade"
            className="textarea"
            placeholder="ACES Tonemapping, Lift/Gamma/Gain, White Balance, Vignette..."
            value={shot.colorGradingNotes}
            onChange={(e) => updateShot(shot.id, { colorGradingNotes: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-env">
            Unity Scene & Prefab Environment
          </label>
          <textarea
            id="shot-env"
            className="textarea"
            placeholder="Scene hierarchy, Terrain, HDRI Sky, Planar Reflection Probes..."
            value={shot.environmentDetails}
            onChange={(e) => updateShot(shot.id, { environmentDetails: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-props">
            Characters, Animator & Prefab Props
          </label>
          <textarea
            id="shot-props"
            className="textarea"
            placeholder="Character prefab, Animator state/clip, Blendshapes, Physics..."
            value={shot.propsAndObjects}
            onChange={(e) => updateShot(shot.id, { propsAndObjects: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-vfx">
            VFX Graph, Particles & Shaders
          </label>
          <textarea
            id="shot-vfx"
            className="textarea"
            placeholder="VFX Graph assets, Shader Graph materials, Decals, Particles..."
            value={shot.visualEffects}
            onChange={(e) => updateShot(shot.id, { visualEffects: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-audio">
            Timeline Audio, Ambience & SFX
          </label>
          <textarea
            id="shot-audio"
            className="textarea"
            placeholder="Timeline AudioTrack clips, Spatializer, FMOD/Wwise cues..."
            value={shot.audioNotes}
            onChange={(e) => updateShot(shot.id, { audioNotes: e.target.value })}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="shot-unity">
            Unity Timeline & Recorder Notes
          </label>
          <textarea
            id="shot-unity"
            className="textarea"
            style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
            placeholder="CinemachineVCam_01, Timeline Track, Recorder 4K ProRes/MP4..."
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
