import React from 'react';
import { ParsedProjectSummary } from '../../types/project';

interface TaskSummaryProps {
  summary: ParsedProjectSummary;
  suggestedWeeks: number;
  teamSize?: number;
}

const TaskSummary: React.FC<TaskSummaryProps> = ({
  summary,
  suggestedWeeks,
  teamSize = 1
}) => {
  const avgHoursPerWeek = Math.round(summary.totalHours / suggestedWeeks);
  const hoursPerPersonPerWeek = Math.round(avgHoursPerWeek / teamSize);
  const workload = hoursPerPersonPerWeek / 40; // Assuming 40-hour work week

  const getWorkloadLabel = (workload: number): { label: string; color: string } => {
    if (workload <= 0.25) return { label: 'Light', color: 'text-green-600 bg-green-50 border-green-200' };
    if (workload <= 0.5) return { label: 'Moderate', color: 'text-blue-600 bg-blue-50 border-blue-200' };
    if (workload <= 0.75) return { label: 'Heavy', color: 'text-yellow-600 bg-yellow-50 border-yellow-200' };
    if (workload <= 1.0) return { label: 'Full Load', color: 'text-orange-600 bg-orange-50 border-orange-200' };
    return { label: 'Overload', color: 'text-red-600 bg-red-50 border-red-200' };
  };

  const workloadInfo = getWorkloadLabel(workload);

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Summary</h3>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="text-2xl font-bold text-blue-600">{summary.totalModules}</div>
          <div className="text-sm text-blue-800 font-medium">Modules</div>
        </div>

        <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
          <div className="text-2xl font-bold text-green-600">{summary.totalTasks}</div>
          <div className="text-sm text-green-800 font-medium">Tasks</div>
        </div>

        <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
          <div className="text-2xl font-bold text-purple-600">{summary.totalHours}h</div>
          <div className="text-sm text-purple-800 font-medium">Total Work</div>
        </div>

        <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
          <div className="text-2xl font-bold text-orange-600">{suggestedWeeks}</div>
          <div className="text-sm text-orange-800 font-medium">Weeks</div>
        </div>
      </div>

      {/* Team Workload Analysis */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Team Workload Analysis</h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-gray-600">Team Size:</span>
            <span className="ml-2 font-medium text-gray-900">{teamSize} {teamSize === 1 ? 'person' : 'people'}</span>
          </div>

          <div>
            <span className="text-gray-600">Hours per person/week:</span>
            <span className="ml-2 font-medium text-gray-900">{hoursPerPersonPerWeek}h</span>
          </div>

          <div className="flex items-center">
            <span className="text-gray-600">Workload:</span>
            <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium border ${workloadInfo.color}`}>
              {workloadInfo.label}
            </span>
          </div>
        </div>

        {workload > 1.0 && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
            <div className="flex items-start">
              <svg className="flex-shrink-0 w-4 h-4 text-red-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div className="ml-2 text-sm text-red-800">
                <strong>Warning:</strong> This workload exceeds normal capacity. Consider increasing team size or extending timeline.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Critical Path */}
      {summary.criticalPath && summary.criticalPath.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
            <svg className="w-4 h-4 mr-2 text-red-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 6a3 3 0 013-3h10a1 1 0 01.8 1.6L14.25 8l2.55 3.4A1 1 0 0116 13H6a1 1 0 00-1 1v3a1 1 0 11-2 0V6z" clipRule="evenodd" />
            </svg>
            Critical Path
          </h4>

          <div className="space-y-2">
            {summary.criticalPath.map((task, index) => (
              <div key={index} className="flex items-center text-sm">
                <div className="flex items-center justify-center w-6 h-6 bg-red-100 text-red-600 text-xs font-bold rounded-full mr-3">
                  {index + 1}
                </div>
                <span className="text-gray-900">{task}</span>
                {index < summary.criticalPath.length - 1 && (
                  <svg className="w-4 h-4 mx-2 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
            ))}
          </div>

          <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <div className="flex items-start">
              <svg className="flex-shrink-0 w-4 h-4 text-yellow-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <div className="ml-2 text-sm text-yellow-800">
                <strong>Note:</strong> Tasks on the critical path directly impact project timeline. Delays here will delay the entire project.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div>
          <span className="text-gray-600">Avg hours/task:</span>
          <span className="ml-2 font-medium text-gray-900">
            {Math.round(summary.totalHours / summary.totalTasks)}h
          </span>
        </div>

        <div>
          <span className="text-gray-600">Avg tasks/module:</span>
          <span className="ml-2 font-medium text-gray-900">
            {Math.round(summary.totalTasks / summary.totalModules)}
          </span>
        </div>

        <div>
          <span className="text-gray-600">Avg hours/week:</span>
          <span className="ml-2 font-medium text-gray-900">{avgHoursPerWeek}h</span>
        </div>

        <div>
          <span className="text-gray-600">Total work days:</span>
          <span className="ml-2 font-medium text-gray-900">
            {Math.ceil(summary.totalHours / 8)}d
          </span>
        </div>
      </div>
    </div>
  );
};

export default TaskSummary;