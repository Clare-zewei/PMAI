import { Router, Request, Response } from 'express';
import { prisma } from '../services/prisma.js';
import { claudeProjectParser } from '../services/claudeProjectParser.js';
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  conflictResponse
} from '../utils/apiResponse.js';
import { validate, validateUuid, validateRequest } from '../middleware/validation.js';
import {
  createProjectSchema,
  updateProjectSchema,
  projectQuerySchema
} from '../validation/schemas.js';
import {
  CreateProjectDto,
  UpdateProjectDto,
  Project,
  ProjectStatus
} from '../types/index.js';
import { logger } from '../utils/logger.js';
import Joi from 'joi';

const router = Router();

// GET /api/projects - Get all projects with filtering
router.get('/', validate(projectQuerySchema, 'query'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { page, limit, sortBy, sortOrder, status, type, search } = req.query as any;

    const where: any = {
      deletedAt: null // Only active projects
    };

    if (status) {
      where.status = status;
    }

    if (type) {
      where.type = type;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          modules: {
            include: {
              tasks: true
            }
          },
          _count: {
            select: {
              modules: true,
              cycleRecords: true
            }
          }
        }
      }),
      prisma.project.count({ where })
    ]);

    const response = {
      projects,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };

    logger.info('Projects retrieved', {
      count: projects.length,
      total,
      filters: { status, type, search }
    });

    successResponse(res, response, 'Projects retrieved successfully');
  } catch (error) {
    logger.error('Error retrieving projects:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve projects');
  }
});

// POST /api/projects - Create new project
router.post('/', validate(createProjectSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const projectData: CreateProjectDto = req.body;

    // Check if project name already exists
    const existingProject = await prisma.project.findFirst({
      where: {
        name: projectData.name,
        deletedAt: null
      }
    });

    if (existingProject) {
      conflictResponse(res, 'Project with this name already exists');
      return;
    }

    const project = await prisma.project.create({
      data: projectData,
      include: {
        modules: true,
        cycleRecords: true
      }
    });

    logger.info('Project created', {
      projectId: project.id,
      name: project.name,
      type: project.type
    });

    successResponse(res, project, 'Project created successfully', 201);
  } catch (error) {
    logger.error('Error creating project:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to create project');
  }
});

// GET /api/projects/:id - Get project by ID with full details
router.get('/:id', validateUuid('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findFirst({
      where: {
        id,
        deletedAt: null
      },
      include: {
        modules: {
          include: {
            tasks: {
              orderBy: { createdAt: 'asc' }
            }
          },
          orderBy: { order: 'asc' }
        },
        cycleRecords: {
          orderBy: { weekNumber: 'asc' }
        }
      }
    });

    if (!project) {
      notFoundResponse(res, 'Project');
      return;
    }

    logger.info('Project retrieved', {
      projectId: project.id,
      modulesCount: project.modules.length,
      totalTasks: project.modules.reduce((acc, module) => acc + module.tasks.length, 0)
    });

    successResponse(res, project, 'Project retrieved successfully');
  } catch (error) {
    logger.error('Error retrieving project:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve project');
  }
});

// PUT /api/projects/:id - Update project
router.put('/:id',
  validateUuid('id'),
  validate(updateProjectSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const updateData: UpdateProjectDto = req.body;

      // Check if project exists and is not deleted
      const existingProject = await prisma.project.findFirst({
        where: {
          id,
          deletedAt: null
        }
      });

      if (!existingProject) {
        notFoundResponse(res, 'Project');
        return;
      }

      // If updating name, check for duplicates
      if (updateData.name && updateData.name !== existingProject.name) {
        const nameExists = await prisma.project.findFirst({
          where: {
            name: updateData.name,
            deletedAt: null,
            id: { not: id }
          }
        });

        if (nameExists) {
          conflictResponse(res, 'Project with this name already exists');
          return;
        }
      }

      const project = await prisma.project.update({
        where: { id },
        data: updateData,
        include: {
          modules: {
            include: {
              tasks: true
            }
          },
          cycleRecords: true
        }
      });

      logger.info('Project updated', {
        projectId: project.id,
        updatedFields: Object.keys(updateData)
      });

      successResponse(res, project, 'Project updated successfully');
    } catch (error) {
      logger.error('Error updating project:', error);
      errorResponse(res, 'INTERNAL_ERROR', 'Failed to update project');
    }
  }
);

// DELETE /api/projects/:id - Soft delete project
router.delete('/:id', validateUuid('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const existingProject = await prisma.project.findFirst({
      where: {
        id,
        deletedAt: null
      }
    });

    if (!existingProject) {
      notFoundResponse(res, 'Project');
      return;
    }

    // Soft delete the project
    await prisma.project.update({
      where: { id },
      data: {
        deletedAt: new Date()
      }
    });

    logger.info('Project deleted', {
      projectId: id,
      name: existingProject.name
    });

    successResponse(res, null, 'Project deleted successfully');
  } catch (error) {
    logger.error('Error deleting project:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to delete project');
  }
});

