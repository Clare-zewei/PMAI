import { Router, Request, Response } from 'express';
import { prisma } from '../services/prisma.js';
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  conflictResponse
} from '../utils/apiResponse.js';
import { validate, validateUuid } from '../middleware/validation.js';
import {
  createTaskSchema,
  updateTaskSchema,
  batchCreateTaskSchema,
  batchUpdateTaskSchema,
  reorderTasksSchema,
  taskQuerySchema
} from '../validation/schemas.js';
import {
  CreateTaskDto,
  UpdateTaskDto,
  BatchCreateTaskDto,
  BatchUpdateTaskDto,
  ReorderTasksDto
} from '../types/index.js';
import { logger } from '../utils/logger.js';

const router = Router();

// GET /api/projects/:projectId/tasks - Get all tasks of a project
router.get('/projects/:projectId/tasks',
  validateUuid('projectId'),
  validate(taskQuerySchema, 'query'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { projectId } = req.params;
      const { page, limit, sortBy, sortOrder, status, assignedTo, weekNumber, groupBy } = req.query as any;

      // Check if project exists and is not deleted
      const project = await prisma.project.findFirst({
        where: {
          id: projectId,
          deletedAt: null
        }
      });

      if (!project) {
        notFoundResponse(res, 'Project');
        return;
      }

      const where: any = {
        module: {
          projectId
        }
      };

      if (status) where.status = status;
      if (assignedTo) where.assignedTo = assignedTo;
      if (weekNumber) where.weekNumber = weekNumber;

      const [tasks, total] = await Promise.all([
        prisma.task.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include: {
            module: {
              select: {
                id: true,
                name: true,
                order: true
              }
            }
          }
        }),
        prisma.task.count({ where })
      ]);

      let responseData: any = {
        tasks,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };

      // Group tasks if requested
      if (groupBy === 'module') {
        const grouped = tasks.reduce((acc: any, task) => {
          const moduleId = task.module.id;
          if (!acc[moduleId]) {
            acc[moduleId] = {
              module: task.module,
              tasks: []
            };
          }
          acc[moduleId].tasks.push(task);
          return acc;
        }, {});

        responseData.groupedTasks = Object.values(grouped);
      } else if (groupBy === 'status') {
        const grouped = tasks.reduce((acc: any, task) => {
          if (!acc[task.status]) {
            acc[task.status] = [];
          }
          acc[task.status].push(task);
          return acc;
        }, {});

        responseData.groupedTasks = grouped;
      } else if (groupBy === 'week') {
        const grouped = tasks.reduce((acc: any, task) => {
          const week = task.weekNumber || 'unassigned';
          if (!acc[week]) {
            acc[week] = [];
          }
          acc[week].push(task);
          return acc;
        }, {});

        responseData.groupedTasks = grouped;
      }

      logger.info('Tasks retrieved', {
        projectId,
        tasksCount: tasks.length,
        total,
        filters: { status, assignedTo, weekNumber },
        groupBy
      });

      successResponse(res, responseData, 'Tasks retrieved successfully');
    } catch (error) {
      logger.error('Error retrieving tasks:', error);
      errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve tasks');
    }
  }
);

// GET /api/modules/:moduleId/tasks - Get tasks of a module
router.get('/modules/:moduleId/tasks', validateUuid('moduleId'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { moduleId } = req.params;

    // Check if module exists
    const module = await prisma.module.findUnique({
      where: { id: moduleId },
      include: {
        project: true
      }
    });

    if (!module) {
      notFoundResponse(res, 'Module');
      return;
    }

    // Check if project is not deleted
    if (module.project.deletedAt) {
      errorResponse(res, 'INVALID_OPERATION', 'Cannot access tasks of module in deleted project', undefined, 400);
      return;
    }

    const tasks = await prisma.task.findMany({
      where: { moduleId },
      orderBy: { createdAt: 'asc' },
      include: {
        module: {
          select: {
            id: true,
            name: true,
            order: true
          }
        }
      }
    });

    logger.info('Module tasks retrieved', {
      moduleId,
      tasksCount: tasks.length
    });

    successResponse(res, tasks, 'Module tasks retrieved successfully');
  } catch (error) {
    logger.error('Error retrieving module tasks:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve module tasks');
  }
});

