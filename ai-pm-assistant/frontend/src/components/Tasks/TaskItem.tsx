import React from 'react';
import { ParsedTask } from '../../types/project';

interface TaskItemProps {
  task: ParsedTask;
  moduleIndex: number;
  taskIndex: number;
  editMode?: boolean;
  onEdit?: (moduleIndex: number, taskIndex: number, updatedTask: ParsedTask) => void;
  onEditForm?: (moduleIndex: number, taskIndex: number) => void;
  onDelete?: (moduleIndex: number, taskIndex: number) => void;
}

const TaskItem: React.FC<TaskItemProps> = ({
  task,
  moduleIndex,
  taskIndex,
  editMode = false,
  onEdit,
  onEditForm,
  onDelete
}) => {
  const getDifficultyLevel = (hours: number): { level: string; color: string } => {
    if (hours <= 4) return { level: 'Easy', color: 'text-green-600 bg-green-50 border-green-200' };
    if (hours <= 8) return { level: 'Medium', color: 'text-yellow-600 bg-yellow-50 border-yellow-200' };
    if (hours <= 16) return { level: 'Hard', color: 'text-orange-600 bg-orange-50 border-orange-200' };
    return { level: 'Complex', color: 'text-red-600 bg-red-50 border-red-200' };
  };

  const formatDependencies = (dependencies: string[]): string => {
    if (!dependencies || dependencies.length === 0) return 'None';
    return dependencies.join(', ');
  };

  const difficulty = getDifficultyLevel(task.estimatedHours);

  const handleEdit = (field: keyof ParsedTask, value: string | number | string[]) => {
    if (onEdit) {
      const updatedTask = { ...task, [field]: value };
      onEdit(moduleIndex, taskIndex, updatedTask);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 mr-4">
          {editMode ? (
            <input
              type="text"
              value={task.title}
              onChange={(e) => handleEdit('title', e.target.value)}
              className="w-full text-base font-medium text-gray-900 border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          ) : (
            <h4 className="text-base font-medium text-gray-900">{task.title}</h4>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {editMode && (
            <div className="flex items-center space-x-1">
              <button
                onClick={() => onEditForm?.(moduleIndex, taskIndex)}
                className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                title="Edit task"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              <button
                onClick={() => onDelete?.(moduleIndex, taskIndex)}
                className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                title="Delete task"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1-1H8a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          )}

          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${difficulty.color}`}>
            {difficulty.level}
          </span>
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200">
            Week {task.weekNumber}
          </span>
        </div>
      </div>

      <div className="mb-3">
        {editMode ? (
          <textarea
            value={task.description}
            onChange={(e) => handleEdit('description', e.target.value)}
            rows={2}
            className="w-full text-sm text-gray-600 border border-gray-300 rounded px-2 py-1 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        ) : (
          <p className="text-sm text-gray-600">{task.description}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div>
          <span className="font-medium text-gray-500">Duration:</span>
          {editMode ? (
            <input
              type="number"
              value={task.estimatedHours}
              onChange={(e) => handleEdit('estimatedHours', parseInt(e.target.value) || 0)}
              min="1"
              max="80"
              className="ml-2 w-16 border border-gray-300 rounded px-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          ) : (
            <span className="ml-2 text-gray-900">
              {task.estimatedHours}h
            </span>
          )}
          {!editMode && (
            <span className="ml-1 text-gray-500">
              ({Math.ceil(task.estimatedHours / 8)} days)
            </span>
          )}
        </div>

        <div>
          <span className="font-medium text-gray-500">Week:</span>
          {editMode ? (
            <input
              type="number"
              value={task.weekNumber}
              onChange={(e) => handleEdit('weekNumber', parseInt(e.target.value) || 1)}
              min="1"
              max="52"
              className="ml-2 w-12 border border-gray-300 rounded px-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          ) : (
            <span className="ml-2 text-gray-900">{task.weekNumber}</span>
          )}
        </div>

        <div>
          <span className="font-medium text-gray-500">Dependencies:</span>
          {editMode ? (
            <input
              type="text"
              value={task.dependencies.join(', ')}
              onChange={(e) => handleEdit('dependencies', e.target.value.split(',').map(dep => dep.trim()).filter(dep => dep))}
              placeholder="task1, task2"
              className="ml-2 flex-1 min-w-0 border border-gray-300 rounded px-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          ) : (
            <span className="ml-2 text-gray-900">
              {formatDependencies(task.dependencies)}
            </span>
          )}
        </div>
      </div>

      {task.dependencies && task.dependencies.length > 0 && !editMode && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center text-xs text-gray-500">
            <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M12.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            <span>Blocked by: {formatDependencies(task.dependencies)}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskItem;