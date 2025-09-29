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
  createCycleRecordSchema,
  updateCycleRecordSchema
} from '../validation/schemas.js';
import {
  CreateCycleRecordDto,
  UpdateCycleRecordDto
} from '../types/index.js';
import { logger } from '../utils/logger.js';

const router = Router();

// GET /api/projects/:projectId/cycles - Get all cycle records
router.get('/projects/:projectId/cycles', validateUuid('projectId'), async (req: Request, res: Response): Promise<void> => {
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

    const cycles = await prisma.cycleRecord.findMany({
      where: { projectId },
      orderBy: { weekNumber: 'asc' },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true
          }
        }
      }
    });

    // Enrich with task details
    const enrichedCycles = await Promise.all(
      cycles.map(async (cycle) => {
        const [plannedTaskDetails, completedTaskDetails] = await Promise.all([
          prisma.task.findMany({
            where: {
              id: { in: cycle.plannedTasks as string[] }
            },
            select: {
              id: true,
              title: true,
              estimatedHours: true,
              module: {
                select: {
                  name: true
                }
              }
            }
          }),
          prisma.task.findMany({
            where: {
              id: { in: cycle.completedTasks as string[] }
            },
            select: {
              id: true,
              title: true,
              actualHours: true,
              module: {
                select: {
                  name: true
                }
              }
            }
          })
        ]);

        return {
          ...cycle,
          plannedTaskDetails,
          completedTaskDetails,
          completionRate: cycle.plannedTasks.length > 0
            ? (cycle.completedTasks.length / cycle.plannedTasks.length) * 100
            : 0
        };
      })
    );

    logger.info('Cycle records retrieved', {
      projectId,
      cyclesCount: cycles.length
    });

    successResponse(res, enrichedCycles, 'Cycle records retrieved successfully');
  } catch (error) {
    logger.error('Error retrieving cycle records:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve cycle records');
  }
});

// GET /api/projects/:projectId/current-cycle - Get current cycle
router.get('/projects/:projectId/current-cycle', validateUuid('projectId'), async (req: Request, res: Response): Promise<void> => {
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

    // Get the latest cycle record
    const currentCycle = await prisma.cycleRecord.findFirst({
      where: { projectId },
      orderBy: { weekNumber: 'desc' },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true
          }
        }
      }
    });

    if (!currentCycle) {
      successResponse(res, null, 'No cycle records found for this project');
      return;
    }

    // Enrich with task details
    const [plannedTaskDetails, completedTaskDetails] = await Promise.all([
      prisma.task.findMany({
        where: {
          id: { in: currentCycle.plannedTasks as string[] }
        },
        select: {
          id: true,
          title: true,
          estimatedHours: true,
          status: true,
          module: {
            select: {
              name: true
            }
          }
        }
      }),
      prisma.task.findMany({
        where: {
          id: { in: currentCycle.completedTasks as string[] }
        },
        select: {
          id: true,
          title: true,
          actualHours: true,
          status: true,
          module: {
            select: {
              name: true
            }
          }
        }
      })
    ]);

    const enrichedCycle = {
      ...currentCycle,
      plannedTaskDetails,
      completedTaskDetails,
      completionRate: currentCycle.plannedTasks.length > 0
        ? (currentCycle.completedTasks.length / currentCycle.plannedTasks.length) * 100
        : 0,
      hoursVariance: currentCycle.totalActualHours - currentCycle.totalPlannedHours
    };

    logger.info('Current cycle retrieved', {
      projectId,
      weekNumber: currentCycle.weekNumber
    });

    successResponse(res, enrichedCycle, 'Current cycle retrieved successfully');
  } catch (error) {
    logger.error('Error retrieving current cycle:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve current cycle');
  }
});

// POST /api/projects/:projectId/cycles - Create cycle record
router.post('/projects/:projectId/cycles',
  validateUuid('projectId'),
  validate(createCycleRecordSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { projectId } = req.params;
      const cycleData: CreateCycleRecordDto = req.body;

      // Ensure projectId matches
      if (cycleData.projectId !== projectId) {
        errorResponse(res, 'VALIDATION_ERROR', 'Project ID in URL does not match body', undefined, 400);
        return;
      }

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

      // Check if cycle record already exists for this week
      const existingCycle = await prisma.cycleRecord.findUnique({
        where: {
          projectId_weekNumber: {
            projectId,
            weekNumber: cycleData.weekNumber
          }
        }
      });

      if (existingCycle) {
        conflictResponse(res, `Cycle record for week ${cycleData.weekNumber} already exists`);
        return;
      }

      // Validate planned tasks exist and belong to this project
      if (cycleData.plannedTasks && cycleData.plannedTasks.length > 0) {
        const validTasks = await prisma.task.findMany({
          where: {
            id: { in: cycleData.plannedTasks },
            module: {
              projectId
            }
          }
        });

        if (validTasks.length !== cycleData.plannedTasks.length) {
          errorResponse(res, 'VALIDATION_ERROR', 'Some planned tasks are invalid or do not belong to this project', undefined, 400);
          return;
        }

        // Calculate total planned hours if not provided
        if (!cycleData.totalPlannedHours) {
          const totalHours = validTasks.reduce((sum, task) => sum + (task.estimatedHours || 0), 0);
          cycleData.totalPlannedHours = totalHours;
        }
      }

      const cycle = await prisma.cycleRecord.create({
        data: cycleData,
        include: {
          project: {
            select: {
              id: true,
              name: true,
              status: true
            }
          }
        }
      });

      logger.info('Cycle record created', {
        cycleId: cycle.id,
        projectId,
        weekNumber: cycle.weekNumber,
        plannedTasksCount: cycle.plannedTasks.length
      });

      successResponse(res, cycle, 'Cycle record created successfully', 201);
    } catch (error) {
      logger.error('Error creating cycle record:', error);
      errorResponse(res, 'INTERNAL_ERROR', 'Failed to create cycle record');
    }
  }
);

