import React, { useState } from 'react';
import { ParsedModule, ParsedTask } from '../../types/project';
import TaskItem from './TaskItem';

interface ModuleCardProps {
  module: ParsedModule;
  moduleIndex: number;
  expanded?: boolean;
  editMode?: boolean;
  onToggleExpanded?: (moduleIndex: number) => void;
  onEditTask?: (moduleIndex: number, taskIndex: number, updatedTask: ParsedTask) => void;
  onEditModule?: (moduleIndex: number, updatedModule: ParsedModule) => void;
  onAddTask?: (moduleIndex: number) => void;
  onDeleteTask?: (moduleIndex: number, taskIndex: number) => void;
  onDeleteModule?: (moduleIndex: number) => void;
  onEditModuleForm?: (moduleIndex: number) => void;
  onEditTaskForm?: (moduleIndex: number, taskIndex: number) => void;
}

const ModuleCard: React.FC<ModuleCardProps> = ({
  module,
  moduleIndex,
  expanded = false,
  editMode = false,
  onToggleExpanded,
  onEditTask,
  onEditModule,
  onAddTask,
  onDeleteTask,
  onDeleteModule,
  onEditModuleForm,
  onEditTaskForm
}) => {
  const [localExpanded, setLocalExpanded] = useState(expanded);

  const totalHours = module.tasks.reduce((sum, task) => sum + task.estimatedHours, 0);
  const totalDays = Math.ceil(totalHours / 8);
  const taskCount = module.tasks.length;

  const getModuleProgress = () => {
    const minWeek = Math.min(...module.tasks.map(task => task.weekNumber));
    const maxWeek = Math.max(...module.tasks.map(task => task.weekNumber));
    return { minWeek, maxWeek, duration: maxWeek - minWeek + 1 };
  };

  const progress = getModuleProgress();

  const handleToggleExpanded = () => {
    if (onToggleExpanded) {
      onToggleExpanded(moduleIndex);
    } else {
      setLocalExpanded(!localExpanded);
    }
  };

  const handleEditModule = (field: keyof ParsedModule, value: string | number) => {
    if (onEditModule) {
      const updatedModule = { ...module, [field]: value };
      onEditModule(moduleIndex, updatedModule);
    }
  };

  const isExpanded = onToggleExpanded ? expanded : localExpanded;

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
      {/* Module Header */}
      <div
        className="p-4 bg-gray-50 border-b border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors"
        onClick={handleToggleExpanded}
      >
        <div className="flex items-start justify-between">
          <div className="flex-1 mr-4">
            <div className="flex items-center">
              <div className="flex items-center mr-3">
                <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-600 text-white text-xs font-bold rounded-full">
                  {module.order}
                </span>
                <svg
                  className={`ml-2 w-4 h-4 text-gray-500 transition-transform ${
                    isExpanded ? 'rotate-90' : 'rotate-0'
                  }`}
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>

              <div className="flex-1">
                {editMode ? (
                  <input
                    type="text"
                    value={module.name}
                    onChange={(e) => handleEditModule('name', e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    className="text-lg font-semibold text-gray-900 border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                ) : (
                  <h3 className="text-lg font-semibold text-gray-900">{module.name}</h3>
                )}
              </div>
            </div>

            <div className="mt-2">
              {editMode ? (
                <textarea
                  value={module.description}
                  onChange={(e) => handleEditModule('description', e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  rows={2}
                  className="w-full text-sm text-gray-600 border border-gray-300 rounded px-2 py-1 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              ) : (
                <p className="text-sm text-gray-600">{module.description}</p>
              )}
            </div>
          </div>

          <div className="text-right">
            {editMode && (
              <div className="flex items-center space-x-1 mb-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditModuleForm?.(moduleIndex);
                  }}
                  className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                  title="Edit module"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteModule?.(moduleIndex);
                  }}
                  className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                  title="Delete module"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1-1H8a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            )}

            <div className="flex items-center space-x-4 text-sm text-gray-500 mb-1">
              <span className="flex items-center">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                </svg>
                Week {progress.minWeek}
                {progress.duration > 1 && ` - ${progress.maxWeek}`}
              </span>
            </div>

            <div className="flex items-center space-x-4 text-sm">
              <span className="text-gray-700 font-medium">
                {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
              </span>
              <span className="text-gray-700 font-medium">
                {totalHours}h ({totalDays}d)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Module Content */}
      {isExpanded && (
        <div className="p-4">
          {module.tasks.length > 0 ? (
            <div className="space-y-3">
              {module.tasks.map((task, taskIndex) => (
                <TaskItem
                  key={taskIndex}
                  task={task}
                  moduleIndex={moduleIndex}
                  taskIndex={taskIndex}
                  editMode={editMode}
                  onEdit={onEditTask}
                  onEditForm={onEditTaskForm}
                  onDelete={onDeleteTask}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <svg className="mx-auto h-12 w-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="mt-2 text-sm">No tasks defined for this module</p>
            </div>
          )}

          {/* Add Task Button */}
          {editMode && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddTask?.(moduleIndex);
                }}
                className="w-full px-4 py-2 text-sm text-blue-600 border border-blue-300 border-dashed rounded-lg hover:bg-blue-50 hover:border-blue-400 transition-colors flex items-center justify-center"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Add Task
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ModuleCard;