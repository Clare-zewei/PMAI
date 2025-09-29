import {
  ParsedProject,
  ParsedModule,
  ParsedTask,
  RoadmapModule,
  RoadmapModuleStatus,
  RoadmapModuleCategory,
  ProjectRoadmap,
  ModuleTaskMapping,
  RoadmapMilestone
} from '../types/project';

export class RoadmapService {
  /**
   * Generate a roadmap from an existing ParsedProject
   */
  generateRoadmapFromProject(project: ParsedProject, projectId: string = 'project-' + Date.now()): ProjectRoadmap {
    const modules: RoadmapModule[] = [];
    const mappings: ModuleTaskMapping[] = [];

    // Convert ParsedModules to RoadmapModules
    project.modules.forEach((module, moduleIndex) => {
      const roadmapModule = this.convertModuleToRoadmapModule(module, moduleIndex);
      modules.push(roadmapModule);

      // Create task mapping
      const taskIds = module.tasks.map((_, taskIndex) => `task-${moduleIndex}-${taskIndex}`);
      mappings.push({
        moduleId: roadmapModule.id,
        taskIds,
        moduleIndex
      });
    });

    // Calculate dependencies based on task dependencies
    this.calculateModuleDependencies(modules, project);

    // Calculate positions for visualization
    this.calculateModulePositions(modules);

    const roadmap: ProjectRoadmap = {
      id: `roadmap-${projectId}`,
      projectId,
      name: 'Project Roadmap',
      description: project.summary?.description || 'Generated from project data',
      modules,
      mappings,
      overallProgress: this.calculateOverallProgress(modules),
      totalPlannedHours: modules.reduce((sum, m) => sum + m.plannedHours, 0),
      totalActualHours: modules.reduce((sum, m) => sum + m.actualHours, 0),
      projectStart: new Date(),
      projectEnd: this.calculateProjectEndDate(modules),
      statusCounts: this.calculateStatusCounts(modules)
    };

    return roadmap;
  }

  /**
   * Convert a ParsedModule to a RoadmapModule
   */
  private convertModuleToRoadmapModule(module: ParsedModule, moduleIndex: number): RoadmapModule {
    const totalHours = module.tasks.reduce((sum, task) => sum + task.estimatedHours, 0);
    const completedTasks = module.tasks.filter(task => this.isTaskCompleted(task)).length;
    const progress = module.tasks.length > 0 ? (completedTasks / module.tasks.length) * 100 : 0;

    // Determine status based on progress
    let status: RoadmapModuleStatus = 'not_started';
    if (progress === 100) status = 'completed';
    else if (progress > 0) status = 'in_progress';

    // Determine category based on module name patterns
    const category = this.categorizeModule(module.name);

    // Calculate timeline
    const earliestWeek = Math.min(...module.tasks.map(task => task.weekNumber));
    const latestWeek = Math.max(...module.tasks.map(task => task.weekNumber));

    const projectStart = new Date();
    const plannedStart = new Date(projectStart.getTime() + (earliestWeek - 1) * 7 * 24 * 60 * 60 * 1000);
    const plannedEnd = new Date(projectStart.getTime() + latestWeek * 7 * 24 * 60 * 60 * 1000);

    return {
      id: `module-${moduleIndex}`,
      name: module.name,
      description: module.description,
      category,
      status,
      progress: Math.round(progress),
      dependencies: [],
      dependents: [],
      plannedHours: totalHours,
      actualHours: Math.round(totalHours * (progress / 100)), // Estimated based on progress
      taskCount: module.tasks.length,
      completedTaskCount: completedTasks,
      plannedStart,
      plannedEnd,
      actualStart: progress > 0 ? plannedStart : undefined,
      actualEnd: progress === 100 ? plannedEnd : undefined,
      color: this.getModuleColor(category, status)
    };
  }

  /**
   * Determine if a task is completed (placeholder logic)
   */
  private isTaskCompleted(task: ParsedTask): boolean {
    // This is placeholder logic - in real implementation,
    // this would check against actual task completion status
    return Math.random() < 0.3; // 30% chance for demo purposes
  }

  /**
   * Categorize a module based on its name
   */
  private categorizeModule(moduleName: string): RoadmapModuleCategory {
    const name = moduleName.toLowerCase();

    if (name.includes('core') || name.includes('foundation') || name.includes('infrastructure') || name.includes('base')) {
      return 'core';
    } else if (name.includes('support') || name.includes('maintenance') || name.includes('backup') || name.includes('utility')) {
      return 'support';
    } else {
      return 'feature';
    }
  }

  /**
   * Calculate module dependencies based on task dependencies
   */
  private calculateModuleDependencies(modules: RoadmapModule[], project: ParsedProject): void {
    modules.forEach((module, moduleIndex) => {
      const parsedModule = project.modules[moduleIndex];
      const dependencies = new Set<string>();

      // Check if any tasks in this module depend on tasks from other modules
      parsedModule.tasks.forEach(task => {
        task.dependencies.forEach(depTaskName => {
          // Find which module contains this dependency task
          project.modules.forEach((otherModule, otherModuleIndex) => {
            if (otherModuleIndex !== moduleIndex) {
              const hasTask = otherModule.tasks.some(t => t.title === depTaskName);
              if (hasTask) {
                dependencies.add(`module-${otherModuleIndex}`);
              }
            }
          });
        });
      });

      module.dependencies = Array.from(dependencies);

      // Update dependents
      module.dependencies.forEach(depId => {
        const depModule = modules.find(m => m.id === depId);
        if (depModule && !depModule.dependents.includes(module.id)) {
          depModule.dependents.push(module.id);
        }
      });
    });
  }

  /**
   * Calculate positions for modules in the roadmap view
   */
  private calculateModulePositions(modules: RoadmapModule[]): void {
    const layers = this.calculateModuleLayers(modules);
    const maxPerRow = Math.ceil(Math.sqrt(modules.length));

    layers.forEach((layer, layerIndex) => {
      layer.forEach((moduleId, moduleIndexInLayer) => {
        const module = modules.find(m => m.id === moduleId);
        if (module) {
          const totalInLayer = layer.length;
          const startX = (maxPerRow - totalInLayer) * 100; // Center the layer

          module.position = {
            x: startX + moduleIndexInLayer * 200,
            y: layerIndex * 150
          };
        }
      });
    });
  }

  /**
   * Calculate module layers based on dependencies (topological sort)
   */
  private calculateModuleLayers(modules: RoadmapModule[]): string[][] {
    const layers: string[][] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const getModuleDependencyDepth = (moduleId: string): number => {
      if (visiting.has(moduleId)) {
        return 0; // Circular dependency, put in first layer
      }
      if (visited.has(moduleId)) {
        return 0;
      }

      visiting.add(moduleId);
      const module = modules.find(m => m.id === moduleId);
      if (!module || module.dependencies.length === 0) {
        visiting.delete(moduleId);
        visited.add(moduleId);
        return 0;
      }

      const maxDepth = Math.max(
        ...module.dependencies.map(depId => getModuleDependencyDepth(depId))
      );

      visiting.delete(moduleId);
      visited.add(moduleId);
      return maxDepth + 1;
    };

    // Calculate depths for all modules
    const moduleDepths = new Map<string, number>();
    modules.forEach(module => {
      const depth = getModuleDependencyDepth(module.id);
      moduleDepths.set(module.id, depth);
    });

    // Group modules by depth
    const maxDepth = Math.max(...Array.from(moduleDepths.values()));
    for (let depth = 0; depth <= maxDepth; depth++) {
      const layerModules = modules
        .filter(module => moduleDepths.get(module.id) === depth)
        .map(module => module.id);
      if (layerModules.length > 0) {
        layers.push(layerModules);
      }
    }

    return layers;
  }

  /**
   * Get color for a module based on category and status
   */
  private getModuleColor(category: RoadmapModuleCategory, status: RoadmapModuleStatus): string {
    const baseColors = {
      core: '#3B82F6',     // Blue
      feature: '#10B981',   // Green
      support: '#8B5CF6'    // Purple
    };

    const baseColor = baseColors[category];

    switch (status) {
      case 'completed':
        return baseColor;
      case 'in_progress':
        return baseColor + 'AA'; // Add transparency
      case 'blocked':
        return '#EF4444'; // Red
      case 'not_started':
      default:
        return baseColor + '33'; // Light transparency
    }
  }

  /**
   * Calculate overall project progress
   */
  private calculateOverallProgress(modules: RoadmapModule[]): number {
    if (modules.length === 0) return 0;

    const totalProgress = modules.reduce((sum, module) => sum + module.progress, 0);
    return Math.round(totalProgress / modules.length);
  }

  /**
   * Calculate project end date based on module timelines
   */
  private calculateProjectEndDate(modules: RoadmapModule[]): Date {
    if (modules.length === 0) return new Date();

    const latestEnd = Math.max(...modules.map(module => module.plannedEnd.getTime()));
    return new Date(latestEnd);
  }

  /**
   * Calculate status counts
   */
  private calculateStatusCounts(modules: RoadmapModule[]) {
    return {
      notStarted: modules.filter(m => m.status === 'not_started').length,
      inProgress: modules.filter(m => m.status === 'in_progress').length,
      completed: modules.filter(m => m.status === 'completed').length,
      blocked: modules.filter(m => m.status === 'blocked').length
    };
  }

  /**
   * Update module progress and recalculate roadmap statistics
   */
  updateModuleProgress(roadmap: ProjectRoadmap, moduleId: string, progress: number): ProjectRoadmap {
    const updatedModules = roadmap.modules.map(module => {
      if (module.id === moduleId) {
        const updatedModule = { ...module, progress };

        // Update status based on progress
        if (progress === 100) {
          updatedModule.status = 'completed';
          updatedModule.actualEnd = new Date();
        } else if (progress > 0) {
          updatedModule.status = 'in_progress';
          if (!updatedModule.actualStart) {
            updatedModule.actualStart = new Date();
          }
        } else {
          updatedModule.status = 'not_started';
          updatedModule.actualStart = undefined;
          updatedModule.actualEnd = undefined;
        }

        // Update actual hours
        updatedModule.actualHours = Math.round(updatedModule.plannedHours * (progress / 100));

        return updatedModule;
      }
      return module;
    });

    return {
      ...roadmap,
      modules: updatedModules,
      overallProgress: this.calculateOverallProgress(updatedModules),
      totalActualHours: updatedModules.reduce((sum, m) => sum + m.actualHours, 0),
      statusCounts: this.calculateStatusCounts(updatedModules)
    };
  }

  /**
   * Create sample roadmap for demonstration
   */
  createSampleRoadmap(): ProjectRoadmap {
    const sampleModules: RoadmapModule[] = [
      {
        id: 'mod-001',
        name: 'User Management',
        description: 'Core user authentication and management system',
        category: 'core',
        status: 'completed',
        progress: 100,
        dependencies: [],
        dependents: ['mod-002', 'mod-003'],
        plannedHours: 80,
        actualHours: 85,
        taskCount: 12,
        completedTaskCount: 12,
        plannedStart: new Date('2024-01-01'),
        plannedEnd: new Date('2024-01-14'),
        actualStart: new Date('2024-01-01'),
        actualEnd: new Date('2024-01-15'),
        position: { x: 100, y: 50 },
        color: '#3B82F6'
      },
      {
        id: 'mod-002',
        name: 'Authentication System',
        description: 'Advanced authentication features and security',
        category: 'feature',
        status: 'in_progress',
        progress: 65,
        dependencies: ['mod-001'],
        dependents: ['mod-004'],
        plannedHours: 120,
        actualHours: 78,
        taskCount: 8,
        completedTaskCount: 5,
        plannedStart: new Date('2024-01-15'),
        plannedEnd: new Date('2024-02-05'),
        actualStart: new Date('2024-01-16'),
        position: { x: 350, y: 50 },
        color: '#10B981AA'
      },
      {
        id: 'mod-003',
        name: 'Project Validation',
        description: 'Project data validation and integrity checks',
        category: 'support',
        status: 'not_started',
        progress: 0,
        dependencies: ['mod-001'],
        dependents: [],
        plannedHours: 60,
        actualHours: 0,
        taskCount: 10,
        completedTaskCount: 0,
        plannedStart: new Date('2024-02-01'),
        plannedEnd: new Date('2024-02-15'),
        position: { x: 100, y: 200 },
        color: '#8B5CF633'
      },
      {
        id: 'mod-004',
        name: 'Notification System',
        description: 'Real-time notifications and alerts',
        category: 'feature',
        status: 'not_started',
        progress: 0,
        dependencies: ['mod-002'],
        dependents: [],
        plannedHours: 90,
        actualHours: 0,
        taskCount: 15,
        completedTaskCount: 0,
        plannedStart: new Date('2024-02-06'),
        plannedEnd: new Date('2024-02-25'),
        position: { x: 350, y: 200 },
        color: '#10B98133'
      }
    ];

    return {
      id: 'roadmap-sample',
      projectId: 'project-sample',
      name: 'Sample Project Roadmap',
      description: 'Demonstration roadmap with various module types and statuses',
      modules: sampleModules,
      mappings: sampleModules.map(module => ({
        moduleId: module.id,
        taskIds: Array.from({ length: module.taskCount }, (_, i) => `task-${module.id}-${i}`)
      })),
      overallProgress: 41, // Calculated average
      totalPlannedHours: 350,
      totalActualHours: 163,
      projectStart: new Date('2024-01-01'),
      projectEnd: new Date('2024-02-25'),
      statusCounts: {
        notStarted: 2,
        inProgress: 1,
        completed: 1,
        blocked: 0
      }
    };
  }
}

export const roadmapService = new RoadmapService();