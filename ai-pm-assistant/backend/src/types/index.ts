// Core type definitions for AI PM Assistant

export enum ProjectType {
  INNOVATION = 'innovation',
  MAINTENANCE = 'maintenance'
}

export enum ProjectStatus {
  PLANNING = 'planning',
  ACTIVE = 'active',
  COMPLETED = 'completed'
}

export enum ModuleStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed'
}

export enum TaskStatus {
  PLANNED = 'planned',
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  INCOMPLETE = 'incomplete'
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message: string;
  timestamp: string;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  timestamp: string;
}

// Domain models
export interface Project {
  id: string;
  name: string;
  description?: string | null;
  type: ProjectType;
  estimatedWeeks?: number | null;
  teamSize?: number | null;
  status: ProjectStatus;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
  modules?: Module[];
  cycleRecords?: CycleRecord[];
}

export interface Module {
  id: string;
  projectId: string;
  name: string;
  description?: string | null;
  order: number;
  status: ModuleStatus;
  createdAt: Date;
  updatedAt: Date;
  project?: Project;
  tasks?: Task[];
}

export interface Task {
  id: string;
  moduleId: string;
  title: string;
  description?: string | null;
  estimatedHours?: number | null;
  actualHours?: number | null;
  weekNumber?: number | null;
  dependencies: string[];
  status: TaskStatus;
  assignedTo?: string | null;
  createdAt: Date;
  updatedAt: Date;
  module?: Module;
}

export interface CycleRecord {
  id: string;
  projectId: string;
  weekNumber: number;
  plannedTasks: string[];
  completedTasks: string[];
  totalPlannedHours: number;
  totalActualHours: number;
  createdAt: Date;
  updatedAt: Date;
  project?: Project;
}

// Input DTOs
export interface CreateProjectDto {
  name: string;
  description?: string;
  type: ProjectType;
  estimatedWeeks?: number;
  teamSize?: number;
}

export interface UpdateProjectDto {
  name?: string;
  description?: string;
  type?: ProjectType;
  estimatedWeeks?: number;
  teamSize?: number;
  status?: ProjectStatus;
}

export interface CreateModuleDto {
  projectId: string;
  name: string;
  description?: string;
  order?: number;
}

export interface UpdateModuleDto {
  name?: string;
  description?: string;
  order?: number;
  status?: ModuleStatus;
}

export interface CreateTaskDto {
  moduleId: string;
  title: string;
  description?: string;
  estimatedHours?: number;
  weekNumber?: number;
  dependencies?: string[];
  assignedTo?: string;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  estimatedHours?: number;
  actualHours?: number;
  weekNumber?: number;
  dependencies?: string[];
  status?: TaskStatus;
  assignedTo?: string;
}

export interface CreateCycleRecordDto {
  projectId: string;
  weekNumber: number;
  plannedTasks?: string[];
  totalPlannedHours?: number;
}

export interface UpdateCycleRecordDto {
  completedTasks?: string[];
  totalActualHours?: number;
}

export interface BatchCreateTaskDto {
  tasks: CreateTaskDto[];
}

export interface BatchUpdateTaskDto {
  updates: Array<{
    id: string;
    data: UpdateTaskDto;
  }>;
}

export interface ReorderTasksDto {
  taskOrders: Array<{
    id: string;
    order: number;
  }>;
}