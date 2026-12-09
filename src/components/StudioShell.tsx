import React from 'react';
import {
  Camera,
  CheckSquare,
  Clapperboard,
  Columns2,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  Settings as SettingsIcon,
} from 'lucide-react';
import type { NavSection } from '../models/types';
import { useStudio } from '../state/StudioContext';

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'projects', label: 'Projects', shortLabel: 'Projects', icon: <FolderKanban size={17} /> },
  { id: 'scripts', label: 'Scripts', shortLabel: 'Scripts', icon: <FileText size={17} /> },
  {
    id: 'cinematography',
    label: 'Cinematography',
    shortLabel: 'Cinema',
    icon: <Camera size={17} />,
  },
  { id: 'references', label: 'References', shortLabel: 'Refs', icon: <ImageIcon size={17} /> },
  {
    id: 'production',
    label: 'Production',
    shortLabel: 'Prod',
    icon: <CheckSquare size={17} />,
  },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: <SettingsIcon size={17} /> },
];

export const StudioShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeNav,
    setActiveNav,
    activeProject,
    activeScript,
    projectScripts,
    selectScript,
    saveState,
  } = useStudio();

  const fullBleedView =
    activeNav === 'scripts' || activeNav === 'cinematography' || activeNav === 'split';

  return (
    <div className="studio-shell">
      {/* Desktop / Tablet Sidebar */}
      <aside className="studio-sidebar" aria-label="Main navigation">
        <div>
          <div className="brand-header">
            <div className="brand-mark">
              <Clapperboard size={16} />
            </div>
            <div>
              <div className="brand-title">AitherJam</div>
              <div className="brand-subtitle">Film Studio</div>
            </div>
          </div>

          <nav className="nav-list">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeNav === item.id ? 'active' : ''}`}
                onClick={() => setActiveNav(item.id)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className={`nav-item ${activeNav === 'split' ? 'active' : ''}`}
            onClick={() => setActiveNav(activeNav === 'split' ? 'scripts' : 'split')}
            title="Script + Cinematography Split View"
          >
            <Columns2 size={17} />
            <span>Split View</span>
          </button>
          <div style={{ padding: '4px 10px', fontSize: 11, color: 'var(--text-muted)' }}>
            Firebase Cloud + Offline
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="studio-main">
        <header className="studio-topbar">
          <div className="topbar-left">
            {activeProject ? (
              <>
                <button
                  type="button"
                  className="topbar-project-pill"
                  onClick={() => setActiveNav('projects')}
                  title="Switch Project"
                >
                  <Clapperboard size={13} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {activeProject.title}
                  </span>
                </button>

                {projectScripts.length > 0 && activeNav !== 'projects' && (
                  <select
                    aria-label="Active script"
                    className="select"
                    style={{ width: 'auto', maxWidth: 210, padding: '4px 8px', fontSize: 12.5 }}
                    value={activeScript?.id ?? ''}
                    onChange={(e) => selectScript(e.target.value)}
                  >
                    {projectScripts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                )}
              </>
            ) : (
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                No project selected
              </span>
            )}
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className={`btn btn-sm ${activeNav === 'split' ? 'btn-primary' : ''}`}
              onClick={() => setActiveNav(activeNav === 'split' ? 'scripts' : 'split')}
              title="Toggle Split View (Script + Cinematography)"
            >
              <Columns2 size={14} />
              <span style={{ display: 'inline' }}>Split</span>
            </button>

            <div className={`save-badge ${saveState}`} title="Firebase Firestore + offline cache status">
              <span className="save-dot" />
              <span>
                {saveState === 'saving'
                  ? 'Syncing…'
                  : saveState === 'error'
                  ? 'Sync error'
                  : 'Synced'}
              </span>
            </div>
          </div>
        </header>

        <main className={`studio-content ${fullBleedView ? 'no-pad' : ''}`}>{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`mobile-nav-btn ${activeNav === item.id ? 'active' : ''}`}
            onClick={() => setActiveNav(item.id)}
          >
            {item.icon}
            <span>{item.shortLabel}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};
