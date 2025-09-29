import React, { useState, useRef } from 'react';
import { ParsedProject } from '../../types/project';
import { ExportedProject } from '../../services/exportService';
import Button from '../Common/Button';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (project: ParsedProject, projectName: string) => void;
}

const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<{
    projectName: string;
    moduleCount: number;
    taskCount: number;
    estimatedWeeks: number;
  } | null>(null);
  const [importData, setImportData] = useState<{ project: ParsedProject; name: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateImportedData = (data: any): { project: ParsedProject; name: string } => {
    // Check if it's an exported project format
    if (data.project && data.modules && data.metadata) {
      const exportedProject = data as ExportedProject;

      // Convert back to ParsedProject format
      const project: ParsedProject = {
        modules: exportedProject.modules.map(module => ({
          name: module.name,
          order: module.order,
          description: module.description,
          tasks: module.tasks.map(task => ({
            title: task.title,
            estimatedHours: task.estimatedHours,
            weekNumber: task.weekNumber,
            dependencies: task.dependencies || []
          }))
        })),
        suggestedWeeks: exportedProject.project.estimatedWeeks,
        summary: {
          description: exportedProject.project.description,
          teamSize: exportedProject.project.teamSize,
          totalTasks: exportedProject.metadata.totalTasks,
          totalHours: exportedProject.metadata.totalHours
        }
      };

      return {
        project,
        name: exportedProject.project.name
      };
    }

    // Check if it's a direct ParsedProject format
    if (data.modules && Array.isArray(data.modules)) {
      const project = data as ParsedProject;

      // Validate module structure
      for (const module of project.modules) {
        if (!module.name || !Array.isArray(module.tasks)) {
          throw new Error('Invalid module structure in imported data');
        }

        for (const task of module.tasks) {
          if (!task.title || typeof task.estimatedHours !== 'number' || typeof task.weekNumber !== 'number') {
            throw new Error('Invalid task structure in imported data');
          }
        }
      }

      return {
        project,
        name: 'Imported Project'
      };
    }

    throw new Error('Unrecognized file format. Please ensure you\'re importing a valid project JSON file.');
  };

  const processFile = async (file: File) => {
    if (!file.type.includes('json') && !file.name.endsWith('.json')) {
      throw new Error('Please select a JSON file');
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      throw new Error('File size too large. Maximum size is 5MB');
    }

    const text = await file.text();
    const data = JSON.parse(text);

    return validateImportedData(data);
  };

  const handleFileSelect = async (file: File) => {
    setError(null);
    setIsProcessing(true);
    setPreviewData(null);
    setImportData(null);

    try {
      const result = await processFile(file);

      // Calculate preview data
      const moduleCount = result.project.modules.length;
      const taskCount = result.project.modules.reduce((sum, module) => sum + module.tasks.length, 0);
      const estimatedWeeks = result.project.suggestedWeeks || 1;

      setPreviewData({
        projectName: result.name,
        moduleCount,
        taskCount,
        estimatedWeeks
      });
      setImportData(result);
    } catch (error) {
      console.error('Import error:', error);
      setError(error instanceof Error ? error.message : 'Failed to process file');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);

    const file = event.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleImport = () => {
    if (importData) {
      onImportSuccess(importData.project, importData.name);
      onClose();
    }
  };

  const reset = () => {
    setError(null);
    setPreviewData(null);
    setImportData(null);
    setIsProcessing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Import Project</h3>
              <p className="text-sm text-gray-500 mt-1">
                Import a previously exported JSON project file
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
        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 160px)' }}>
          {/* File Drop Zone */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragOver
                ? 'border-blue-400 bg-blue-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileInput}
              className="hidden"
            />

            {isProcessing ? (
              <div className="flex flex-col items-center">
                <svg className="w-12 h-12 text-blue-500 animate-spin mb-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <p className="text-gray-600">Processing file...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <svg className="w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-lg font-medium text-gray-900 mb-2">
                  Drop your JSON file here
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  or
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Choose File
                </button>
                <p className="text-xs text-gray-500 mt-4">
                  Supports JSON files up to 5MB
                </p>
              </div>
            )}
          </div>

          {/* Error Display */}
          {error && (
            <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex">
                <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="ml-3">
                  <p className="text-sm text-red-800">{error}</p>
                  <button
                    onClick={reset}
                    className="text-sm text-red-600 hover:text-red-800 underline mt-2"
                  >
                    Try again
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Preview */}
          {previewData && (
            <div className="mt-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Import Preview</h4>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-gray-500">Project Name:</span>
                    <p className="font-medium text-gray-900">{previewData.projectName}</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500">Estimated Weeks:</span>
                    <p className="font-medium text-gray-900">{previewData.estimatedWeeks}</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500">Modules:</span>
                    <p className="font-medium text-gray-900">{previewData.moduleCount}</p>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500">Tasks:</span>
                    <p className="font-medium text-gray-900">{previewData.taskCount}</p>
                  </div>
                </div>

                <div className="mt-4 bg-blue-50 border border-blue-200 rounded p-3">
                  <div className="flex">
                    <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="ml-3">
                      <p className="text-sm text-blue-800">
                        This will replace your current project data. Make sure to save any unsaved changes before importing.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Import Instructions */}
          {!previewData && !error && !isProcessing && (
            <div className="mt-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Import Instructions</h4>
              <div className="bg-gray-50 rounded-lg p-4">
                <ul className="text-sm text-gray-600 space-y-2">
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-gray-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    Only JSON files exported from this application are supported
                  </li>
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-gray-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    Files must be smaller than 5MB
                  </li>
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-gray-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    Importing will replace your current project
                  </li>
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-gray-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    All task dependencies and module structure will be preserved
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-6 py-4 flex justify-end space-x-3">
          <Button
            onClick={onClose}
            variant="secondary"
            size="sm"
          >
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            variant="primary"
            size="sm"
            disabled={!importData || isProcessing}
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Import Project
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ImportModal;