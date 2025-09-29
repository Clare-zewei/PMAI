import React, { useState } from 'react';
import { ProjectFormData, ProjectType } from '../../types/project';
import Button from '../Common/Button';
import ProjectTypeSelect from './ProjectTypeSelect';
import TeamSizeSlider from './TeamSizeSlider';
import WeeksSelect from './WeeksSelect';

interface ProjectFormProps {
  onSubmit: (formData: ProjectFormData) => void;
  loading?: boolean;
  disabled?: boolean;
  initialData?: Partial<ProjectFormData>;
}

const ProjectForm: React.FC<ProjectFormProps> = ({
  onSubmit,
  loading = false,
  disabled = false,
  initialData
}) => {
  const [formData, setFormData] = useState<ProjectFormData>({
    projectType: initialData?.projectType || 'innovation',
    description: initialData?.description || '',
    teamSize: initialData?.teamSize || 3,
    estimatedWeeks: initialData?.estimatedWeeks || null
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.description.trim()) {
      newErrors.description = 'Project description is required';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    } else if (formData.description.trim().length > 2000) {
      newErrors.description = 'Description must be less than 2000 characters';
    }

    if (formData.teamSize < 1 || formData.teamSize > 20) {
      newErrors.teamSize = 'Team size must be between 1 and 20';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('📝 ProjectForm handleSubmit called');
    console.log('📋 Form data:', formData);
    console.log('🔍 Form validation result:', validateForm());
    console.log('🔍 Loading:', loading);
    console.log('🔍 Disabled:', disabled);

    if (validateForm() && !loading && !disabled) {
      console.log('✅ ProjectForm calling onSubmit');
      onSubmit(formData);
    } else {
      console.log('❌ ProjectForm validation failed or component disabled');
    }
  };

  const updateFormData = <K extends keyof ProjectFormData>(
    field: K,
    value: ProjectFormData[K]
  ) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const isFormValid = formData.description.trim().length >= 10;
  const characterCount = formData.description.length;
  const maxCharacters = 2000;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Project Details
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          Provide information about your project and we'll help you break it down into manageable tasks.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Project Type */}
        <ProjectTypeSelect
          value={formData.projectType}
          onChange={(type: ProjectType) => updateFormData('projectType', type)}
          disabled={disabled || loading}
        />

        {/* Project Description */}
        <div className="space-y-2">
          <label
            htmlFor="description"
            className="block text-sm font-medium text-gray-700"
          >
            Project Description *
          </label>
          <textarea
            id="description"
            rows={6}
            value={formData.description}
            onChange={(e) => updateFormData('description', e.target.value)}
            disabled={disabled || loading}
            placeholder="Describe your project in detail. Include goals, features, requirements, and any specific constraints or preferences..."
            className={`w-full px-3 py-2 border rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-vertical ${
              errors.description
                ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                : 'border-gray-300'
            } ${disabled || loading ? 'bg-gray-50 cursor-not-allowed' : ''}`}
          />

          <div className="flex justify-between items-center text-xs">
            <div>
              {errors.description ? (
                <span className="text-red-600">{errors.description}</span>
              ) : (
                <span className="text-gray-500">
                  Minimum 10 characters for accurate analysis
                </span>
              )}
            </div>
            <span
              className={`${
                characterCount > maxCharacters ? 'text-red-600' : 'text-gray-500'
              }`}
            >
              {characterCount} / {maxCharacters}
            </span>
          </div>
        </div>

        {/* Team Size */}
        <TeamSizeSlider
          value={formData.teamSize}
          onChange={(size: number) => updateFormData('teamSize', size)}
          disabled={disabled || loading}
        />

        {/* Estimated Duration */}
        <WeeksSelect
          value={formData.estimatedWeeks}
          onChange={(weeks: number | null) => updateFormData('estimatedWeeks', weeks)}
          disabled={disabled || loading}
        />

        {/* Submit Button */}
        <div className="flex justify-end pt-4 border-t border-gray-200">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={!isFormValid || disabled}
            loading={loading}
            className="min-w-32"
          >
            {loading ? 'Analyzing...' : 'Generate Project Plan'}
          </Button>
        </div>
      </form>

      {/* Help Text */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-start">
          <svg
            className="flex-shrink-0 w-4 h-4 text-gray-600 mt-0.5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
          <div className="ml-2 text-sm text-gray-600">
            <p className="font-medium mb-1">Tips for better results:</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>Be specific about features and requirements</li>
              <li>Mention any technical constraints or preferences</li>
              <li>Include target platforms or technologies if known</li>
              <li>Describe the expected user experience</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectForm;