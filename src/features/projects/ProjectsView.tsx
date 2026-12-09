import React, { useMemo, useState } from 'react';
import {
  Camera,
  Copy,
  Download,
  Edit3,
  FileText,
  Film,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { PRODUCTION_STATUS_LABELS } from '../../models/defaults';
import type { ProductionStatus, Project } from '../../models/types';
import { useStudio } from '../../state/StudioContext';

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const ProjectsView: React.FC = () => {
  const {
    projects,
    scripts,
    scenes,
    shots,
    activeProject,
    selectProject,
    createProject,
    updateProject,
    duplicateProject,
    deleteProject,
    exportProjectJson,
  } = useStudio();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [status, setStatus] = useState<ProductionStatus>('planning');

  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [projects, query, statusFilter]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingProject(null);
    setTitle('');
    setDescription('');
    setCoverImage('');
    setStatus('planning');
  };

  const openEditModal = (project: Project) => {
    setModalMode('edit');
    setEditingProject(project);
    setTitle(project.title);
    setDescription(project.description);
    setCoverImage(project.coverImage);
    setStatus(project.status);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modalMode === 'create') {
      const created = await createProject({ title, description, coverImage, status });
      selectProject(created.id, 'scripts');
    } else if (modalMode === 'edit' && editingProject) {
      updateProject(editingProject.id, {
        title: title.trim() || editingProject.title,
        description: description.trim(),
        coverImage: coverImage.trim(),
        status,
      });
    }
    setModalMode(null);
  };

  const handleExportProject = async (project: Project) => {
    const json = await exportProjectJson(project.id);
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-aitherjam.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Project Library</h1>
          <p className="page-subtitle">
            Manage your films, connected scripts, shot plans, and Unity production tracks.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          <span>New Project</span>
        </button>
      </div>

      <div className="toolbar-row">
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 360 }}>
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
            placeholder="Search projects by title or logline…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select
          aria-label="Filter by production status"
          className="select"
          style={{ width: 'auto', minWidth: 160 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="not_started">Not started</option>
          <option value="planning">Planning</option>
          <option value="in_progress">In progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {filteredProjects.length === 0 ? (
        <div
          className="panel"
          style={{
            padding: 36,
            textAlign: 'center',
            color: 'var(--text-secondary)',
          }}
        >
          <Film size={30} style={{ color: 'var(--text-muted)', marginBottom: 10 }} />
          <p style={{ margin: '0 0 14px' }}>No matching filmmaking projects found.</p>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={15} /> Create First Project
          </button>
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project) => {
            const pScripts = scripts.filter((s) => s.projectId === project.id).length;
            const pScenes = scenes.filter((sc) => sc.projectId === project.id).length;
            const pShots = shots.filter((sh) => sh.projectId === project.id).length;
            const isActive = activeProject?.id === project.id;

            return (
              <article
                key={project.id}
                className={`project-card ${isActive ? 'active-project' : ''}`}
              >
                <div className="project-cover">
                  {project.coverImage ? (
                    <img src={project.coverImage} alt={project.title} loading="lazy" />
                  ) : (
                    <div className="project-cover-placeholder">
                      <Film size={28} />
                    </div>
                  )}
                  <div style={{ position: 'absolute', top: 10, right: 10 }}>
                    <span className={`status-pill ${project.status}`}>
                      {PRODUCTION_STATUS_LABELS[project.status]}
                    </span>
                  </div>
                </div>

                <div className="project-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 600 }}>
                      {project.title}
                    </h2>
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 12.5,
                      color: 'var(--text-secondary)',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {project.description || 'No description added yet.'}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      gap: 12,
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      marginTop: 4,
                    }}
                  >
                    <span>{pScripts} script{pScripts === 1 ? '' : 's'}</span>
                    <span>•</span>
                    <span>{pScenes} scene{pScenes === 1 ? '' : 's'}</span>
                    <span>•</span>
                    <span>{pShots} shot{pShots === 1 ? '' : 's'}</span>
                  </div>

                  <div className="project-meta">
                    <span>Created {formatDate(project.createdAt)}</span>
                    <span style={{ marginLeft: 'auto' }}>
                      Updated {formatDate(project.updatedAt)}
                    </span>
                  </div>
                </div>

                <div className="project-actions">
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => selectProject(project.id, 'scripts')}
                    >
                      <FileText size={13} />
                      <span>Script</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => selectProject(project.id, 'cinematography')}
                      title="Open Cinematography Mode"
                    >
                      <Camera size={13} />
                      <span>Cinema</span>
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: 2 }}>
                    <button
                      type="button"
                      className="tb-btn"
                      title="Edit / Rename project"
                      onClick={() => openEditModal(project)}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="tb-btn"
                      title="Duplicate project"
                      onClick={() => void duplicateProject(project.id)}
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      type="button"
                      className="tb-btn"
                      title="Export project JSON"
                      onClick={() => void handleExportProject(project)}
                    >
                      <Download size={14} />
                    </button>
                    <button
                      type="button"
                      className="tb-btn"
                      title="Delete project"
                      style={{ color: '#fca5a5' }}
                      onClick={() => setConfirmDelete(project)}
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

      {/* Create / Edit Project Modal */}
      {modalMode && (
        <div className="modal-backdrop" onClick={() => setModalMode(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {modalMode === 'create' ? 'New Film Project' : 'Edit Project Details'}
              </h2>
              <button type="button" className="tb-btn" onClick={() => setModalMode(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="field-label" htmlFor="proj-title">
                  Project Title
                </label>
                <input
                  id="proj-title"
                  className="input"
                  required
                  placeholder="e.g. Neon Rain — Short Film"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="proj-desc">
                  Logline / Description
                </label>
                <textarea
                  id="proj-desc"
                  className="textarea"
                  placeholder="Brief visual & narrative premise..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="proj-cover">
                  Cover Image URL (optional)
                </label>
                <input
                  id="proj-cover"
                  type="url"
                  className="input"
                  placeholder="https://..."
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="proj-status">
                  Production Status
                </label>
                <select
                  id="proj-status"
                  className="select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProductionStatus)}
                >
                  <option value="not_started">Not started</option>
                  <option value="planning">Planning</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setModalMode(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {modalMode === 'create' ? 'Create Project' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Delete Project?</h2>
              <button type="button" className="tb-btn" onClick={() => setConfirmDelete(null)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5 }}>
              Are you sure you want to permanently delete{' '}
              <strong style={{ color: 'var(--text-primary)' }}>{confirmDelete.title}</strong>?
              All associated scripts, scenes, shots, and references in IndexedDB will be removed.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={async () => {
                  await deleteProject(confirmDelete.id);
                  setConfirmDelete(null);
                }}
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
