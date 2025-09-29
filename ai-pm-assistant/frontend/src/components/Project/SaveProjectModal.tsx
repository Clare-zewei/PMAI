import React, { useState, useEffect } from 'react';
import { ParsedProject } from '../../types/project';
import { projectApi } from '../../services/api';
import Button from '../Common/Button';

interface SaveProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ParsedProject;
  currentProjectId?: string;
  currentProjectName?: string;
  onSaveSuccess: (projectId: string, projectName: string) => void;
}

const SaveProjectModal: React.FC<SaveProjectModalProps> = ({
  isOpen,
  onClose,
  project,
  currentProjectId,
  currentProjectName,
  onSaveSuccess
}) => {
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setProjectName(currentProjectName || '');
      setProjectDescription(project.summary?.description || '');
      setError(null);
    }
  }, [isOpen, currentProjectName, project.summary?.description]);

  const handleSave = async () => {
    if (!projectName.trim()) {
      setError('Project name is required');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      if (currentProjectId) {
        // Update existing project
        await projectApi.updateProject(currentProjectId, {
          name: projectName.trim(),
          description: projectDescription.trim() || undefined,
          data: project
        });
        onSaveSuccess(currentProjectId, projectName.trim());
      } else {
        // Create new project
        const result = await projectApi.saveProject({
          name: projectName.trim(),
          description: projectDescription.trim() || undefined,
          data: project
        });
        onSaveSuccess(result.id, projectName.trim());
      }
      onClose();
    } catch (error) {
      console.error('Failed to save project:', error);
      setError(error instanceof Error ? error.message : 'Failed to save project');
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleSave();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        {/* Header */}
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              {currentProjectId ? 'Update Project' : 'Save Project'}
            </h3>
            <button
              onClick={onClose}
              disabled={isSaving}
              className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="space-y-4">
            {/* Project Name */}
            <div>
              <label htmlFor="projectName" className="block text-sm font-medium text-gray-700 mb-1">
                Project Name *
              </label>
              <input
                id="projectName"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isSaving}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                placeholder="Enter project name..."
                maxLength={100}
              />
            </div>

            {/* Project Description */}
            <div>
              <label htmlFor="projectDescription" className="block text-sm font-medium text-gray-700 mb-1">
                Description (Optional)
              </label>
              <textarea
                id="projectDescription"
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                disabled={isSaving}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                placeholder="Brief description of the project..."
                maxLength={500}
              />
              <div className="text-xs text-gray-500 mt-1">
                {projectDescription.length}/500 characters
              </div>
            </div>

            {/* Project Statistics */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Project Summary</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Modules:</span>
                  <span className="ml-2 font-medium">{project.modules?.length || 0}</span>
                </div>
                <div>
                  <span className="text-gray-500">Tasks:</span>
                  <span className="ml-2 font-medium">
                    {project.modules?.reduce((sum, module) => sum + (module.tasks?.length || 0), 0) || 0}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Estimated Weeks:</span>
                  <span className="ml-2 font-medium">{project.suggestedWeeks || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-500">Team Size:</span>
                  <span className="ml-2 font-medium">{project.summary?.teamSize || 1}</span>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-3">
                <div className="flex">
                  <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="ml-3">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Success tip */}
            {!error && (
              <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                <div className="flex">
                  <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="ml-3">
                    <p className="text-sm text-blue-800">
                      {currentProjectId
                        ? 'This will update your existing project with the current changes.'
                        : 'Your project will be saved to the database and can be accessed later.'
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-6 py-4 flex justify-end space-x-3">
          <Button
            onClick={onClose}
            variant="secondary"
            size="sm"
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            variant="primary"
            size="sm"
            disabled={isSaving || !projectName.trim()}
          >
            {isSaving ? (
              <>
                <svg className="w-4 h-4 mr-2 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {currentProjectId ? 'Updating...' : 'Saving...'}
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                {currentProjectId ? 'Update Project' : 'Save Project'}
              </>
            )}
          </Button>
        </div>

        {/* Keyboard shortcut hint */}
        <div className="px-6 pb-2">
          <p className="text-xs text-gray-500 text-center">
            Press Ctrl+Enter to save quickly
          </p>
        </div>
      </div>
    </div>
  );
};

export default SaveProjectModal;