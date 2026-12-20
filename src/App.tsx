import React from 'react';
import { AuthGate } from './components/AuthGate';
import { StudioShell } from './components/StudioShell';
import { CinematographyView } from './features/cinematography/CinematographyView';
import { ProductionView } from './features/production/ProductionView';
import { ProjectsView } from './features/projects/ProjectsView';
import { ReferencesView } from './features/references/ReferencesView';
import { ScriptsView } from './features/script/ScriptsView';
import { SettingsView } from './features/settings/SettingsView';
import { SplitView } from './features/split/SplitView';
import { AuthProvider } from './state/AuthContext';
import { StudioProvider, useStudio } from './state/StudioContext';

const StudioRouter: React.FC = () => {
  const { loading, activeNav } = useStudio();

  if (loading) {
    return (
      <div
        style={{
          height: '100%',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--bg-app)',
          color: 'var(--text-secondary)',
          fontSize: 13.5,
        }}
      >
        Loading AitherJam Film Studio…
      </div>
    );
  }

  const renderView = () => {
    switch (activeNav) {
      case 'projects':
        return <ProjectsView />;
      case 'scripts':
        return <ScriptsView />;
      case 'cinematography':
        return <CinematographyView />;
      case 'references':
        return <ReferencesView />;
      case 'production':
        return <ProductionView />;
      case 'split':
        return <SplitView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <ProjectsView />;
    }
  };

  return <StudioShell>{renderView()}</StudioShell>;
};

export function App() {
  return (
    <AuthProvider>
      <AuthGate>
        <StudioProvider>
          <StudioRouter />
        </StudioProvider>
      </AuthGate>
    </AuthProvider>
  );
}

export default App;
