import React, { useState, useEffect } from 'react';
import { ParsedProject } from '../../types/project';
import { exportService, ExportFormat } from '../../services/exportService';
import Button from '../Common/Button';

interface ExportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ParsedProject;
  format: ExportFormat;
  projectName?: string;
  onConfirmExport: () => void;
}

const ExportPreviewModal: React.FC<ExportPreviewModalProps> = ({
  isOpen,
  onClose,
  project,
  format,
  projectName = 'Untitled Project',
  onConfirmExport
}) => {
  const [fileName, setFileName] = useState('');
  const [previewData, setPreviewData] = useState<{
    preview: string;
    totalRows: number;
    estimatedSize: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen && project) {
      const generatedFileName = exportService.generateFileName(projectName, format);
      setFileName(generatedFileName);

      const preview = exportService.getExportPreview(project, format, 10);
      setPreviewData(preview);
    }
  }, [isOpen, project, format, projectName]);

  const handleConfirm = () => {
    onConfirmExport();
    onClose();
  };

  const getFormatDisplayName = (format: ExportFormat): string => {
    switch (format) {
      case 'json': return 'JSON';
      case 'csv': return 'CSV';
      case 'teamturbo': return 'TeamTurbo';
      default: return format.toUpperCase();
    }
  };

  const getFormatDescription = (format: ExportFormat): string => {
    switch (format) {
      case 'json': return 'Complete project data with hierarchical structure';
      case 'csv': return 'Flattened task list, suitable for Excel';
      case 'teamturbo': return 'Custom format for TeamTurbo system';
      default: return '';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Export Preview - {getFormatDisplayName(format)}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {getFormatDescription(format)}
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
        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 180px)' }}>
          {/* File Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-700 mb-1">File Name</h4>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="w-full text-sm text-gray-900 bg-white border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-700 mb-1">Total Records</h4>
              <p className="text-lg font-semibold text-gray-900">{previewData?.totalRows || 0}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-700 mb-1">Estimated Size</h4>
              <p className="text-lg font-semibold text-gray-900">{previewData?.estimatedSize || 'Unknown'}</p>
            </div>
          </div>

          {/* Data Preview */}
          <div className="mb-6">
            <h4 className="text-sm font-medium text-gray-700 mb-3">Data Preview (First 10 rows)</h4>
            <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
              <pre className="text-xs text-gray-800 p-4 overflow-auto max-h-96 whitespace-pre-wrap font-mono">
                {previewData?.preview || 'Loading preview...'}
              </pre>
            </div>
            {previewData && previewData.totalRows > 10 && (
              <p className="text-xs text-gray-500 mt-2">
                ... and {previewData.totalRows - 10} more records
              </p>
            )}
          </div>

          {/* Format-specific notes */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-blue-800 mb-2">Format Notes</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              {format === 'json' && (
                <>
                  <li>• Maintains complete project hierarchy</li>
                  <li>• Includes metadata and timestamps</li>
                  <li>• Can be re-imported into the system</li>
                </>
              )}
              {format === 'csv' && (
                <>
                  <li>• Compatible with Excel and Google Sheets</li>
                  <li>• Tasks are flattened into rows</li>
                  <li>• Dependencies listed as semicolon-separated</li>
                </>
              )}
              {format === 'teamturbo' && (
                <>
                  <li>• Custom format for TeamTurbo integration</li>
                  <li>• Includes cycle planning and coin suggestions</li>
                  <li>• Optimized for project management workflows</li>
                </>
              )}
            </ul>
          </div>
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
            onClick={handleConfirm}
            variant="primary"
            size="sm"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Download {getFormatDisplayName(format)}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ExportPreviewModal;