export type ProjectType = 'innovation' | 'maintenance';

export interface ProjectFormData {
  projectType: ProjectType;
  description: string;
  teamSize: number;
  estimatedWeeks?: number | null;
}

export interface ParsedTask {
  title: string;
  description: string;
  estimatedHours: number;
  weekNumber: number;
  dependencies: string[];
}

export interface ParsedModule {
  name: string;
  description: string;
  order: number;
  tasks: ParsedTask[];
}

export interface ParsedProjectSummary {
  totalModules: number;
  totalTasks: number;
  totalHours: number;
  criticalPath: string[];
}

export interface ParsedProject {
  suggestedWeeks: number;
  modules: ParsedModule[];
  summary: ParsedProjectSummary;
}

export interface ParseProjectResponse {
  success: boolean;
  data?: {
    parsedProject: ParsedProject;
    metadata: {
      aiModel: string;
      processingTime: number;
      cached: boolean;
      similarityMatch?: boolean;
    };
  };
  error?: {
    code: string;
    message: string;
    suggestion?: string;
  };
  fallback?: {
    template: string;
  };
}

export interface ProjectTemplate {
  name: string;
  description: string;
  suggestedWeeks: number;
  modules: ParsedModule[];
  summary: ParsedProjectSummary;
}

export interface TemplatesResponse {
  success: boolean;
  data?: {
    templates: Record<string, ProjectTemplate>;
    count: number;
  };
  error?: {
    code: string;
    message: string;
  };
}

export type ViewMode = 'list' | 'card' | 'gantt' | 'dependencies' | 'roadmap';

export interface AppState {
  formData: ProjectFormData;
  parseResult: ParsedProject | null;
  isLoading: boolean;
  error: string | null;
  editMode: boolean;
  viewMode: ViewMode;
  expandedModules: Set<number>;
}

// Gantt Chart Types
export interface GanttTask {
  id: string;
  name: string;
  start: Date;
  end: Date;
  progress: number;
  dependencies: string[];
  project: string;
  type: 'task' | 'project';
  moduleIndex: number;
  taskIndex: number;
  styles?: {
    backgroundColor?: string;
    backgroundSelectedColor?: string;
    progressColor?: string;
    progressSelectedColor?: string;
  };
}

// Dependency Graph Types
export interface GraphNode {
  id: string;
  type: 'taskNode';
  position: { x: number; y: number };
  data: {
    label: string;
    hours: number;
    week: number;
    status: 'planned' | 'in-progress' | 'completed' | 'delayed';
    module: string;
    moduleIndex: number;
    taskIndex: number;
  };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: 'smoothstep';
  animated?: boolean;
  style?: {
    stroke?: string;
    strokeWidth?: number;
    strokeDasharray?: string;
  };
}

// Roadmap Types
export type RoadmapModuleStatus = 'not_started' | 'in_progress' | 'completed' | 'blocked';
export type RoadmapModuleCategory = 'core' | 'feature' | 'support';
export type RoadmapViewMode = 'modules' | 'timeline' | 'dependencies' | 'progress';

export interface RoadmapModule {
  id: string;
  name: string;
  description: string;
  category: RoadmapModuleCategory;
  status: RoadmapModuleStatus;
  progress: number; // 0-100

  // Relationships
  dependencies: string[]; // IDs of other modules this depends on
  dependents: string[];   // IDs of modules that depend on this

  // Statistics
  plannedHours: number;
  actualHours: number;
  taskCount: number;
  completedTaskCount: number;

  // Timeline
  plannedStart: Date;
  plannedEnd: Date;
  actualStart?: Date;
  actualEnd?: Date;

  // Visual positioning for roadmap view
  position?: {
    x: number;
    y: number;
  };

  // Color coding
  color?: string;
}

export interface ModuleTaskMapping {
  moduleId: string;
  taskIds: string[];
  moduleIndex?: number; // Index in the ParsedProject.modules array
}

export interface ProjectRoadmap {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  modules: RoadmapModule[];
  mappings: ModuleTaskMapping[];

  // Overall statistics
  overallProgress: number;
  totalPlannedHours: number;
  totalActualHours: number;

  // Timeline
  projectStart: Date;
  projectEnd: Date;

  // Status counts
  statusCounts: {
    notStarted: number;
    inProgress: number;
    completed: number;
    blocked: number;
  };
}

export interface RoadmapMilestone {
  id: string;
  name: string;
  description?: string;
  targetDate: Date;
  completed: boolean;
  completedDate?: Date;
  moduleIds: string[]; // Modules that should be completed by this milestone
}

// Extended ParsedProject with roadmap
export interface ParsedProjectWithRoadmap extends ParsedProject {
  roadmap?: ProjectRoadmap;
}