// GET /api/cycles/:id - Get cycle record by ID
router.get('/:id', validateUuid('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const cycle = await prisma.cycleRecord.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true
          }
        }
      }
    });

    if (!cycle) {
      notFoundResponse(res, 'Cycle record');
      return;
    }

    // Enrich with task details
    const [plannedTaskDetails, completedTaskDetails] = await Promise.all([
      prisma.task.findMany({
        where: {
          id: { in: cycle.plannedTasks as string[] }
        },
        select: {
          id: true,
          title: true,
          estimatedHours: true,
          status: true,
          module: {
            select: {
              name: true
            }
          }
        }
      }),
      prisma.task.findMany({
        where: {
          id: { in: cycle.completedTasks as string[] }
        },
        select: {
          id: true,
          title: true,
          actualHours: true,
          status: true,
          module: {
            select: {
              name: true
            }
          }
        }
      })
    ]);

    const enrichedCycle = {
      ...cycle,
      plannedTaskDetails,
      completedTaskDetails,
      completionRate: cycle.plannedTasks.length > 0
        ? (cycle.completedTasks.length / cycle.plannedTasks.length) * 100
        : 0,
      hoursVariance: cycle.totalActualHours - cycle.totalPlannedHours
    };

    logger.info('Cycle record retrieved', {
      cycleId: id,
      weekNumber: cycle.weekNumber
    });

    successResponse(res, enrichedCycle, 'Cycle record retrieved successfully');
  } catch (error) {
    logger.error('Error retrieving cycle record:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve cycle record');
  }
});

// PUT /api/cycles/:id/complete - Complete cycle acceptance
router.put('/:id/complete',
  validateUuid('id'),
  validate(updateCycleRecordSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const updateData: UpdateCycleRecordDto = req.body;

      const existingCycle = await prisma.cycleRecord.findUnique({
        where: { id },
        include: {
          project: true
        }
      });

      if (!existingCycle) {
        notFoundResponse(res, 'Cycle record');
        return;
      }

      // Check if project is not deleted
      if (existingCycle.project.deletedAt) {
        errorResponse(res, 'INVALID_OPERATION', 'Cannot update cycle of deleted project', undefined, 400);
        return;
      }

      // Validate completed tasks if provided
      if (updateData.completedTasks) {
        const validTasks = await prisma.task.findMany({
          where: {
            id: { in: updateData.completedTasks },
            module: {
              projectId: existingCycle.projectId
            }
          }
        });

        if (validTasks.length !== updateData.completedTasks.length) {
          errorResponse(res, 'VALIDATION_ERROR', 'Some completed tasks are invalid or do not belong to this project', undefined, 400);
          return;
        }

        // Calculate total actual hours if not provided
        if (!updateData.totalActualHours) {
          const totalHours = validTasks.reduce((sum, task) => sum + (task.actualHours || 0), 0);
          updateData.totalActualHours = totalHours;
        }
      }

      const cycle = await prisma.cycleRecord.update({
        where: { id },
        data: updateData,
        include: {
          project: {
            select: {
              id: true,
              name: true,
              status: true
            }
          }
        }
      });

      logger.info('Cycle record completed', {
        cycleId: id,
        completedTasksCount: cycle.completedTasks.length,
        totalActualHours: cycle.totalActualHours
      });

      successResponse(res, cycle, 'Cycle record updated successfully');
    } catch (error) {
      logger.error('Error completing cycle record:', error);
      errorResponse(res, 'INTERNAL_ERROR', 'Failed to complete cycle record');
    }
  }
);

// DELETE /api/cycles/:id - Delete cycle record
router.delete('/:id', validateUuid('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const existingCycle = await prisma.cycleRecord.findUnique({
      where: { id },
      include: {
        project: true
      }
    });

    if (!existingCycle) {
      notFoundResponse(res, 'Cycle record');
      return;
    }

    // Check if project is not deleted
    if (existingCycle.project.deletedAt) {
      errorResponse(res, 'INVALID_OPERATION', 'Cannot delete cycle of deleted project', undefined, 400);
      return;
    }

    await prisma.cycleRecord.delete({
      where: { id }
    });

    logger.info('Cycle record deleted', {
      cycleId: id,
      weekNumber: existingCycle.weekNumber
    });

    successResponse(res, null, 'Cycle record deleted successfully');
  } catch (error) {
    logger.error('Error deleting cycle record:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to delete cycle record');
  }
});

export { router as cyclesRouter };