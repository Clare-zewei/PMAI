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
  createModuleSchema,
  updateModuleSchema
} from '../validation/schemas.js';
import {
  CreateModuleDto,
  UpdateModuleDto
} from '../types/index.js';
import { logger } from '../utils/logger.js';

const router = Router();

// GET /api/projects/:projectId/modules - Get all modules of a project
router.get('/projects/:projectId/modules', validateUuid('projectId'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params;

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

    const modules = await prisma.module.findMany({
      where: { projectId },
      include: {
        tasks: {
          orderBy: { createdAt: 'asc' }
        },
        _count: {
          select: {
            tasks: true
          }
        }
      },
      orderBy: { order: 'asc' }
    });

    logger.info('Modules retrieved', {
      projectId,
      modulesCount: modules.length
    });

    successResponse(res, modules, 'Modules retrieved successfully');
  } catch (error) {
    logger.error('Error retrieving modules:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve modules');
  }
});

// POST /api/modules - Create new module
router.post('/', validate(createModuleSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const moduleData: CreateModuleDto = req.body;

    // Check if project exists and is not deleted
    const project = await prisma.project.findFirst({
      where: {
        id: moduleData.projectId,
        deletedAt: null
      }
    });

    if (!project) {
      notFoundResponse(res, 'Project');
      return;
    }

    // Check if module name already exists in this project
    const existingModule = await prisma.module.findFirst({
      where: {
        projectId: moduleData.projectId,
        name: moduleData.name
      }
    });

    if (existingModule) {
      conflictResponse(res, 'Module with this name already exists in this project');
      return;
    }

    // If order is not provided, set it to be the last
    if (moduleData.order === undefined) {
      const lastModule = await prisma.module.findFirst({
        where: { projectId: moduleData.projectId },
        orderBy: { order: 'desc' }
      });
      moduleData.order = lastModule ? lastModule.order + 1 : 0;
    }

    const module = await prisma.module.create({
      data: moduleData,
      include: {
        tasks: true,
        project: {
          select: {
            id: true,
            name: true,
            status: true
          }
        }
      }
    });

    logger.info('Module created', {
      moduleId: module.id,
      projectId: moduleData.projectId,
      name: module.name,
      order: module.order
    });

    successResponse(res, module, 'Module created successfully', 201);
  } catch (error) {
    logger.error('Error creating module:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to create module');
  }
});

// GET /api/modules/:id - Get module by ID
router.get('/:id', validateUuid('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const module = await prisma.module.findUnique({
      where: { id },
      include: {
        tasks: {
          orderBy: { createdAt: 'asc' }
        },
        project: {
          select: {
            id: true,
            name: true,
            status: true
          }
        }
      }
    });

    if (!module) {
      notFoundResponse(res, 'Module');
      return;
    }

    logger.info('Module retrieved', {
      moduleId: id,
      tasksCount: module.tasks.length
    });

    successResponse(res, module, 'Module retrieved successfully');
  } catch (error) {
    logger.error('Error retrieving module:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve module');
  }
});

// PUT /api/modules/:id - Update module
router.put('/:id',
  validateUuid('id'),
  validate(updateModuleSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const updateData: UpdateModuleDto = req.body;

      const existingModule = await prisma.module.findUnique({
        where: { id },
        include: {
          project: true
        }
      });

      if (!existingModule) {
        notFoundResponse(res, 'Module');
        return;
      }

      // Check if project is not deleted
      if (existingModule.project.deletedAt) {
        errorResponse(res, 'INVALID_OPERATION', 'Cannot update module of deleted project', undefined, 400);
        return;
      }

      // If updating name, check for duplicates in the same project
      if (updateData.name && updateData.name !== existingModule.name) {
        const nameExists = await prisma.module.findFirst({
          where: {
            projectId: existingModule.projectId,
            name: updateData.name,
            id: { not: id }
          }
        });

        if (nameExists) {
          conflictResponse(res, 'Module with this name already exists in this project');
          return;
        }
      }

      const module = await prisma.module.update({
        where: { id },
        data: updateData,
        include: {
          tasks: true,
          project: {
            select: {
              id: true,
              name: true,
              status: true
            }
          }
        }
      });

      logger.info('Module updated', {
        moduleId: id,
        updatedFields: Object.keys(updateData)
      });

      successResponse(res, module, 'Module updated successfully');
    } catch (error) {
      logger.error('Error updating module:', error);
      errorResponse(res, 'INTERNAL_ERROR', 'Failed to update module');
    }
  }
);

// DELETE /api/modules/:id - Delete module and all its tasks
router.delete('/:id', validateUuid('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const existingModule = await prisma.module.findUnique({
      where: { id },
      include: {
        project: true,
        _count: {
          select: {
            tasks: true
          }
        }
      }
    });

    if (!existingModule) {
      notFoundResponse(res, 'Module');
      return;
    }

    // Check if project is not deleted
    if (existingModule.project.deletedAt) {
      errorResponse(res, 'INVALID_OPERATION', 'Cannot delete module of deleted project', undefined, 400);
      return;
    }

    // Use transaction to ensure data consistency
    await prisma.$transaction(async (tx) => {
      // Delete all tasks in the module first (due to foreign key constraints)
      await tx.task.deleteMany({
        where: { moduleId: id }
      });

      // Delete the module
      await tx.module.delete({
        where: { id }
      });
    });

    logger.info('Module deleted', {
      moduleId: id,
      tasksDeleted: existingModule._count.tasks
    });

    successResponse(res, null, 'Module and all its tasks deleted successfully');
  } catch (error) {
    logger.error('Error deleting module:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to delete module');
  }
});

// POST /api/modules/reorder - Reorder modules within a project
router.post('/reorder', async (req: Request, res: Response): Promise<void> => {
  try {
    const { moduleOrders }: { moduleOrders: Array<{ id: string; order: number }> } = req.body;

    if (!moduleOrders || !Array.isArray(moduleOrders) || moduleOrders.length === 0) {
      errorResponse(res, 'VALIDATION_ERROR', 'moduleOrders array is required', undefined, 400);
      return;
    }

    // Validate all module IDs exist and belong to the same project
    const modules = await prisma.module.findMany({
      where: {
        id: { in: moduleOrders.map(m => m.id) }
      },
      include: {
        project: true
      }
    });

    if (modules.length !== moduleOrders.length) {
      errorResponse(res, 'VALIDATION_ERROR', 'Some module IDs are invalid', undefined, 400);
      return;
    }

    // Check all modules belong to the same project and project is not deleted
    const projectId = modules[0].projectId;
    const invalidModules = modules.filter(m => m.projectId !== projectId || m.project.deletedAt);

    if (invalidModules.length > 0) {
      errorResponse(res, 'VALIDATION_ERROR', 'All modules must belong to the same non-deleted project', undefined, 400);
      return;
    }

    // Update module orders in transaction
    await prisma.$transaction(
      moduleOrders.map(({ id, order }) =>
        prisma.module.update({
          where: { id },
          data: { order }
        })
      )
    );

    // Fetch updated modules
    const updatedModules = await prisma.module.findMany({
      where: { projectId },
      orderBy: { order: 'asc' },
      include: {
        _count: {
          select: {
            tasks: true
          }
        }
      }
    });

    logger.info('Modules reordered', {
      projectId,
      modulesCount: moduleOrders.length
    });

    successResponse(res, updatedModules, 'Modules reordered successfully');
  } catch (error) {
    logger.error('Error reordering modules:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to reorder modules');
  }
});

export { router as modulesRouter };