// POST /api/tasks - Create new task
router.post('/', validate(createTaskSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const taskData: CreateTaskDto = req.body;

    // Check if module exists and project is not deleted
    const module = await prisma.module.findUnique({
      where: { id: taskData.moduleId },
      include: {
        project: true
      }
    });

    if (!module) {
      notFoundResponse(res, 'Module');
      return;
    }

    if (module.project.deletedAt) {
      errorResponse(res, 'INVALID_OPERATION', 'Cannot create task in deleted project', undefined, 400);
      return;
    }

    // Validate dependencies exist and belong to the same project
    if (taskData.dependencies && taskData.dependencies.length > 0) {
      const dependencyTasks = await prisma.task.findMany({
        where: {
          id: { in: taskData.dependencies },
          module: {
            projectId: module.projectId
          }
        }
      });

      if (dependencyTasks.length !== taskData.dependencies.length) {
        errorResponse(res, 'VALIDATION_ERROR', 'Some dependency tasks are invalid or from different project', undefined, 400);
        return;
      }
    }

    const task = await prisma.task.create({
      data: taskData,
      include: {
        module: {
          select: {
            id: true,
            name: true,
            order: true,
            project: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    logger.info('Task created', {
      taskId: task.id,
      moduleId: taskData.moduleId,
      title: task.title,
      estimatedHours: task.estimatedHours
    });

    successResponse(res, task, 'Task created successfully', 201);
  } catch (error) {
    logger.error('Error creating task:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to create task');
  }
});

// GET /api/tasks/:id - Get task by ID
router.get('/:id', validateUuid('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        module: {
          include: {
            project: {
              select: {
                id: true,
                name: true,
                status: true
              }
            }
          }
        }
      }
    });

    if (!task) {
      notFoundResponse(res, 'Task');
      return;
    }

    // Get dependency task details
    if (task.dependencies && Array.isArray(task.dependencies) && task.dependencies.length > 0) {
      const dependencyTasks = await prisma.task.findMany({
        where: {
          id: { in: task.dependencies as string[] }
        },
        select: {
          id: true,
          title: true,
          status: true,
          module: {
            select: {
              name: true
            }
          }
        }
      });

      (task as any).dependencyDetails = dependencyTasks;
    }

    logger.info('Task retrieved', {
      taskId: id,
      moduleId: task.moduleId
    });

    successResponse(res, task, 'Task retrieved successfully');
  } catch (error) {
    logger.error('Error retrieving task:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve task');
  }
});

// PUT /api/tasks/:id - Update task
router.put('/:id',
  validateUuid('id'),
  validate(updateTaskSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const updateData: UpdateTaskDto = req.body;

      const existingTask = await prisma.task.findUnique({
        where: { id },
        include: {
          module: {
            include: {
              project: true
            }
          }
        }
      });

      if (!existingTask) {
        notFoundResponse(res, 'Task');
        return;
      }

      // Check if project is not deleted
      if (existingTask.module.project.deletedAt) {
        errorResponse(res, 'INVALID_OPERATION', 'Cannot update task in deleted project', undefined, 400);
        return;
      }

      // Validate dependencies if provided
      if (updateData.dependencies) {
        // Prevent circular dependencies
        if (updateData.dependencies.includes(id)) {
          errorResponse(res, 'VALIDATION_ERROR', 'Task cannot depend on itself', undefined, 400);
          return;
        }

        if (updateData.dependencies.length > 0) {
          const dependencyTasks = await prisma.task.findMany({
            where: {
              id: { in: updateData.dependencies },
              module: {
                projectId: existingTask.module.projectId
              }
            }
          });

          if (dependencyTasks.length !== updateData.dependencies.length) {
            errorResponse(res, 'VALIDATION_ERROR', 'Some dependency tasks are invalid or from different project', undefined, 400);
            return;
          }
        }
      }

      const task = await prisma.task.update({
        where: { id },
        data: updateData,
        include: {
          module: {
            select: {
              id: true,
              name: true,
              order: true,
              project: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          }
        }
      });

      logger.info('Task updated', {
        taskId: id,
        updatedFields: Object.keys(updateData)
      });

      successResponse(res, task, 'Task updated successfully');
    } catch (error) {
      logger.error('Error updating task:', error);
      errorResponse(res, 'INTERNAL_ERROR', 'Failed to update task');
    }
  }
);

// DELETE /api/tasks/:id - Delete task
router.delete('/:id', validateUuid('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const existingTask = await prisma.task.findUnique({
      where: { id },
      include: {
        module: {
          include: {
            project: true
          }
        }
      }
    });

    if (!existingTask) {
      notFoundResponse(res, 'Task');
      return;
    }

    // Check if project is not deleted
    if (existingTask.module.project.deletedAt) {
      errorResponse(res, 'INVALID_OPERATION', 'Cannot delete task in deleted project', undefined, 400);
      return;
    }

    // Check if any other tasks depend on this task
    const dependentTasks = await prisma.task.findMany({
      where: {
        dependencies: {
          array_contains: id
        }
      },
      select: {
        id: true,
        title: true
      }
    });

    if (dependentTasks.length > 0) {
      errorResponse(res, 'CONFLICT', `Cannot delete task. ${dependentTasks.length} other task(s) depend on it`, {
        dependentTasks
      }, 409);
      return;
    }

    await prisma.task.delete({
      where: { id }
    });

    logger.info('Task deleted', {
      taskId: id,
      title: existingTask.title
    });

    successResponse(res, null, 'Task deleted successfully');
  } catch (error) {
    logger.error('Error deleting task:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to delete task');
  }
});

// POST /api/tasks/batch - Batch create tasks
router.post('/batch', validate(batchCreateTaskSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { tasks }: BatchCreateTaskDto = req.body;

    // Validate all modules exist and belong to non-deleted projects
    const moduleIds = [...new Set(tasks.map(task => task.moduleId))];
    const modules = await prisma.module.findMany({
      where: {
        id: { in: moduleIds }
      },
      include: {
        project: true
      }
    });

    if (modules.length !== moduleIds.length) {
      errorResponse(res, 'VALIDATION_ERROR', 'Some modules are invalid', undefined, 400);
      return;
    }

    const deletedProjectModules = modules.filter(m => m.project.deletedAt);
    if (deletedProjectModules.length > 0) {
      errorResponse(res, 'INVALID_OPERATION', 'Cannot create tasks in deleted projects', undefined, 400);
      return;
    }

    // Create tasks in transaction
    const createdTasks = await prisma.$transaction(
      tasks.map(taskData =>
        prisma.task.create({
          data: taskData,
          include: {
            module: {
              select: {
                id: true,
                name: true,
                order: true
              }
            }
          }
        })
      )
    );

    logger.info('Tasks batch created', {
      tasksCount: createdTasks.length,
      moduleIds
    });

    successResponse(res, createdTasks, 'Tasks created successfully', 201);
  } catch (error) {
    logger.error('Error batch creating tasks:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to create tasks');
  }
});

// PUT /api/tasks/batch - Batch update tasks
router.put('/batch', validate(batchUpdateTaskSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { updates }: BatchUpdateTaskDto = req.body;

    // Validate all tasks exist
    const taskIds = updates.map(update => update.id);
    const existingTasks = await prisma.task.findMany({
      where: {
        id: { in: taskIds }
      },
      include: {
        module: {
          include: {
            project: true
          }
        }
      }
    });

    if (existingTasks.length !== taskIds.length) {
      errorResponse(res, 'VALIDATION_ERROR', 'Some tasks are invalid', undefined, 400);
      return;
    }

    // Check no tasks belong to deleted projects
    const deletedProjectTasks = existingTasks.filter(t => t.module.project.deletedAt);
    if (deletedProjectTasks.length > 0) {
      errorResponse(res, 'INVALID_OPERATION', 'Cannot update tasks in deleted projects', undefined, 400);
      return;
    }

    // Update tasks in transaction
    const updatedTasks = await prisma.$transaction(
      updates.map(({ id, data }) =>
        prisma.task.update({
          where: { id },
          data,
          include: {
            module: {
              select: {
                id: true,
                name: true,
                order: true
              }
            }
          }
        })
      )
    );

    logger.info('Tasks batch updated', {
      tasksCount: updatedTasks.length
    });

    successResponse(res, updatedTasks, 'Tasks updated successfully');
  } catch (error) {
    logger.error('Error batch updating tasks:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to update tasks');
  }
});

// POST /api/tasks/reorder - Reorder tasks
router.post('/reorder', validate(reorderTasksSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { taskOrders }: ReorderTasksDto = req.body;

    // For simplicity, we'll update a custom order field
    // Note: This requires adding an 'order' field to Task model
    // For now, we'll just return success as the basic schema doesn't include task ordering

    logger.info('Task reorder requested', {
      tasksCount: taskOrders.length
    });

    successResponse(res, { message: 'Task ordering feature not yet implemented in schema' }, 'Task reorder acknowledged');
  } catch (error) {
    logger.error('Error reordering tasks:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to reorder tasks');
  }
});

export { router as tasksRouter };