import React, { useState } from 'react';
import { ParsedProject, ParsedModule, ParsedTask, ViewMode } from '../../types/project';
import ModuleCard from './ModuleCard';
import TaskSummary from './TaskSummary';
import TaskEditForm from './TaskEditForm';
import ModuleEditForm from './ModuleEditForm';
import Button from '../Common/Button';
import ViewSwitcher from '../Views/ViewSwitcher';
import GanttView from '../Views/GanttView';
import DependencyView from '../Views/DependencyView';
import ExportDropdown from '../Export/ExportDropdown';
import SaveProjectModal from '../Project/SaveProjectModal';
import ProjectListModal from '../Project/ProjectListModal';
import ImportModal from '../Import/ImportModal';

interface TaskListProps {
  project: ParsedProject;
  viewMode?: ViewMode;
  editMode?: boolean;
  expandedModules?: Set<number>;
  teamSize?: number;
  currentProjectId?: string;
  currentProjectName?: string;
  onToggleExpanded?: (moduleIndex: number) => void;
  onEditTask?: (moduleIndex: number, taskIndex: number, updatedTask: ParsedTask) => void;
  onEditModule?: (moduleIndex: number, updatedModule: ParsedModule) => void;
  onAddModule?: (module: Omit<ParsedModule, 'order'>) => void;
  onDeleteModule?: (moduleIndex: number) => void;
  onAddTask?: (moduleIndex: number, task: ParsedTask) => void;
  onDeleteTask?: (moduleIndex: number, taskIndex: number) => void;
  onExport?: () => void;
  onNewProject?: () => void;
  onToggleEditMode?: () => void;
  onViewModeChange?: (viewMode: ViewMode) => void;
  onTaskSelect?: (taskId: string) => void;
  onSaveProject?: (projectId: string, projectName: string) => void;
  onLoadProject?: (project: ParsedProject, projectId: string, projectName: string) => void;
  onImportProject?: (project: ParsedProject, projectName: string) => void;
}