// GET /api/projects/:id/export - Export project data
router.get('/:id/export', validateUuid('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findFirst({
      where: {
        id,
        deletedAt: null
      },
      include: {
        modules: {
          include: {
            tasks: true
          }
        },
        cycleRecords: true
      }
    });

    if (!project) {
      notFoundResponse(res, 'Project');
      return;
    }

    // Calculate statistics
    const totalTasks = project.modules.reduce((acc, module) => acc + module.tasks.length, 0);
    const completedTasks = project.modules.reduce(
      (acc, module) => acc + module.tasks.filter(task => task.status === 'completed').length,
      0
    );
    const totalEstimatedHours = project.modules.reduce(
      (acc, module) => acc + module.tasks.reduce(
        (taskAcc, task) => taskAcc + (task.estimatedHours || 0),
        0
      ),
      0
    );
    const totalActualHours = project.modules.reduce(
      (acc, module) => acc + module.tasks.reduce(
        (taskAcc, task) => taskAcc + (task.actualHours || 0),
        0
      ),
      0
    );

    const exportData = {
      ...project,
      statistics: {
        totalModules: project.modules.length,
        totalTasks,
        completedTasks,
        taskCompletionRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
        totalEstimatedHours,
        totalActualHours,
        hoursVariance: totalActualHours - totalEstimatedHours,
        totalCycles: project.cycleRecords.length
      },
      exportedAt: new Date().toISOString()
    };

    logger.info('Project exported', {
      projectId: id,
      modulesCount: project.modules.length,
      tasksCount: totalTasks
    });

    successResponse(res, exportData, 'Project exported successfully');
  } catch (error) {
    logger.error('Error exporting project:', error);
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to export project');
  }
});

// === CLAUDE AI PROJECT PARSER ENDPOINTS ===

// Validation schema for project parsing
const parseProjectSchema = Joi.object({
  projectType: Joi.string().valid('innovation', 'maintenance').required(),
  description: Joi.string().min(50).max(2000).required(),
  teamSize: Joi.number().integer().min(1).max(20).required(),
  estimatedWeeks: Joi.number().integer().min(2).max(52).optional().allow(null)
});

/**
 * @route POST /api/projects/parse
 * @desc Parse project description into structured tasks using Claude AI
 * @access Public (for now)
 */
router.post('/parse', validateRequest(parseProjectSchema), async (req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();

  try {
    logger.info('Received project parsing request', {
      projectType: req.body.projectType,
      teamSize: req.body.teamSize,
      descriptionLength: req.body.description.length,
      estimatedWeeks: req.body.estimatedWeeks,
      clientIp: req.ip
    });

    const result = await claudeProjectParser.parseProject(req.body);

    // Log success metrics
    logger.info('Project parsing request completed', {
      success: result.success,
      processingTime: Date.now() - startTime,
      cached: result.metadata?.cached,
      similarityMatch: result.metadata?.similarityMatch,
      totalTasks: result.data?.summary?.totalTasks,
      totalModules: result.data?.modules?.length
    });

    if (result.success) {
      successResponse(res, {
        parsedProject: result.data,
        metadata: result.metadata
      }, 'Project parsed successfully');
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        fallback: result.fallback,
        timestamp: new Date().toISOString()
      });
    }

  } catch (error) {
    const processingTime = Date.now() - startTime;

    logger.error('Project parsing endpoint error', {
      error: (error as Error).message,
      processingTime,
      stack: (error as Error).stack
    });

    errorResponse(res, 'CLAUDE_API_ERROR', 'An unexpected error occurred while parsing the project');
  }
});

/**
 * @route GET /api/projects/parse/templates
 * @desc Get available project templates for fallback scenarios
 * @access Public
 */
