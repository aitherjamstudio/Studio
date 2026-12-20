import React, { useState } from 'react';
import {
  Camera,
  CheckSquare,
  Clapperboard,
  Columns2,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  LogOut,
  Plus,
  Settings as SettingsIcon,
  X,
} from 'lucide-react';
import type { NavSection } from '../models/types';
import { StudioAiAssistant } from '../features/ai/StudioAiAssistant';
import { useAuth } from '../state/AuthContext';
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

const MOBILE_LEFT_ITEMS: NavItem[] = [
  { id: 'projects', label: 'Projects', shortLabel: 'Projects', icon: <FolderKanban size={18} /> },
  { id: 'scripts', label: 'Scripts', shortLabel: 'Scripts', icon: <FileText size={18} /> },
];

const MOBILE_RIGHT_ITEMS: NavItem[] = [
  {
    id: 'cinematography',
    label: 'Cinematography',
    shortLabel: 'Cinema',
    icon: <Camera size={18} />,
  },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: <SettingsIcon size={18} /> },
];

const MOBILE_MORE_ITEMS: Array<NavItem & { hint: string }> = [
  {
    id: 'production',
    label: 'Production',
    shortLabel: 'Prod',
    hint: 'Shot checklists & Unity pipeline',
    icon: <CheckSquare size={19} />,
  },
  {
    id: 'references',
    label: 'References',
    shortLabel: 'Refs',
    hint: 'Moodboard, links & palettes',
    icon: <ImageIcon size={19} />,
  },
  {
    id: 'split',
    label: 'Split View',
    shortLabel: 'Split',
    hint: 'Switch between Script & Cinema',
    icon: <Columns2 size={19} />,
  },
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
  const { user, signOut } = useAuth();

  const [moreOpen, setMoreOpen] = useState(false);

  const fullBleedView =
    activeNav === 'scripts' || activeNav === 'cinematography' || activeNav === 'split';

  const isMoreRouteActive =
    activeNav === 'production' || activeNav === 'references' || activeNav === 'split';

  const handleMobileSelect = (nav: NavSection) => {
    setActiveNav(nav);
    setMoreOpen(false);
  };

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
          <button
            type="button"
            className="nav-item"
            onClick={() => void signOut()}
            title={`Sign out (${user?.email ?? ''})`}
          >
            <LogOut size={16} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Sign Out
            </span>
          </button>
          <div
            style={{
              padding: '2px 10px 4px',
              fontSize: 10.5,
              color: 'var(--text-muted)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={user?.email ?? ''}
          >
            {user?.email ?? 'Firebase Cloud + Offline'}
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
                  onClick={() => handleMobileSelect('projects')}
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
                    className="select topbar-script-select"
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
              className={`btn btn-sm topbar-split-btn ${activeNav === 'split' ? 'btn-primary' : ''}`}
              onClick={() => setActiveNav(activeNav === 'split' ? 'scripts' : 'split')}
              title="Toggle Split View (Script + Cinematography)"
            >
              <Columns2 size={14} />
              <span className="topbar-split-label">Split</span>
            </button>

            <div className={`save-badge ${saveState}`} title="Firebase Firestore + offline cache status">
              <span className="save-dot" />
              <span className="save-badge-text">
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

      {/* Mobile Center "+" Popup Menu */}
      {moreOpen && (
        <div
          className="mobile-more-backdrop"
          onClick={() => setMoreOpen(false)}
          aria-hidden="true"
        >
          <div
            className="mobile-more-sheet"
            role="menu"
            aria-label="More studio views"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-more-title">More Views</div>
            <div className="mobile-more-grid">
              {MOBILE_MORE_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  className={`mobile-more-item ${activeNav === item.id ? 'active' : ''}`}
                  onClick={() => handleMobileSelect(item.id)}
                >
                  <span className="mobile-more-icon">{item.icon}</span>
                  <span className="mobile-more-text">
                    <span className="mobile-more-label">{item.label}</span>
                    <span className="mobile-more-hint">{item.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation with Center "+" Button */}
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {MOBILE_LEFT_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`mobile-nav-btn ${activeNav === item.id ? 'active' : ''}`}
            onClick={() => handleMobileSelect(item.id)}
          >
            {item.icon}
            <span>{item.shortLabel}</span>
          </button>
        ))}

        <button
          type="button"
          className={`mobile-nav-fab ${moreOpen ? 'open' : ''} ${
            isMoreRouteActive ? 'has-active' : ''
          }`}
          onClick={() => setMoreOpen((v) => !v)}
          aria-label={moreOpen ? 'Close more menu' : 'Open more menu'}
          aria-expanded={moreOpen}
        >
          {moreOpen ? <X size={22} /> : <Plus size={22} />}
        </button>

        {MOBILE_RIGHT_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`mobile-nav-btn ${activeNav === item.id ? 'active' : ''}`}
            onClick={() => handleMobileSelect(item.id)}
          >
            {item.icon}
            <span>{item.shortLabel}</span>
          </button>
        ))}
      </nav>

      {/* Floating Right-Side Studio AI Assistant */}
      <StudioAiAssistant />
    </div>
  );
};