const TaskList: React.FC<TaskListProps> = ({
  project,
  viewMode = 'card',
  editMode = false,
  expandedModules = new Set(),
  teamSize = 1,
  currentProjectId,
  currentProjectName,
  onToggleExpanded,
  onEditTask,
  onEditModule,
  onAddModule,
  onDeleteModule,
  onAddTask,
  onDeleteTask,
  onExport,
  onNewProject,
  onToggleEditMode,
  onViewModeChange,
  onTaskSelect,
  onSaveProject,
  onLoadProject,
  onImportProject
}) => {
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showModuleForm, setShowModuleForm] = useState(false);
  const [editingTask, setEditingTask] = useState<{ moduleIndex: number; taskIndex: number; task: ParsedTask } | null>(null);
  const [editingModule, setEditingModule] = useState<{ moduleIndex: number; module: ParsedModule } | null>(null);
  const [targetModuleIndex, setTargetModuleIndex] = useState<number | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showProjectListModal, setShowProjectListModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Handler functions for CRUD operations
  const handleAddModule = () => {
    setShowModuleForm(true);
    setEditingModule(null);
  };

  const handleEditModule = (moduleIndex: number) => {
    setEditingModule({ moduleIndex, module: project.modules[moduleIndex] });
    setShowModuleForm(true);
  };

  const handleDeleteModule = (moduleIndex: number) => {
    if (window.confirm('Are you sure you want to delete this module and all its tasks?')) {
      onDeleteModule?.(moduleIndex);
    }
  };

  const handleAddTask = (moduleIndex: number) => {
    setTargetModuleIndex(moduleIndex);
    setShowTaskForm(true);
    setEditingTask(null);
  };

  const handleEditTask = (moduleIndex: number, taskIndex: number) => {
    setEditingTask({ moduleIndex, taskIndex, task: project.modules[moduleIndex].tasks[taskIndex] });
    setShowTaskForm(true);
  };

  const handleDeleteTask = (moduleIndex: number, taskIndex: number) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      onDeleteTask?.(moduleIndex, taskIndex);
    }
  };

  const handleSaveModule = (module: Omit<ParsedModule, 'order'>) => {
    if (editingModule) {
      onEditModule?.(editingModule.moduleIndex, { ...module, order: editingModule.module.order });
    } else {
      onAddModule?.(module);
    }
    setShowModuleForm(false);
    setEditingModule(null);
  };

  const handleSaveTask = (task: ParsedTask) => {
    if (editingTask) {
      onEditTask?.(editingTask.moduleIndex, editingTask.taskIndex, task);
    } else if (targetModuleIndex !== null) {
      onAddTask?.(targetModuleIndex, task);
    }
    setShowTaskForm(false);
    setEditingTask(null);
    setTargetModuleIndex(null);
  };

  const handleCancelEdit = () => {
    setShowTaskForm(false);
    setShowModuleForm(false);
    setEditingTask(null);
    setEditingModule(null);
    setTargetModuleIndex(null);
  };

  // Project management handlers
  const handleSaveProject = (projectId: string, projectName: string) => {
    onSaveProject?.(projectId, projectName);
  };

  const handleLoadProject = async (projectId: string) => {
    try {
      const { projectApi } = await import('../../services/api');
      const projectData = await projectApi.getProject(projectId);
      onLoadProject?.(projectData.data, projectData.id, projectData.name);
    } catch (error) {
      console.error('Failed to load project:', error);
      // Could add toast notification here
    }
  };

  const handleImportProject = (project: ParsedProject, projectName: string) => {
    onImportProject?.(project, projectName);
  };

  if (!project || !project.modules || project.modules.length === 0) {
    return (
      <div className="text-center py-12">
        <svg
          className="mx-auto h-16 w-16 text-gray-300"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
          />
        </svg>
        <h3 className="mt-4 text-lg font-medium text-gray-900">No project data</h3>
        <p className="mt-2 text-sm text-gray-500">
          Create a new project to see your structured task breakdown.
        </p>
        {onNewProject && (
          <div className="mt-6">
            <Button onClick={onNewProject} variant="primary">
              Create New Project
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Section */}
      <TaskSummary
        summary={project.summary}
        suggestedWeeks={project.suggestedWeeks}
        teamSize={teamSize}
      />

      {/* Action Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white border border-gray-200 rounded-lg p-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Project Modules</h2>
          <p className="text-sm text-gray-600">
            {project.modules.length} {project.modules.length === 1 ? 'module' : 'modules'} •
            {project.summary.totalTasks} {project.summary.totalTasks === 1 ? 'task' : 'tasks'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          {/* View Switcher */}
          {onViewModeChange && (
            <ViewSwitcher
              currentView={viewMode}
              onViewChange={onViewModeChange}
              disabled={editMode}
            />
          )}

          {/* Action Buttons */}
          <div className="flex items-center space-x-2">
          {editMode && onAddModule && (
            <Button
              onClick={handleAddModule}
              variant="primary"
              size="sm"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Add Module
            </Button>
          )}

          {onToggleEditMode && (
            <Button
              onClick={onToggleEditMode}
              variant={editMode ? 'danger' : 'secondary'}
              size="sm"
            >
              {editMode ? 'Exit Edit' : 'Edit Project'}
            </Button>
          )}

          <ExportDropdown
            project={project}
            projectName={currentProjectName || project.summary?.description || 'Project'}
            disabled={editMode}
          />

          {onSaveProject && (
            <Button onClick={() => setShowSaveModal(true)} variant="secondary" size="sm">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              {currentProjectId ? 'Update' : 'Save'} Project
            </Button>
          )}

          {onLoadProject && (
            <Button onClick={() => setShowProjectListModal(true)} variant="secondary" size="sm">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Load Project
            </Button>
          )}

          {onImportProject && (
            <Button onClick={() => setShowImportModal(true)} variant="secondary" size="sm">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              Import
            </Button>
          )}

          {onNewProject && (
            <Button onClick={onNewProject} variant="primary" size="sm">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              New Project
            </Button>
          )}
          </div>
        </div>
      </div>

      {/* Content Area - Different Views */}
      <div className="space-y-4">
        {viewMode === 'card' && (
          // Card View
          <div className="space-y-4">
            {project.modules
              .sort((a, b) => a.order - b.order)
              .map((module, index) => (
                <ModuleCard
                  key={index}
                  module={module}
                  moduleIndex={index}
                  expanded={expandedModules.has(index)}
                  editMode={editMode}
                  onToggleExpanded={onToggleExpanded}
                  onEditTask={onEditTask}
                  onEditModule={onEditModule}
                  onAddTask={handleAddTask}
                  onDeleteTask={handleDeleteTask}
                  onDeleteModule={handleDeleteModule}
                  onEditModuleForm={handleEditModule}
                  onEditTaskForm={handleEditTask}
                />
              ))}
          </div>
        )}

        {viewMode === 'list' && (
          // List View
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Module
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tasks
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Duration
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Timeline
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {project.modules
                    .sort((a, b) => a.order - b.order)
                    .map((module, index) => {
                      const totalHours = module.tasks.reduce((sum, task) => sum + task.estimatedHours, 0);
                      const minWeek = Math.min(...module.tasks.map(task => task.weekNumber));
                      const maxWeek = Math.max(...module.tasks.map(task => task.weekNumber));

                      return (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-4 py-4">
                            <div className="flex items-center">
                              <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-600 text-white text-xs font-bold rounded-full mr-3">
                                {module.order}
                              </span>
                              <div>
                                <div className="text-sm font-medium text-gray-900">{module.name}</div>
                                <div className="text-sm text-gray-500">{module.description}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-sm text-gray-900">
                            {module.tasks.length} {module.tasks.length === 1 ? 'task' : 'tasks'}
                          </td>
                          <td className="px-4 py-4 text-sm text-gray-900">
                            {totalHours}h ({Math.ceil(totalHours / 8)}d)
                          </td>
                          <td className="px-4 py-4 text-sm text-gray-900">
                            Week {minWeek}{minWeek !== maxWeek && ` - ${maxWeek}`}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {viewMode === 'gantt' && (
          // Gantt Chart View
          <GanttView
            project={project}
            onTaskSelect={onTaskSelect}
            onTaskUpdate={(taskId, updates) => {
              // Parse taskId to get module and task indices
              const [, moduleIndex, , taskIndex] = taskId.split('-').map((part, i) =>
                i === 1 || i === 3 ? parseInt(part) : part
              );

              if (typeof moduleIndex === 'number' && typeof taskIndex === 'number' && onEditTask) {
                const currentTask = project.modules[moduleIndex]?.tasks[taskIndex];
                if (currentTask && updates.start && updates.end) {
                  // Calculate new week number based on start date
                  const projectStart = new Date();
                  const daysDiff = Math.floor((updates.start.getTime() - projectStart.getTime()) / (1000 * 60 * 60 * 24));
                  const newWeekNumber = Math.max(1, Math.ceil(daysDiff / 7) + 1);

                  // Calculate new estimated hours based on duration
                  const durationMs = updates.end.getTime() - updates.start.getTime();
                  const durationDays = Math.ceil(durationMs / (1000 * 60 * 60 * 24));
                  const newEstimatedHours = Math.max(1, durationDays * 8);

                  const updatedTask = {
                    ...currentTask,
                    weekNumber: newWeekNumber,
                    estimatedHours: newEstimatedHours,
                  };

                  onEditTask(moduleIndex, taskIndex, updatedTask);
                }
              }
            }}
            editMode={editMode}
          />
        )}

        {viewMode === 'dependencies' && (
          // Dependency Graph View
          <DependencyView
            project={project}
            onNodeSelect={onTaskSelect}
          />
        )}
      </div>

      {/* Additional Actions */}
      {editMode && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <svg className="flex-shrink-0 w-5 h-5 text-blue-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-900">Edit Mode Active</h3>
              <div className="mt-2 text-sm text-blue-800">
                <p>You can now modify task details, durations, and dependencies. Changes are automatically saved.</p>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Click on any text field to edit</li>
                  <li>Adjust hours to change task complexity</li>
                  <li>Update week numbers to reschedule tasks</li>
                  <li>Modify dependencies to change task order</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Task Edit Form Modal */}
      {showTaskForm && (
        <TaskEditForm
          task={editingTask?.task}
          onSave={handleSaveTask}
          onCancel={handleCancelEdit}
          isNew={!editingTask}
        />
      )}

      {/* Module Edit Form Modal */}
      {showModuleForm && (
        <ModuleEditForm
          module={editingModule?.module}
          onSave={handleSaveModule}
          onCancel={handleCancelEdit}
          isNew={!editingModule}
        />
      )}

      {/* Save Project Modal */}
      {showSaveModal && (
        <SaveProjectModal
          isOpen={showSaveModal}
          onClose={() => setShowSaveModal(false)}
          project={project}
          currentProjectId={currentProjectId}
          currentProjectName={currentProjectName}
          onSaveSuccess={handleSaveProject}
        />
      )}

      {/* Project List Modal */}
      {showProjectListModal && (
        <ProjectListModal
          isOpen={showProjectListModal}
          onClose={() => setShowProjectListModal(false)}
          onLoadProject={handleLoadProject}
        />
      )}

      {/* Import Modal */}
      {showImportModal && (
        <ImportModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          onImportSuccess={handleImportProject}
        />
      )}
    </div>
  );
};

export default TaskList;