router.get('/parse/templates', (req: Request, res: Response): void => {
  try {
    const templates = {
      basic_project_template: {
        name: 'Basic Project Template',
        description: 'A simple template for general projects',
        suggestedWeeks: 8,
        modules: [
          {
            name: 'Planning & Analysis',
            description: 'Project planning and requirements analysis',
            order: 1,
            tasks: [
              {
                title: 'Requirements Gathering',
                description: 'Collect and document project requirements',
                estimatedHours: 16,
                weekNumber: 1,
                dependencies: []
              },
              {
                title: 'Project Planning',
                description: 'Create detailed project plan and timeline',
                estimatedHours: 12,
                weekNumber: 1,
                dependencies: ['Requirements Gathering']
              }
            ]
          },
          {
            name: 'Implementation',
            description: 'Core development and implementation',
            order: 2,
            tasks: [
              {
                title: 'Core Development',
                description: 'Implement main project features',
                estimatedHours: 40,
                weekNumber: 2,
                dependencies: ['Project Planning']
              },
              {
                title: 'Testing & QA',
                description: 'Test implementation and ensure quality',
                estimatedHours: 24,
                weekNumber: 3,
                dependencies: ['Core Development']
              }
            ]
          },
          {
            name: 'Deployment & Completion',
            description: 'Final deployment and project closure',
            order: 3,
            tasks: [
              {
                title: 'Deployment',
                description: 'Deploy project to production environment',
                estimatedHours: 16,
                weekNumber: 4,
                dependencies: ['Testing & QA']
              },
              {
                title: 'Documentation',
                description: 'Create final project documentation',
                estimatedHours: 12,
                weekNumber: 4,
                dependencies: ['Deployment']
              }
            ]
          }
        ],
        summary: {
          totalModules: 3,
          totalTasks: 6,
          totalHours: 120,
          criticalPath: ['Requirements Gathering', 'Project Planning', 'Core Development', 'Testing & QA', 'Deployment', 'Documentation']
        }
      },
      innovation_template: {
        name: 'Innovation Project Template',
        description: 'Template for innovation and research projects',
        suggestedWeeks: 12,
        modules: [
          {
            name: 'Research & Discovery',
            description: 'Market research and technology exploration',
            order: 1,
            tasks: [
              {
                title: 'Market Research',
                description: 'Analyze market needs and competitive landscape',
                estimatedHours: 20,
                weekNumber: 1,
                dependencies: []
              },
              {
                title: 'Technology Research',
                description: 'Research and evaluate relevant technologies',
                estimatedHours: 24,
                weekNumber: 2,
                dependencies: ['Market Research']
              }
            ]
          },
          {
            name: 'Prototyping',
            description: 'Build and test initial prototypes',
            order: 2,
            tasks: [
              {
                title: 'Proof of Concept',
                description: 'Create initial proof of concept',
                estimatedHours: 32,
                weekNumber: 3,
                dependencies: ['Technology Research']
              },
              {
                title: 'User Testing',
                description: 'Test prototype with target users',
                estimatedHours: 16,
                weekNumber: 4,
                dependencies: ['Proof of Concept']
              }
            ]
          }
        ],
        summary: {
          totalModules: 2,
          totalTasks: 4,
          totalHours: 92,
          criticalPath: ['Market Research', 'Technology Research', 'Proof of Concept', 'User Testing']
        }
      },
      maintenance_template: {
        name: 'Maintenance Project Template',
        description: 'Template for system maintenance and upgrades',
        suggestedWeeks: 6,
        modules: [
          {
            name: 'Analysis & Planning',
            description: 'System analysis and maintenance planning',
            order: 1,
            tasks: [
              {
                title: 'System Assessment',
                description: 'Assess current system state and issues',
                estimatedHours: 16,
                weekNumber: 1,
                dependencies: []
              },
              {
                title: 'Impact Analysis',
                description: 'Analyze impact of proposed changes',
                estimatedHours: 12,
                weekNumber: 1,
                dependencies: ['System Assessment']
              }
            ]
          },
          {
            name: 'Implementation',
            description: 'Execute maintenance tasks and upgrades',
            order: 2,
            tasks: [
              {
                title: 'Maintenance Implementation',
                description: 'Implement required maintenance changes',
                estimatedHours: 32,
                weekNumber: 2,
                dependencies: ['Impact Analysis']
              },
              {
                title: 'Regression Testing',
                description: 'Test to ensure no existing functionality is broken',
                estimatedHours: 20,
                weekNumber: 3,
                dependencies: ['Maintenance Implementation']
              }
            ]
          }
        ],
        summary: {
          totalModules: 2,
          totalTasks: 4,
          totalHours: 80,
          criticalPath: ['System Assessment', 'Impact Analysis', 'Maintenance Implementation', 'Regression Testing']
        }
      }
    };

    successResponse(res, {
      templates,
      count: Object.keys(templates).length
    }, 'Project templates retrieved successfully');

  } catch (error) {
    logger.error('Error retrieving templates', { error: (error as Error).message });
    errorResponse(res, 'INTERNAL_ERROR', 'Failed to retrieve project templates');
  }
});

/**
 * @route GET /api/projects/parse/health
 * @desc Check Claude AI service health
 * @access Public
 */
router.get('/parse/health', async (req: Request, res: Response): Promise<void> => {
  try {
    // Simple health check with minimal Claude API call
    const testRequest = {
      projectType: 'innovation' as const,
      description: 'Health check test project for API validation and service monitoring',
      teamSize: 3,
      estimatedWeeks: 4
    };

    const startTime = Date.now();
    const result = await claudeProjectParser.parseProject(testRequest);
    const responseTime = Date.now() - startTime;

    successResponse(res, {
      status: result.success ? 'healthy' : 'degraded',
      responseTime,
      claudeModel: result.metadata?.aiModel,
      cached: result.metadata?.cached,
      lastCheck: new Date().toISOString()
    }, 'Claude AI service health check completed');

  } catch (error) {
    logger.error('Claude health check failed', { error: (error as Error).message });

    res.status(503).json({
      success: false,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Claude AI service is currently unavailable'
      },
      timestamp: new Date().toISOString()
    });
  }
});

export { router as projectsRouter };