import React, { useState } from 'react';
import { ParsedProject, ProjectFormData } from '../../types/project';
import { ExportFormat, ExportOptions, exportProject } from '../../utils/exportUtils';
import Button from '../Common/Button';
import { ExportLoader } from '../Common/LoadingState';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ParsedProject;
  formData?: ProjectFormData;
}

const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  project,
  formData
}) => {
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('markdown');
  const [options, setOptions] = useState<ExportOptions>({
    format: 'markdown',
    includeMetadata: true,
    includeFormData: true,
    groupByModule: true,
    includeTimeline: true
  });
  const [isExporting, setIsExporting] = useState(false);

  const formatOptions = [
    {
      value: 'markdown' as ExportFormat,
      label: 'Markdown (.md)',
      description: 'Human-readable format perfect for documentation and GitHub',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M22.27 19.385H1.73A1.73 1.73 0 010 17.655V6.345a1.73 1.73 0 011.73-1.73h20.54A1.73 1.73 0 0124 6.345v11.31a1.73 1.73 0 01-1.73 1.73zM5.769 15.923v-4.5l2.308 2.885 2.307-2.885v4.5h2.31V8.077h-2.31l-2.307 2.885L5.77 8.077H3.46v7.846h2.31zm13.846-4.5H16.92v1.846h2.694v1.539H16.92v1.115h2.694V17.77h-5.38V8.077h5.38v1.846z"/>
        </svg>
      )
    },
    {
      value: 'json' as ExportFormat,
      label: 'JSON (.json)',
      description: 'Structured data format for programmatic use and APIs',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M5.843 4.568a.75.75 0 01.75.75v13.364a.75.75 0 01-1.5 0V5.318a.75.75 0 01.75-.75zM18.157 4.568a.75.75 0 01.75.75v13.364a.75.75 0 01-1.5 0V5.318a.75.75 0 01.75-.75zM12 7.25a.75.75 0 01.75.75v8a.75.75 0 01-1.5 0V8a.75.75 0 01.75-.75z"/>
        </svg>
      )
    },
    {
      value: 'csv' as ExportFormat,
      label: 'CSV (.csv)',
      description: 'Spreadsheet format for analysis and project management tools',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"/>
          <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>
        </svg>
      )
    }
  ];

  const handleExport = async () => {
    setIsExporting(true);

    try {
      await exportProject(project, selectedFormat, formData, {
        ...options,
        format: selectedFormat
      });

      // Close modal after successful export
      setTimeout(() => {
        setIsExporting(false);
        onClose();
      }, 1000);
    } catch (error) {
      console.error('Export failed:', error);
      setIsExporting(false);
      // You might want to show an error toast here
    }
  };

  const updateOption = (key: keyof ExportOptions, value: boolean) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  };

  if (!isOpen) return null;

  if (isExporting) {
    return <ExportLoader />;
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
          onClick={onClose}
        />

        {/* Modal */}
        <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              Export Project Plan
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Format Selection */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-3">
                Choose Export Format
              </h4>
              <div className="space-y-3">
                {formatOptions.map((format) => (
                  <label
                    key={format.value}
                    className={`flex items-start p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedFormat === format.value
                        ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="format"
                      value={format.value}
                      checked={selectedFormat === format.value}
                      onChange={(e) => setSelectedFormat(e.target.value as ExportFormat)}
                      className="mt-1 h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                    <div className="ml-3 flex-1">
                      <div className="flex items-center">
                        <div className="text-blue-600 mr-2">
                          {format.icon}
                        </div>
                        <span className="text-sm font-medium text-gray-900">
                          {format.label}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {format.description}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Export Options */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-3">
                Export Options
              </h4>
              <div className="space-y-3">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.includeMetadata}
                    onChange={(e) => updateOption('includeMetadata', e.target.checked)}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-3 text-sm text-gray-700">
                    Include metadata (export timestamp, statistics)
                  </span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.includeFormData}
                    onChange={(e) => updateOption('includeFormData', e.target.checked)}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-3 text-sm text-gray-700">
                    Include original project details (type, team size, description)
                  </span>
                </label>

                {selectedFormat === 'markdown' && (
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={options.includeTimeline}
                      onChange={(e) => updateOption('includeTimeline', e.target.checked)}
                      className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="ml-3 text-sm text-gray-700">
                      Include weekly timeline view
                    </span>
                  </label>
                )}
              </div>
            </div>

            {/* Preview Information */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-2">
                Export Preview
              </h4>
              <div className="text-sm text-gray-600 space-y-1">
                <p>• {project.summary.totalModules} modules with {project.summary.totalTasks} tasks</p>
                <p>• {project.summary.totalHours} hours of work over {project.suggestedWeeks} weeks</p>
                <p>• File will be downloaded to your computer</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end space-x-3 p-6 border-t border-gray-200">
            <Button
              onClick={onClose}
              variant="secondary"
              size="md"
            >
              Cancel
            </Button>
            <Button
              onClick={handleExport}
              variant="primary"
              size="md"
              disabled={isExporting}
            >
              Export {formatOptions.find(f => f.value === selectedFormat)?.label}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;