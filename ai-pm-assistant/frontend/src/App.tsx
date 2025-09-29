import React, { useState } from 'react';
import Header from './components/Layout/Header';
import Container from './components/Layout/Container';
import ProjectForm from './components/Form/ProjectForm';
import TaskList from './components/Tasks/TaskList';
import ExportModal from './components/Export/ExportModal';
import LoadingState, { ProjectParsingLoader } from './components/Common/LoadingState';
import ErrorState, { APIError, NetworkError } from './components/Common/ErrorState';
import { useProject } from './hooks/useProject';
import { useHealth } from './hooks/useHealth';
import { ProjectFormData } from './types/project';

const App: React.FC = () => {
  const [showExportModal, setShowExportModal] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Custom hooks for state management
  const {
    formData,
    parseResult,
    isLoading,
    error,
    editMode,
    viewMode,
    expandedModules,
    updateFormData,
    parseProject,
    clearProject,
    toggleEditMode,
    toggleViewMode,
    setViewMode,
    toggleModuleExpansion,
    editTask,
    editModule,
    addModule,
    deleteModule,
    addTask,
    deleteTask,
    clearError,
    hasProject,
    canSubmit
  } = useProject();

  const {
    health,
    isChecking: healthChecking,
    error: healthError,
    checkHealth,
    getStatusSummary,
    isHealthy,
    isCriticalServiceDown
  } = useHealth();

  // Handlers
  const handleSubmit = async (submittedFormData: ProjectFormData) => {
    console.log('🚀 App.tsx handleSubmit called with data:', submittedFormData);
    console.log('🔍 isLoading:', isLoading);

    // Don't check canSubmit here since ProjectForm already validates
    if (isLoading) {
      console.log('❌ Cannot submit - already loading');
      return;
    }

    console.log('✅ Calling parseProject...');
    await parseProject(submittedFormData);
  };

  const handleNewProject = () => {
    clearProject();
  };

  const handleExport = () => {
    setShowExportModal(true);
  };

  const handleRetry = () => {
    clearError();
    if (hasProject) {
      parseProject(formData);
    } else {
      checkHealth();
    }
  };

  const handleTaskSelect = (taskId: string) => {
    setSelectedTaskId(taskId);
  };

  // Render error states
  if (healthError && !health.status) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <NetworkError onRetry={checkHealth} />
      </div>
    );
  }

  if (error && !isLoading) {
    const isNetworkError = error.includes('Network') || error.includes('connection');

    return (
      <div className="min-h-screen bg-gray-50">
        <Header
          healthStatus={health}
          onNewProject={handleNewProject}
        />
        <Container>
          {isNetworkError ? (
            <NetworkError onRetry={handleRetry} />
          ) : (
            <APIError
              message={error}
              onRetry={handleRetry}
              onGoBack={hasProject ? undefined : handleNewProject}
            />
          )}
        </Container>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        healthStatus={health}
        onNewProject={handleNewProject}
      />

      <Container>
        {/* Critical Service Warning */}
        {isCriticalServiceDown() && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start">
              <svg className="flex-shrink-0 w-5 h-5 text-red-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-900">AI Service Unavailable</h3>
                <p className="mt-1 text-sm text-red-800">
                  The Claude AI service is currently unavailable. Project parsing functionality is temporarily disabled.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        {isLoading ? (
          <ProjectParsingLoader teamSize={formData.teamSize} />
        ) : hasProject && parseResult ? (
          <>
            <TaskList
              project={parseResult}
              viewMode={viewMode}
              editMode={editMode}
              expandedModules={expandedModules}
              teamSize={formData.teamSize}
              onToggleExpanded={toggleModuleExpansion}
              onEditTask={editTask}
              onEditModule={editModule}
              onAddModule={addModule}
              onDeleteModule={deleteModule}
              onAddTask={addTask}
              onDeleteTask={deleteTask}
              onExport={handleExport}
              onNewProject={handleNewProject}
              onToggleEditMode={toggleEditMode}
              onViewModeChange={setViewMode}
              onTaskSelect={handleTaskSelect}
            />

            {/* Export Modal */}
            <ExportModal
              isOpen={showExportModal}
              onClose={() => setShowExportModal(false)}
              project={parseResult}
              formData={formData}
            />
          </>
        ) : (
          <div className="space-y-6">
            {/* Welcome Section */}
            <div className="text-center py-8">
              <div className="mx-auto w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                AI Project Manager Assistant
              </h1>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Transform your project ideas into structured, manageable task lists with AI-powered analysis.
                Get realistic timelines, identify dependencies, and create actionable project plans.
              </p>
            </div>

            {/* Project Form */}
            <ProjectForm
              onSubmit={handleSubmit}
              loading={isLoading}
              disabled={isCriticalServiceDown()}
              initialData={formData}
            />

            {/* Features Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
              <div className="text-center p-6 bg-white rounded-lg border border-gray-200">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">AI-Powered Analysis</h3>
                <p className="text-sm text-gray-600">
                  Advanced AI breaks down complex projects into manageable modules and tasks with realistic time estimates.
                </p>
              </div>

              <div className="text-center p-6 bg-white rounded-lg border border-gray-200">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Smart Scheduling</h3>
                <p className="text-sm text-gray-600">
                  Intelligent timeline planning considers team size, task dependencies, and project complexity.
                </p>
              </div>

              <div className="text-center p-6 bg-white rounded-lg border border-gray-200">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Multiple Export Formats</h3>
                <p className="text-sm text-gray-600">
                  Export your project plans to Markdown, JSON, or CSV for use with your favorite tools.
                </p>
              </div>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
};

export default App;