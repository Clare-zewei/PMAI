import React, { useMemo, useState } from 'react';
import { Gantt, Task, ViewMode } from 'gantt-task-react';
import 'gantt-task-react/dist/index.css';
import { ParsedProject, GanttTask as CustomGanttTask } from '../../types/project';
import { transformToGanttData } from '../../utils/dataTransformers';

interface GanttViewProps {
  project: ParsedProject;
  onTaskSelect?: (taskId: string) => void;
  onTaskUpdate?: (taskId: string, updates: Partial<CustomGanttTask>) => void;
  editMode?: boolean;
}

const GanttView: React.FC<GanttViewProps> = ({
  project,
  onTaskSelect,
  onTaskUpdate,
  editMode = false
}) => {
  const [ganttViewMode, setGanttViewMode] = useState<ViewMode>(ViewMode.Week);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Transform project data to Gantt format
  const ganttTasks = useMemo(() => {
    const customTasks = transformToGanttData(project);
    // Convert to library format
    return customTasks.map(task => ({
      start: task.start,
      end: task.end,
      name: task.name,
      id: task.id,
      type: 'task' as const,
      progress: task.progress,
      isDisabled: !editMode,
      project: task.project,
      dependencies: task.dependencies,
      styles: task.styles,
    }));
  }, [project, editMode]);

  const handleTaskChange = (task: Task) => {
    if (!editMode) return;

    const customTask = transformToGanttData(project).find(t => t.id === task.id);
    if (customTask && onTaskUpdate) {
      onTaskUpdate(task.id, {
        start: task.start,
        end: task.end,
        progress: task.progress,
      });
    }
  };

  const handleTaskSelect = (task: Task, isSelected: boolean) => {
    if (isSelected) {
      setSelectedTaskId(task.id);
      onTaskSelect?.(task.id);
    } else {
      setSelectedTaskId(null);
    }
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setGanttViewMode(mode);
  };

  const handleExportCSV = () => {
    const csvContent = [
      ['Task Name', 'Module', 'Start Date', 'End Date', 'Duration (Days)', 'Progress (%)', 'Dependencies'].join(','),
      ...ganttTasks.map(task => [
        `"${task.name}"`,
        `"${task.project}"`,
        task.start.toLocaleDateString(),
        task.end.toLocaleDateString(),
        Math.ceil((task.end.getTime() - task.start.getTime()) / (1000 * 60 * 60 * 24)),
        task.progress,
        `"${task.dependencies?.join(', ') || ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `gantt-timeline-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const ganttConfig = {
    columnWidth: ganttViewMode === ViewMode.Month ? 300 : ganttViewMode === ViewMode.Week ? 200 : 100,
    rowHeight: 50,
    listCellWidth: '200px',
    projectBackgroundColor: '#f8fafc',
    projectProgressColor: '#3b82f6',
    projectProgressSelectedColor: '#1d4ed8',
    ganttHeight: Math.max(400, ganttTasks.length * 60),
  };

  if (!ganttTasks.length) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg border border-gray-200">
        <div className="text-center">
          <svg className="mx-auto h-12 w-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No Timeline Data</h3>
          <p className="mt-1 text-sm text-gray-500">No tasks available to display in Gantt chart.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* Gantt Chart Controls */}
      <div className="border-b border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Project Timeline</h3>
            <p className="text-sm text-gray-600">
              {ganttTasks.length} tasks across {project.summary.totalModules} modules
            </p>
          </div>

          {/* View Mode Controls */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">View:</span>
              <div className="flex bg-gray-100 rounded-lg p-1">
                {[
                  { mode: ViewMode.Day, label: 'Day' },
                  { mode: ViewMode.Week, label: 'Week' },
                  { mode: ViewMode.Month, label: 'Month' },
                ].map(({ mode, label }) => (
                  <button
                    key={mode}
                    onClick={() => handleViewModeChange(mode)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      ganttViewMode === mode
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Export Button */}
            <button
              onClick={handleExportCSV}
              className="px-3 py-2 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              title="Export timeline data as CSV"
            >
              <svg className="w-4 h-4 mr-1 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export CSV
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span className="text-gray-600">Task</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded"></div>
            <span className="text-gray-600">Completed</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded"></div>
            <span className="text-gray-600">In Progress</span>
          </div>
          {editMode && (
            <div className="flex items-center space-x-2">
              <svg className="w-3 h-3 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
              </svg>
              <span className="text-gray-600">Drag to edit (Edit mode)</span>
            </div>
          )}
        </div>
      </div>

      {/* Gantt Chart */}
      <div className="gantt-container overflow-auto">
        <Gantt
          tasks={ganttTasks}
          viewMode={ganttViewMode}
          onDateChange={handleTaskChange}
          onProgressChange={handleTaskChange}
          onSelect={handleTaskSelect}
          locale="en"
          columnWidth={ganttConfig.columnWidth}
          rowHeight={ganttConfig.rowHeight}
          listCellWidth={ganttConfig.listCellWidth}
          ganttHeight={ganttConfig.ganttHeight}
          projectBackgroundColor={ganttConfig.projectBackgroundColor}
          projectProgressColor={ganttConfig.projectProgressColor}
          projectProgressSelectedColor={ganttConfig.projectProgressSelectedColor}
          todayColor="#ef4444"
          fontSize="12px"
          fontFamily="ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
        />
      </div>

      {/* Task Details Sidebar */}
      {selectedTaskId && (
        <div className="border-t border-gray-200 bg-gray-50 p-4">
          <div className="max-w-md">
            {(() => {
              const task = ganttTasks.find(t => t.id === selectedTaskId);
              const originalTask = transformToGanttData(project).find(t => t.id === selectedTaskId);
              if (!task || !originalTask) return null;

              return (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">{task.name}</h4>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Module:</span>
                      <span className="ml-2 text-gray-600">{task.project}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Duration:</span>
                      <span className="ml-2 text-gray-600">
                        {task.start.toLocaleDateString()} - {task.end.toLocaleDateString()}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Progress:</span>
                      <span className="ml-2 text-gray-600">{task.progress}%</span>
                    </div>
                    {task.dependencies && task.dependencies.length > 0 && (
                      <div>
                        <span className="font-medium text-gray-700">Dependencies:</span>
                        <span className="ml-2 text-gray-600">{task.dependencies.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};

export default GanttView;