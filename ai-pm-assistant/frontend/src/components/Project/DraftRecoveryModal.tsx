import React, { useState, useEffect } from 'react';
import { ParsedProject } from '../../types/project';
import { autosaveService, DraftData } from '../../services/autosaveService';
import Button from '../Common/Button';

interface DraftRecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRecoverDraft: (project: ParsedProject, projectName?: string) => void;
}

const DraftRecoveryModal: React.FC<DraftRecoveryModalProps> = ({
  isOpen,
  onClose,
  onRecoverDraft
}) => {
  const [drafts, setDrafts] = useState<DraftData[]>([]);
  const [selectedDraft, setSelectedDraft] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const recentDrafts = autosaveService.getRecentDrafts();
      setDrafts(recentDrafts.sort((a, b) => b.lastModified - a.lastModified));
      setSelectedDraft(recentDrafts.length > 0 ? recentDrafts[0].id : null);
    }
  }, [isOpen]);

  const handleRecover = () => {
    if (!selectedDraft) return;

    const draft = drafts.find(d => d.id === selectedDraft);
    if (draft) {
      onRecoverDraft(draft.project, draft.projectName);
      onClose();
    }
  };

  const handleDeleteDraft = (draftId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    autosaveService.deleteDraft(draftId);
    setDrafts(prev => prev.filter(d => d.id !== draftId));
    if (selectedDraft === draftId) {
      setSelectedDraft(drafts.length > 1 ? drafts.find(d => d.id !== draftId)?.id || null : null);
    }
  };

  const handleClearAllDrafts = () => {
    if (window.confirm('Are you sure you want to delete all drafts? This action cannot be undone.')) {
      autosaveService.clearAllDrafts();
      setDrafts([]);
      setSelectedDraft(null);
    }
  };

  const getDraftSummary = (project: ParsedProject) => {
    const moduleCount = project.modules?.length || 0;
    const taskCount = project.modules?.reduce((sum, module) => sum + (module.tasks?.length || 0), 0) || 0;
    return { moduleCount, taskCount };
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Recover Draft</h3>
              <p className="text-sm text-gray-500 mt-1">
                {drafts.length > 0
                  ? `Found ${drafts.length} unsaved draft${drafts.length > 1 ? 's' : ''}`
                  : 'No recent drafts found'
                }
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex h-96">
          {/* Draft List */}
          <div className="w-1/2 border-r border-gray-200 overflow-y-auto">
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-medium text-gray-700">Available Drafts</h4>
                {drafts.length > 0 && (
                  <button
                    onClick={handleClearAllDrafts}
                    className="text-xs text-red-600 hover:text-red-800 transition-colors"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {drafts.length === 0 ? (
                <div className="text-center py-8">
                  <svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-sm text-gray-500">No drafts available</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {drafts.map((draft) => {
                    const summary = getDraftSummary(draft.project);
                    const isSelected = selectedDraft === draft.id;

                    return (
                      <div
                        key={draft.id}
                        onClick={() => setSelectedDraft(draft.id)}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          isSelected
                            ? 'border-blue-300 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm text-gray-900 truncate">
                              {draft.projectName || 'Untitled Project'}
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              {autosaveService.formatRelativeTime(draft.lastModified)}
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              {summary.moduleCount} modules • {summary.taskCount} tasks
                            </div>
                          </div>
                          <div className="flex items-center space-x-1 ml-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowDetails(showDetails === draft.id ? null : draft.id);
                              }}
                              className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                              title="View details"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </button>
                            <button
                              onClick={(e) => handleDeleteDraft(draft.id, e)}
                              className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                              title="Delete draft"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        {/* Expanded details */}
                        {showDetails === draft.id && (
                          <div className="mt-3 pt-3 border-t border-gray-200">
                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <div>
                                <span className="text-gray-500">Created:</span>
                                <span className="ml-1 text-gray-900">
                                  {autosaveService.formatRelativeTime(draft.timestamp)}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500">Modified:</span>
                                <span className="ml-1 text-gray-900">
                                  {autosaveService.formatRelativeTime(draft.lastModified)}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500">Estimated weeks:</span>
                                <span className="ml-1 text-gray-900">
                                  {draft.project.suggestedWeeks || 'N/A'}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500">Team size:</span>
                                <span className="ml-1 text-gray-900">
                                  {draft.project.summary?.teamSize || 1}
                                </span>
                              </div>
                            </div>
                            {draft.project.summary?.description && (
                              <div className="mt-2">
                                <span className="text-gray-500 text-xs">Description:</span>
                                <p className="text-xs text-gray-900 mt-1 break-words">
                                  {draft.project.summary.description.length > 100
                                    ? `${draft.project.summary.description.slice(0, 100)}...`
                                    : draft.project.summary.description
                                  }
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Draft Preview */}
          <div className="w-1/2 overflow-y-auto">
            <div className="p-4">
              <h4 className="text-sm font-medium text-gray-700 mb-4">Preview</h4>

              {selectedDraft ? (() => {
                const draft = drafts.find(d => d.id === selectedDraft);
                if (!draft) return <p className="text-sm text-gray-500">Draft not found</p>;

                const summary = getDraftSummary(draft.project);

                return (
                  <div className="space-y-4">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-gray-500">Modules:</span>
                          <span className="ml-2 font-medium">{summary.moduleCount}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Tasks:</span>
                          <span className="ml-2 font-medium">{summary.taskCount}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Weeks:</span>
                          <span className="ml-2 font-medium">{draft.project.suggestedWeeks || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Team:</span>
                          <span className="ml-2 font-medium">{draft.project.summary?.teamSize || 1}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h5 className="text-sm font-medium text-gray-700 mb-2">Modules</h5>
                      <div className="space-y-2">
                        {draft.project.modules?.slice(0, 3).map((module, index) => (
                          <div key={index} className="border border-gray-200 rounded p-2">
                            <div className="font-medium text-sm">{module.name}</div>
                            <div className="text-xs text-gray-500 mt-1">
                              {module.tasks?.length || 0} tasks
                            </div>
                          </div>
                        ))}
                        {(draft.project.modules?.length || 0) > 3 && (
                          <div className="text-xs text-gray-500 text-center py-2">
                            ... and {(draft.project.modules?.length || 0) - 3} more modules
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })() : (
                <p className="text-sm text-gray-500">Select a draft to preview</p>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-6 py-4 flex justify-between items-center">
          <div className="text-xs text-gray-500">
            Drafts are automatically saved every 30 seconds and expire after 7 days
          </div>
          <div className="flex space-x-3">
            <Button
              onClick={onClose}
              variant="secondary"
              size="sm"
            >
              Cancel
            </Button>
            <Button
              onClick={handleRecover}
              variant="primary"
              size="sm"
              disabled={!selectedDraft}
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Recover Draft
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DraftRecoveryModal;