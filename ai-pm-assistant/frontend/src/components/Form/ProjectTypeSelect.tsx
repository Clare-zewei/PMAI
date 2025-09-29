import React from 'react';
import { ProjectType } from '../../types/project';

interface ProjectTypeSelectProps {
  value: ProjectType;
  onChange: (type: ProjectType) => void;
  disabled?: boolean;
}

const ProjectTypeSelect: React.FC<ProjectTypeSelectProps> = ({
  value,
  onChange,
  disabled = false
}) => {
  const options = [
    {
      value: 'innovation' as ProjectType,
      label: 'Innovation Project',
      description: 'New features, products, or experimental initiatives'
    },
    {
      value: 'maintenance' as ProjectType,
      label: 'Maintenance Project',
      description: 'Bug fixes, updates, or improvements to existing systems'
    }
  ];

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-700">
        Project Type
      </label>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <div
            key={option.value}
            className={`relative rounded-lg border cursor-pointer transition-colors ${
              value === option.value
                ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500'
                : 'border-gray-300 bg-white hover:border-gray-400'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={() => !disabled && onChange(option.value)}
          >
            <div className="p-4">
              <div className="flex items-center">
                <input
                  type="radio"
                  name="projectType"
                  value={option.value}
                  checked={value === option.value}
                  onChange={() => onChange(option.value)}
                  disabled={disabled}
                  className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                />
                <div className="ml-3">
                  <label className="block text-sm font-medium text-gray-900">
                    {option.label}
                  </label>
                  <p className="text-sm text-gray-500">
                    {option.description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProjectTypeSelect;