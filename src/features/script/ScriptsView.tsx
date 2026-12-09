import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Camera,
  Highlighter,
  Indent,
  Italic,
  List,
  ListOrdered,
  Outdent,
  Plus,
  Redo2,
  Search,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  X,
} from 'lucide-react';
import { SCRIPT_BLOCK_TYPE_LABELS } from '../../models/defaults';
import type { ScriptBlockType } from '../../models/types';
import { useStudio } from '../../state/StudioContext';
import { ScriptBlockEditor } from './ScriptBlockEditor';

const BLOCK_PLACEHOLDERS: Record<ScriptBlockType, string> = {
  scene_heading: 'INT. LOCATION - NIGHT',
  action: 'Describe visual action, atmosphere, and movement...',
  character: 'CHARACTER NAME',
  dialogue: 'Character spoken dialogue...',
  parenthetical: '(quietly, looking away)',
  transition: 'CUT TO:',
  heading: 'Section heading...',
  paragraph: 'Write notes or narrative prose...',
};

export const ScriptsView: React.FC<{ embeddedInSplit?: boolean }> = ({
  embeddedInSplit = false,
}) => {
  const {
    activeProject,
    activeScript,
    scriptScenes,
    blocks,
    shots,
    settings,
    selectedSceneId,
    setSelectedSceneId,
    selectedBlockId,
    setSelectedBlockId,
    createScript,
    createScene,
    updateScene,
    deleteScene,
    createBlock,
    updateBlock,
    deleteBlock,
    moveBlock,
    createShot,
    focusShotInCinematography,
    setActiveNav,
  } = useStudio();

  const activeEditorRef = useRef<Editor | null>(null);
  const [, setToolbarTick] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newScriptTitle, setNewScriptTitle] = useState('');
  const [showNewScript, setShowNewScript] = useState(false);
  const [autoFocusBlockId, setAutoFocusBlockId] = useState<string | null>(null);

  // Ensure a valid scene is selected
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

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !activeScript) return [];
    return blocks
      .filter(
        (b) =>
          b.scriptId === activeScript.id &&
          b.plainText.toLowerCase().includes(q)
      )
      .slice(0, 25);
  }, [blocks, searchQuery, activeScript]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!activeProject || !activeScript) {
    return (
      <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p>Select or create a project in the Project Library to start writing.</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setActiveNav('projects')}
        >
          Go to Projects
        </button>
      </div>
    );
  }

  const handleFocusEditor = (ed: Editor, blockId: string) => {
    activeEditorRef.current = ed;
    setSelectedBlockId(blockId);
    setToolbarTick((t) => t + 1);
  };

  const handleEnterNewBlock = async (blockId: string) => {
    if (!currentScene) return;
    const current = sceneBlocks.find((b) => b.id === blockId);
    const nextType: ScriptBlockType =
      current?.type === 'character'
        ? 'dialogue'
        : current?.type === 'parenthetical'
        ? 'dialogue'
        : 'action';
    const created = await createBlock(currentScene.id, nextType, blockId);
    if (created) {
      setAutoFocusBlockId(created.id);
    }
  };

  const handleBackspaceEmpty = async (blockId: string) => {
    if (sceneBlocks.length <= 1) return;
    const idx = sceneBlocks.findIndex((b) => b.id === blockId);
    const prevBlock = idx > 0 ? sceneBlocks[idx - 1] : sceneBlocks[1];
    await deleteBlock(blockId);
    if (prevBlock) {
      setAutoFocusBlockId(prevBlock.id);
    }
  };

  const runCmd = (fn: (ed: Editor) => void) => {
    const ed = activeEditorRef.current;
    if (!ed) return;
    fn(ed);
    setToolbarTick((t) => t + 1);
  };

  const ed = activeEditorRef.current;

  return (
    <div className="script-workspace">
      {/* Scene Rail */}
      {!embeddedInSplit && (
        <aside className="scene-rail" aria-label="Scenes">
          <div className="scene-rail-header">
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
              SCENES ({scriptScenes.length})
            </span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className="tb-btn"
                title="New Script in Project"
                onClick={() => setShowNewScript(true)}
              >
                +Scr
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => void createScene()}
                title="Add Scene"
              >
                <Plus size={13} />
                <span>Scene</span>
              </button>
            </div>
          </div>

          <div className="scene-rail-list">
            {scriptScenes.map((sc, idx) => {
              const scShotCount = shots.filter((sh) => sh.sceneId === sc.id).length;
              const isActive = currentScene?.id === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  className={`scene-item ${isActive ? 'active' : ''}`}
                  onClick={() => setSelectedSceneId(sc.id)}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 11,
                      color: 'var(--text-muted)',
                      marginBottom: 2,
                    }}
                  >
                    <span>SCENE {idx + 1}</span>
                    {scShotCount > 0 && (
                      <span style={{ color: 'var(--accent)' }}>{scShotCount} shots</span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {sc.heading || 'Untitled Scene'}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Main Editor Column */}
      <div className="script-editor-pane">
        {/* Rich Text Formatting Toolbar */}
        <div className="format-toolbar" role="toolbar" aria-label="Script formatting">
          <button
            type="button"
            className="tb-btn"
            title="Undo (Ctrl+Z)"
            onClick={() => runCmd((e) => e.chain().focus().undo().run())}
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            className="tb-btn"
            title="Redo (Ctrl+Shift+Z)"
            onClick={() => runCmd((e) => e.chain().focus().redo().run())}
          >
            <Redo2 size={14} />
          </button>

          <div className="toolbar-sep" />

          <button
            type="button"
            className={`tb-btn ${ed?.isActive('bold') ? 'active' : ''}`}
            title="Bold (Ctrl+B)"
            onClick={() => runCmd((e) => e.chain().focus().toggleBold().run())}
          >
            <Bold size={14} />
          </button>
          <button
            type="button"
            className={`tb-btn ${ed?.isActive('italic') ? 'active' : ''}`}
            title="Italic (Ctrl+I)"
            onClick={() => runCmd((e) => e.chain().focus().toggleItalic().run())}
          >
            <Italic size={14} />
          </button>
          <button
            type="button"
            className={`tb-btn ${ed?.isActive('underline') ? 'active' : ''}`}
            title="Underline (Ctrl+U)"
            onClick={() => runCmd((e) => e.chain().focus().toggleUnderline().run())}
          >
            <UnderlineIcon size={14} />
          </button>

          <div className="toolbar-sep" />

          <label className="tb-btn" title="Text color" style={{ cursor: 'pointer', gap: 3 }}>
            <span style={{ fontSize: 11, fontWeight: 700 }}>A</span>
            <input
              type="color"
              aria-label="Text color"
              style={{ width: 14, height: 14, padding: 0, border: 'none', background: 'none' }}
              defaultValue="#eceef2"
              onChange={(e) => {
                const val = e.target.value;
                runCmd((editor) => editor.chain().focus().setColor(val).run());
              }}
            />
          </label>

          <label className="tb-btn" title="Highlight color" style={{ cursor: 'pointer', gap: 3 }}>
            <Highlighter size={13} />
            <input
              type="color"
              aria-label="Highlight color"
              style={{ width: 14, height: 14, padding: 0, border: 'none', background: 'none' }}
              defaultValue="#5c441c"
              onChange={(e) => {
                const val = e.target.value;
                runCmd((editor) => editor.chain().focus().toggleHighlight({ color: val }).run());
              }}
            />
          </label>

          <select
            aria-label="Font size"
            className="select"
            style={{ width: 'auto', padding: '2px 6px', fontSize: 11.5, height: 26 }}
            defaultValue=""
            onChange={(e) => {
              const size = e.target.value;
              if (!size) runCmd((editor) => editor.chain().focus().unsetFontSize().run());
              else runCmd((editor) => editor.chain().focus().setFontSize(size).run());
            }}
          >
            <option value="">Size</option>
            <option value="13px">13px</option>
            <option value="15px">15px</option>
            <option value="17px">17px</option>
            <option value="20px">20px</option>
            <option value="24px">24px</option>
          </select>

          <div className="toolbar-sep" />

          <button
            type="button"
            className={`tb-btn ${ed?.isActive({ textAlign: 'left' }) ? 'active' : ''}`}
            title="Align Left"
            onClick={() => runCmd((e) => e.chain().focus().setTextAlign('left').run())}
          >
            <AlignLeft size={14} />
          </button>
          <button
            type="button"
            className={`tb-btn ${ed?.isActive({ textAlign: 'center' }) ? 'active' : ''}`}
            title="Align Center"
            onClick={() => runCmd((e) => e.chain().focus().setTextAlign('center').run())}
          >
            <AlignCenter size={14} />
          </button>
          <button
            type="button"
            className={`tb-btn ${ed?.isActive({ textAlign: 'right' }) ? 'active' : ''}`}
            title="Align Right"
            onClick={() => runCmd((e) => e.chain().focus().setTextAlign('right').run())}
          >
            <AlignRight size={14} />
          </button>

          <div className="toolbar-sep" />

          <button
            type="button"
            className={`tb-btn ${ed?.isActive('bulletList') ? 'active' : ''}`}
            title="Bullet List"
            onClick={() => runCmd((e) => e.chain().focus().toggleBulletList().run())}
          >
            <List size={14} />
          </button>
          <button
            type="button"
            className={`tb-btn ${ed?.isActive('orderedList') ? 'active' : ''}`}
            title="Numbered List"
            onClick={() => runCmd((e) => e.chain().focus().toggleOrderedList().run())}
          >
            <ListOrdered size={14} />
          </button>
          <button
            type="button"
            className="tb-btn"
            title="Indent list item"
            onClick={() => runCmd((e) => e.chain().focus().sinkListItem('listItem').run())}
          >
            <Indent size={14} />
          </button>
          <button
            type="button"
            className="tb-btn"
            title="Outdent list item"
            onClick={() => runCmd((e) => e.chain().focus().liftListItem('listItem').run())}
          >
            <Outdent size={14} />
          </button>

          <div className="toolbar-sep" />

          <button
            type="button"
            className={`tb-btn ${ed?.isActive('heading', { level: 2 }) ? 'active' : ''}`}
            title="Heading 2"
            onClick={() => runCmd((e) => e.chain().focus().toggleHeading({ level: 2 }).run())}
          >
            H2
          </button>

          <button
            type="button"
            className={`tb-btn ${searchOpen ? 'active' : ''}`}
            style={{ marginLeft: 'auto' }}
            title="Search within script (Ctrl+F)"
            onClick={() => setSearchOpen((v) => !v)}
          >
            <Search size={14} />
          </button>
        </div>

        {/* Script Search Drawer */}
        {searchOpen && (
          <div
            style={{
              padding: '8px 14px',
              background: 'var(--bg-elevated)',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="search"
                className="input"
                autoFocus
                placeholder="Search dialogue, action, character names..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button
                type="button"
                className="tb-btn"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
              >
                <X size={15} />
              </button>
            </div>
            {searchQuery.trim() && (
              <div
                style={{
                  marginTop: 8,
                  maxHeight: 160,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                {searchResults.length === 0 ? (
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No matches.</span>
                ) : (
                  searchResults.map((b) => {
                    const sc = scriptScenes.find((s) => s.id === b.sceneId);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        className="scene-item"
                        style={{ padding: '5px 8px', background: 'var(--bg-surface)' }}
                        onClick={() => {
                          setSelectedSceneId(b.sceneId);
                          setSelectedBlockId(b.id);
                        }}
                      >
                        <div style={{ fontSize: 11, color: 'var(--accent)' }}>
                          {sc?.heading ?? 'Scene'} • {SCRIPT_BLOCK_TYPE_LABELS[b.type]}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-primary)' }}>
                          {b.plainText}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {/* Script Canvas */}
        <div className="script-scroll">
          {currentScene ? (
            <div className="script-page">
              {embeddedInSplit && scriptScenes.length > 1 && (
                <select
                  aria-label="Select scene"
                  className="select"
                  value={currentScene.id}
                  onChange={(e) => setSelectedSceneId(e.target.value)}
                >
                  {scriptScenes.map((sc, i) => (
                    <option key={sc.id} value={sc.id}>
                      Scene {i + 1}: {sc.heading}
                    </option>
                  ))}
                </select>
              )}

              {/* Scene Header Card */}
              <div className="scene-header-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <input
                    className="input"
                    style={{
                      fontFamily: 'var(--font-script)',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      fontSize: 14.5,
                    }}
                    value={currentScene.heading}
                    placeholder="INT. LOCATION - NIGHT"
                    onChange={(e) => updateScene(currentScene.id, { heading: e.target.value })}
                  />
                  {scriptScenes.length > 1 && (
                    <button
                      type="button"
                      className="tb-btn"
                      title="Delete Scene"
                      style={{ color: '#fca5a5' }}
                      onClick={() => void deleteScene(currentScene.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
                <input
                  className="input"
                  style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}
                  value={currentScene.summary}
                  placeholder="Scene beat summary or director's note..."
                  onChange={(e) => updateScene(currentScene.id, { summary: e.target.value })}
                />
              </div>

              {/* Script Boxes */}
              {sceneBlocks.map((block, boxIndex) => {
                const linkedShots = shots.filter((sh) =>
                  sh.scriptBlockIds.includes(block.id)
                );
                const isSelected = selectedBlockId === block.id;

                return (
                  <div
                    key={block.id}
                    className={`script-block-row ${isSelected ? 'selected' : ''} ${
                      linkedShots.length > 0 ? 'has-shots' : ''
                    }`}
                    style={{ border: isSelected ? undefined : '1px solid var(--border-subtle)' }}
                    onClick={() => setSelectedBlockId(block.id)}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: 112, flexShrink: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span
                          style={{
                            fontSize: 10.5,
                            fontFamily: 'var(--font-mono)',
                            color: 'var(--text-muted)',
                            minWidth: 18,
                          }}
                        >
                          {boxIndex + 1}.
                        </span>
                        <select
                          aria-label="Block type"
                          className="select"
                          style={{ padding: '3px 6px', fontSize: 11 }}
                          value={block.type}
                          onChange={(e) =>
                            updateBlock(block.id, { type: e.target.value as ScriptBlockType })
                          }
                        >
                          {Object.entries(SCRIPT_BLOCK_TYPE_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {settings.showBlockIds && (
                        <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                          {block.id.slice(0, 10)}
                        </span>
                      )}

                      {linkedShots.length > 0 && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{
                            padding: '2px 6px',
                            minHeight: 22,
                            fontSize: 11,
                            color: 'var(--accent)',
                            borderColor: 'var(--accent-border)',
                          }}
                          title="Jump to linked shot in Cinematography"
                          onClick={(e) => {
                            e.stopPropagation();
                            focusShotInCinematography(currentScene.id, linkedShots[0].id);
                          }}
                        >
                          <Camera size={11} />
                          <span>
                            {linkedShots.length} shot{linkedShots.length > 1 ? 's' : ''}
                          </span>
                        </button>
                      )}
                    </div>

                    <ScriptBlockEditor
                      block={block}
                      fontSize={settings.defaultFontSize}
                      placeholder={BLOCK_PLACEHOLDERS[block.type]}
                      autoFocus={autoFocusBlockId === block.id}
                      onAutoFocused={() => setAutoFocusBlockId(null)}
                      onFocusEditor={handleFocusEditor}
                      onChangeContent={(id, contentHtml, plainText) =>
                        updateBlock(id, { contentHtml, plainText })
                      }
                      onEnterNewBlock={handleEnterNewBlock}
                      onBackspaceEmpty={handleBackspaceEmpty}
                    />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flexShrink: 0 }}>
                      <div style={{ display: 'flex', gap: 2 }}>
                        <button
                          type="button"
                          className="tb-btn"
                          title="Add Shot linked to this block"
                          onClick={async (e) => {
                            e.stopPropagation();
                            const shot = await createShot(currentScene.id, [block.id]);
                            if (shot && !embeddedInSplit) {
                              focusShotInCinematography(currentScene.id, shot.id);
                            }
                          }}
                        >
                          <Camera size={13} />
                        </button>
                        <button
                          type="button"
                          className="tb-btn"
                          title="Move block up"
                          onClick={() => moveBlock(block.id, 'up')}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="tb-btn"
                          title="Move block down"
                          onClick={() => moveBlock(block.id, 'down')}
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          className="tb-btn"
                          title="Delete block"
                          style={{ color: '#fca5a5' }}
                          onClick={() => void deleteBlock(block.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Quick Add Box Bar */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 6,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                {(['action', 'character', 'dialogue', 'parenthetical', 'transition'] as ScriptBlockType[]).map(
                  (t) => (
                    <button
                      key={t}
                      type="button"
                      className="btn btn-sm"
                      onClick={async () => {
                        const created = await createBlock(
                          currentScene.id,
                          t,
                          sceneBlocks[sceneBlocks.length - 1]?.id
                        );
                        if (created) setAutoFocusBlockId(created.id);
                      }}
                    >
                      <Plus size={12} />
                      <span>{SCRIPT_BLOCK_TYPE_LABELS[t]}</span>
                    </button>
                  )
                )}
                <span style={{ marginLeft: 'auto', fontSize: 11.5, color: 'var(--text-muted)' }}>
                  Enter = new box • Shift+Enter = line break
                </span>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
              <p>No scenes in this script yet.</p>
              <button type="button" className="btn btn-primary" onClick={() => void createScene()}>
                <Plus size={15} /> Add First Scene
              </button>
            </div>
          )}
        </div>
      </div>

      {/* New Script Modal */}
      {showNewScript && (
        <div className="modal-backdrop" onClick={() => setShowNewScript(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Script</h2>
              <button type="button" className="tb-btn" onClick={() => setShowNewScript(false)}>
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await createScript(activeProject.id, newScriptTitle);
                setNewScriptTitle('');
                setShowNewScript(false);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div>
                <label className="field-label" htmlFor="new-script-title">
                  Script Title
                </label>
                <input
                  id="new-script-title"
                  className="input"
                  required
                  placeholder="e.g. Episode 02 — Draft 1"
                  value={newScriptTitle}
                  onChange={(e) => setNewScriptTitle(e.target.value)}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowNewScript(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Script
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
