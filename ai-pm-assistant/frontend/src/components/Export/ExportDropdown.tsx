import React, { useState, useRef, useEffect } from 'react';
import { ParsedProject } from '../../types/project';
import { exportService, ExportFormat } from '../../services/exportService';
import ExportPreviewModal from './ExportPreviewModal';

interface ExportDropdownProps {
  project: ParsedProject;
  projectName?: string;
  disabled?: boolean;
  className?: string;
}

const ExportDropdown: React.FC<ExportDropdownProps> = ({
  project,
  projectName,
  disabled = false,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('json');
  const [isExporting, setIsExporting] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const exportOptions = [
    {
      format: 'json' as ExportFormat,
      label: 'Export as JSON',
      description: 'Complete project data',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      )
    },
    {
      format: 'csv' as ExportFormat,
      label: 'Export as CSV',
      description: 'Excel-compatible format',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0V4a2 2 0 012-2h14a2 2 0 012 2v16a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
        </svg>
      )
    },
    {
      format: 'teamturbo' as ExportFormat,
      label: 'Export as TeamTurbo',
      description: 'TT system format',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      )
    }
  ];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFormatSelect = (format: ExportFormat) => {
    setSelectedFormat(format);
    setIsOpen(false);
    setShowPreview(true);
  };

  const handleConfirmExport = async () => {
    if (!project) return;

    setIsExporting(true);
    try {
      switch (selectedFormat) {
        case 'json':
          exportService.exportAsJSON(project, projectName);
          break;
        case 'csv':
          exportService.exportAsCSV(project, projectName);
          break;
        case 'teamturbo':
          exportService.exportAsTeamTurbo(project, projectName);
          break;
      }
    } catch (error) {
      console.error('Export failed:', error);
      // Could add toast notification here
    } finally {
      setIsExporting(false);
    }
  };

  const handleQuickExport = (format: ExportFormat, event: React.MouseEvent) => {
    event.stopPropagation();
    if (!project) return;

    setIsExporting(true);
    setIsOpen(false);

    setTimeout(() => {
      try {
        switch (format) {
          case 'json':
            exportService.exportAsJSON(project, projectName);
            break;
          case 'csv':
            exportService.exportAsCSV(project, projectName);
            break;
          case 'teamturbo':
            exportService.exportAsTeamTurbo(project, projectName);
            break;
        }
      } catch (error) {
        console.error('Export failed:', error);
      } finally {
        setIsExporting(false);
      }
    }, 100);
  };

  if (!project || !project.modules || project.modules.length === 0) {
    return (
      <button
        disabled
        className={`inline-flex items-center px-3 py-1 text-xs border border-gray-300 rounded text-gray-400 cursor-not-allowed ${className}`}
      >
        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        Export
      </button>
    );
  }

  return (
    <>
      <div className={`relative ${className}`} ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          disabled={disabled || isExporting}
          className={`inline-flex items-center px-3 py-1 text-xs border border-gray-300 rounded transition-colors ${
            disabled || isExporting
              ? 'text-gray-400 cursor-not-allowed bg-gray-50'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 bg-white'
          }`}
        >
          {isExporting ? (
            <svg className="w-4 h-4 mr-1 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          )}
          {isExporting ? 'Exporting...' : 'Export'}
          <svg className="w-3 h-3 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isOpen && (
          <div className="absolute right-0 top-full mt-1 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
            <div className="py-1">
              {exportOptions.map((option) => (
                <div key={option.format} className="group">
                  <button
                    onClick={() => handleFormatSelect(option.format)}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 flex items-start group-first:rounded-t-lg group-last:rounded-b-lg transition-colors"
                  >
                    <span className="text-gray-400 group-hover:text-gray-600 mr-3 mt-0.5">
                      {option.icon}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{option.label}</span>
                        <button
                          onClick={(e) => handleQuickExport(option.format, e)}
                          className="opacity-0 group-hover:opacity-100 ml-2 p-1 text-gray-400 hover:text-gray-600 transition-all"
                          title="Quick export without preview"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3" />
                          </svg>
                        </button>
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {option.description}
                      </div>
                    </div>
                  </button>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 px-4 py-2">
              <p className="text-xs text-gray-500">
                Click format name for preview, or arrow for quick export
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Export Preview Modal */}
      <ExportPreviewModal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        project={project}
        format={selectedFormat}
        projectName={projectName}
        onConfirmExport={handleConfirmExport}
      />
    </>
  );
};

export default ExportDropdown;