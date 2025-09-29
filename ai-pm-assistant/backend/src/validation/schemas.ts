import Joi from 'joi';
import { ProjectType, ProjectStatus, ModuleStatus, TaskStatus } from '../types/index.js';

// UUID validation pattern
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const uuidSchema = Joi.string().pattern(uuidPattern).required();

// Project validation schemas
export const createProjectSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  description: Joi.string().allow('', null),
  type: Joi.string().valid(...Object.values(ProjectType)).required(),
  estimatedWeeks: Joi.number().integer().min(1).max(520).allow(null), // max 10 years
  teamSize: Joi.number().integer().min(1).max(100).allow(null)
});

export const updateProjectSchema = Joi.object({
  name: Joi.string().min(1).max(100),
  description: Joi.string().allow('', null),
  type: Joi.string().valid(...Object.values(ProjectType)),
  estimatedWeeks: Joi.number().integer().min(1).max(520).allow(null),
  teamSize: Joi.number().integer().min(1).max(100).allow(null),
  status: Joi.string().valid(...Object.values(ProjectStatus))
}).min(1); // At least one field must be provided

// Module validation schemas
export const createModuleSchema = Joi.object({
  projectId: uuidSchema,
  name: Joi.string().min(1).max(100).required(),
  description: Joi.string().allow('', null),
  order: Joi.number().integer().min(0).default(0)
});

export const updateModuleSchema = Joi.object({
  name: Joi.string().min(1).max(100),
  description: Joi.string().allow('', null),
  order: Joi.number().integer().min(0),
  status: Joi.string().valid(...Object.values(ModuleStatus))
}).min(1);

// Task validation schemas
export const createTaskSchema = Joi.object({
  moduleId: uuidSchema,
  title: Joi.string().min(1).max(200).required(),
  description: Joi.string().allow('', null),
  estimatedHours: Joi.number().min(0).max(1000).allow(null),
  weekNumber: Joi.number().integer().min(1).max(520).allow(null),
  dependencies: Joi.array().items(uuidSchema).default([]),
  assignedTo: Joi.string().email().allow('', null)
});

export const updateTaskSchema = Joi.object({
  title: Joi.string().min(1).max(200),
  description: Joi.string().allow('', null),
  estimatedHours: Joi.number().min(0).max(1000).allow(null),
  actualHours: Joi.number().min(0).max(1000).allow(null),
  weekNumber: Joi.number().integer().min(1).max(520).allow(null),
  dependencies: Joi.array().items(uuidSchema),
  status: Joi.string().valid(...Object.values(TaskStatus)),
  assignedTo: Joi.string().email().allow('', null)
}).min(1);

export const batchCreateTaskSchema = Joi.object({
  tasks: Joi.array().items(createTaskSchema).min(1).max(50).required()
});

export const batchUpdateTaskSchema = Joi.object({
  updates: Joi.array().items(
    Joi.object({
      id: uuidSchema,
      data: updateTaskSchema
    })
  ).min(1).max(50).required()
});

export const reorderTasksSchema = Joi.object({
  taskOrders: Joi.array().items(
    Joi.object({
      id: uuidSchema,
      order: Joi.number().integer().min(0).required()
    })
  ).min(1).max(100).required()
});

// Cycle Record validation schemas
export const createCycleRecordSchema = Joi.object({
  projectId: uuidSchema,
  weekNumber: Joi.number().integer().min(1).max(520).required(),
  plannedTasks: Joi.array().items(uuidSchema).default([]),
  totalPlannedHours: Joi.number().min(0).max(10000).default(0)
});

export const updateCycleRecordSchema = Joi.object({
  completedTasks: Joi.array().items(uuidSchema),
  totalActualHours: Joi.number().min(0).max(10000)
}).min(1);

// Query parameter schemas
export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sortBy: Joi.string().default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc')
});

export const projectQuerySchema = Joi.object({
  status: Joi.string().valid(...Object.values(ProjectStatus)),
  type: Joi.string().valid(...Object.values(ProjectType)),
  search: Joi.string().max(100)
}).concat(paginationSchema);

export const taskQuerySchema = Joi.object({
  status: Joi.string().valid(...Object.values(TaskStatus)),
  assignedTo: Joi.string().email(),
  weekNumber: Joi.number().integer().min(1).max(520),
  groupBy: Joi.string().valid('module', 'status', 'week')
}).concat(paginationSchema);