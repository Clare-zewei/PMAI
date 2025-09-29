import { useState, useCallback } from 'react';
import {
  ProjectFormData,
  ParsedProject,
  ParsedModule,
  ParsedTask,
  ViewMode,
  AppState
} from '../types/project';
import { projectApi } from '../services/api';

export const useProject = () => {
  const [state, setState] = useState<AppState>({
    formData: {
      projectType: 'innovation',
      description: '',
      teamSize: 3,
      estimatedWeeks: null
    },
    parseResult: null,
    isLoading: false,
    error: null,
    editMode: false,
    viewMode: 'card',
    expandedModules: new Set()
  });

  // Update form data
  const updateFormData = useCallback((updates: Partial<ProjectFormData>) => {
    setState(prev => ({
      ...prev,
      formData: { ...prev.formData, ...updates },
      error: null // Clear error when form changes
    }));
  }, []);

  // Parse project using AI
  const parseProject = useCallback(async (formData?: ProjectFormData) => {
    const dataToSubmit = formData || state.formData;

    console.log('🎯 useProject parseProject called with:', dataToSubmit);
    console.log('📤 Setting loading state to true...');

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      console.log('📡 Calling projectApi.parseProject...');
      const response = await projectApi.parseProject(dataToSubmit);
      console.log('📥 Received response:', response);

      if (response.success && response.data) {
        setState(prev => ({
          ...prev,
          parseResult: response.data.parsedProject,
          isLoading: false,
          error: null,
          formData: dataToSubmit,
          expandedModules: new Set([0]) // Expand first module by default
        }));
      } else if (response.error) {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: response.error.message || 'Failed to parse project',
          parseResult: null
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'An unexpected error occurred',
        parseResult: null
      }));
    }
  }, [state.formData]);

  // Clear project and start over
  const clearProject = useCallback(() => {
    setState(prev => ({
      ...prev,
      parseResult: null,
      error: null,
      editMode: false,
      expandedModules: new Set()
    }));
  }, []);

  // Toggle edit mode
  const toggleEditMode = useCallback(() => {
    setState(prev => ({ ...prev, editMode: !prev.editMode }));
  }, []);

  // Toggle view mode
  const toggleViewMode = useCallback(() => {
    setState(prev => ({
      ...prev,
      viewMode: prev.viewMode === 'card' ? 'list' : 'card'
    }));
  }, []);

  // Set specific view mode
  const setViewMode = useCallback((viewMode: ViewMode) => {
    setState(prev => ({
      ...prev,
      viewMode
    }));
  }, []);

  // Toggle module expansion
  const toggleModuleExpansion = useCallback((moduleIndex: number) => {
    setState(prev => {
      const newExpanded = new Set(prev.expandedModules);
      if (newExpanded.has(moduleIndex)) {
        newExpanded.delete(moduleIndex);
      } else {
        newExpanded.add(moduleIndex);
      }
      return { ...prev, expandedModules: newExpanded };
    });
  }, []);

  // Expand all modules
  const expandAllModules = useCallback(() => {
    if (state.parseResult?.modules) {
      const allIndexes = state.parseResult.modules.map((_, index) => index);
      setState(prev => ({ ...prev, expandedModules: new Set(allIndexes) }));
    }
  }, [state.parseResult?.modules]);

  // Collapse all modules
  const collapseAllModules = useCallback(() => {
    setState(prev => ({ ...prev, expandedModules: new Set() }));
  }, []);

  // Edit task
  const editTask = useCallback((moduleIndex: number, taskIndex: number, updatedTask: ParsedTask) => {
    if (!state.parseResult) return;

    setState(prev => {
      if (!prev.parseResult) return prev;

      const newModules = [...prev.parseResult.modules];
      newModules[moduleIndex] = {
        ...newModules[moduleIndex],
        tasks: [
          ...newModules[moduleIndex].tasks.slice(0, taskIndex),
          updatedTask,
          ...newModules[moduleIndex].tasks.slice(taskIndex + 1)
        ]
      };

      // Recalculate summary
      const totalTasks = newModules.reduce((sum, module) => sum + module.tasks.length, 0);
      const totalHours = newModules.reduce(
        (sum, module) => sum + module.tasks.reduce((taskSum, task) => taskSum + task.estimatedHours, 0),
        0
      );

      const updatedProject: ParsedProject = {
        ...prev.parseResult,
        modules: newModules,
        summary: {
          ...prev.parseResult.summary,
          totalTasks,
          totalHours
        }
      };

      return {
        ...prev,
        parseResult: updatedProject
      };
    });
  }, [state.parseResult]);

  // Edit module
  const editModule = useCallback((moduleIndex: number, updatedModule: ParsedModule) => {
    if (!state.parseResult) return;

    setState(prev => {
      if (!prev.parseResult) return prev;

      const newModules = [...prev.parseResult.modules];
      newModules[moduleIndex] = updatedModule;

      return {
        ...prev,
        parseResult: {
          ...prev.parseResult,
          modules: newModules
        }
      };
    });
  }, [state.parseResult]);

  // Clear error
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  // Add new module
  const addModule = useCallback((newModule: Omit<ParsedModule, 'order'>) => {
    if (!state.parseResult) return;

    setState(prev => {
      if (!prev.parseResult) return prev;

      const newOrder = Math.max(...prev.parseResult.modules.map(m => m.order)) + 1;
      const moduleWithOrder: ParsedModule = { ...newModule, order: newOrder };
      const newModules = [...prev.parseResult.modules, moduleWithOrder];

      const updatedProject: ParsedProject = {
        ...prev.parseResult,
        modules: newModules,
        summary: {
          ...prev.parseResult.summary,
          totalModules: newModules.length,
          totalTasks: newModules.reduce((sum, module) => sum + module.tasks.length, 0),
          totalHours: newModules.reduce(
            (sum, module) => sum + module.tasks.reduce((taskSum, task) => taskSum + task.estimatedHours, 0),
            0
          )
        }
      };

      return {
        ...prev,
        parseResult: updatedProject
      };
    });
  }, [state.parseResult]);

  // Delete module
  const deleteModule = useCallback((moduleIndex: number) => {
    if (!state.parseResult) return;

    setState(prev => {
      if (!prev.parseResult) return prev;

      const newModules = prev.parseResult.modules.filter((_, index) => index !== moduleIndex);
      // Reorder modules
      const reorderedModules = newModules.map((module, index) => ({
        ...module,
        order: index + 1
      }));

      const updatedProject: ParsedProject = {
        ...prev.parseResult,
        modules: reorderedModules,
        summary: {
          ...prev.parseResult.summary,
          totalModules: reorderedModules.length,
          totalTasks: reorderedModules.reduce((sum, module) => sum + module.tasks.length, 0),
          totalHours: reorderedModules.reduce(
            (sum, module) => sum + module.tasks.reduce((taskSum, task) => taskSum + task.estimatedHours, 0),
            0
          )
        }
      };

      // Update expanded modules set
      const newExpanded = new Set<number>();
      prev.expandedModules.forEach(index => {
        if (index < moduleIndex) {
          newExpanded.add(index);
        } else if (index > moduleIndex) {
          newExpanded.add(index - 1);
        }
      });

      return {
        ...prev,
        parseResult: updatedProject,
        expandedModules: newExpanded
      };
    });
  }, [state.parseResult]);

  // Add new task to module
  const addTask = useCallback((moduleIndex: number, newTask: ParsedTask) => {
    if (!state.parseResult) return;

    setState(prev => {
      if (!prev.parseResult) return prev;

      const newModules = [...prev.parseResult.modules];
      newModules[moduleIndex] = {
        ...newModules[moduleIndex],
        tasks: [...newModules[moduleIndex].tasks, newTask]
      };

      const updatedProject: ParsedProject = {
        ...prev.parseResult,
        modules: newModules,
        summary: {
          ...prev.parseResult.summary,
          totalTasks: newModules.reduce((sum, module) => sum + module.tasks.length, 0),
          totalHours: newModules.reduce(
            (sum, module) => sum + module.tasks.reduce((taskSum, task) => taskSum + task.estimatedHours, 0),
            0
          )
        }
      };

      return {
        ...prev,
        parseResult: updatedProject
      };
    });
  }, [state.parseResult]);

  // Delete task from module
  const deleteTask = useCallback((moduleIndex: number, taskIndex: number) => {
    if (!state.parseResult) return;

    setState(prev => {
      if (!prev.parseResult) return prev;

      const newModules = [...prev.parseResult.modules];
      newModules[moduleIndex] = {
        ...newModules[moduleIndex],
        tasks: newModules[moduleIndex].tasks.filter((_, index) => index !== taskIndex)
      };

      const updatedProject: ParsedProject = {
        ...prev.parseResult,
        modules: newModules,
        summary: {
          ...prev.parseResult.summary,
          totalTasks: newModules.reduce((sum, module) => sum + module.tasks.length, 0),
          totalHours: newModules.reduce(
            (sum, module) => sum + module.tasks.reduce((taskSum, task) => taskSum + task.estimatedHours, 0),
            0
          )
        }
      };

      return {
        ...prev,
        parseResult: updatedProject
      };
    });
  }, [state.parseResult]);

  // Get project statistics
  const getProjectStats = useCallback(() => {
    if (!state.parseResult) return null;

    const { modules, summary } = state.parseResult;
    const completedTasks = 0; // This would come from task completion tracking
    const remainingTasks = summary.totalTasks - completedTasks;
    const progress = completedTasks / summary.totalTasks;

    return {
      progress,
      completedTasks,
      remainingTasks,
      totalModules: summary.totalModules,
      totalTasks: summary.totalTasks,
      totalHours: summary.totalHours,
      estimatedDays: Math.ceil(summary.totalHours / 8),
      averageTaskHours: Math.round(summary.totalHours / summary.totalTasks)
    };
  }, [state.parseResult]);

  return {
    // State
    ...state,

    // Actions
    updateFormData,
    parseProject,
    clearProject,
    toggleEditMode,
    toggleViewMode,
    setViewMode,
    toggleModuleExpansion,
    expandAllModules,
    collapseAllModules,
    editTask,
    editModule,
    clearError,

    // CRUD Operations
    addModule,
    deleteModule,
    addTask,
    deleteTask,

    // Computed
    getProjectStats,

    // Helpers
    hasProject: !!state.parseResult,
    canSubmit: state.formData.description.trim().length >= 10 && !state.isLoading,
    allModulesExpanded: state.parseResult ?
      state.expandedModules.size === state.parseResult.modules.length : false,
    hasExpandedModules: state.expandedModules.size > 0
  };
};