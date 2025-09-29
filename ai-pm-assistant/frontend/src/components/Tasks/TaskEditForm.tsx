import React, { useState, useEffect } from 'react';
import { ParsedTask } from '../../types/project';
import Button from '../Common/Button';

interface TaskEditFormProps {
  task?: ParsedTask;
  onSave: (task: ParsedTask) => void;
  onCancel: () => void;
  isNew?: boolean;
}

const TaskEditForm: React.FC<TaskEditFormProps> = ({
  task,
  onSave,
  onCancel,
  isNew = false
}) => {
  const [formData, setFormData] = useState<ParsedTask>({
    title: '',
    description: '',
    estimatedHours: 8,
    weekNumber: 1,
    dependencies: []
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (task) {
      setFormData(task);
    }
  }, [task]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Task title is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Task description is required';
    }

    if (formData.estimatedHours <= 0) {
      newErrors.estimatedHours = 'Hours must be greater than 0';
    }

    if (formData.weekNumber <= 0) {
      newErrors.weekNumber = 'Week number must be greater than 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSave(formData);
    }
  };

  const updateField = <K extends keyof ParsedTask>(
    field: K,
    value: ParsedTask[K]
  ) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {isNew ? 'Add New Task' : 'Edit Task'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Task Title */}
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                Task Title *
              </label>
              <input
                type="text"
                id="title"
                value={formData.title}
                onChange={(e) => updateField('title', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.title ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter task title"
              />
              {errors.title && (
                <p className="text-red-500 text-xs mt-1">{errors.title}</p>
              )}
            </div>

            {/* Task Description */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Description *
              </label>
              <textarea
                id="description"
                rows={3}
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.description ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter task description"
              />
              {errors.description && (
                <p className="text-red-500 text-xs mt-1">{errors.description}</p>
              )}
            </div>

            {/* Estimated Hours */}
            <div>
              <label htmlFor="hours" className="block text-sm font-medium text-gray-700 mb-1">
                Estimated Hours *
              </label>
              <input
                type="number"
                id="hours"
                min="0.5"
                step="0.5"
                value={formData.estimatedHours}
                onChange={(e) => updateField('estimatedHours', parseFloat(e.target.value) || 0)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.estimatedHours ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.estimatedHours && (
                <p className="text-red-500 text-xs mt-1">{errors.estimatedHours}</p>
              )}
            </div>

            {/* Week Number */}
            <div>
              <label htmlFor="week" className="block text-sm font-medium text-gray-700 mb-1">
                Week Number *
              </label>
              <input
                type="number"
                id="week"
                min="1"
                value={formData.weekNumber}
                onChange={(e) => updateField('weekNumber', parseInt(e.target.value) || 1)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.weekNumber ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.weekNumber && (
                <p className="text-red-500 text-xs mt-1">{errors.weekNumber}</p>
              )}
            </div>

            {/* Dependencies */}
            <div>
              <label htmlFor="dependencies" className="block text-sm font-medium text-gray-700 mb-1">
                Dependencies
              </label>
              <input
                type="text"
                id="dependencies"
                value={formData.dependencies.join(', ')}
                onChange={(e) => updateField('dependencies',
                  e.target.value.split(',').map(dep => dep.trim()).filter(dep => dep.length > 0)
                )}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter dependencies, separated by commas"
              />
              <p className="text-xs text-gray-500 mt-1">
                Separate multiple dependencies with commas
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4">
              <Button
                type="button"
                onClick={onCancel}
                variant="secondary"
                size="md"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
              >
                {isNew ? 'Add Task' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TaskEditForm;