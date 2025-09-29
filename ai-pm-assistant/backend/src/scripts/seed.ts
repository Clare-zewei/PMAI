import { PrismaClient } from '@prisma/client';
import { ProjectType, ProjectStatus, ModuleStatus, TaskStatus } from '../types/index.js';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('🌱 Starting database seeding...');

  try {
    // Clear existing data
    console.log('🧹 Cleaning existing data...');
    await prisma.cycleRecord.deleteMany({});
    await prisma.task.deleteMany({});
    await prisma.module.deleteMany({});
    await prisma.project.deleteMany({});

    // Create sample projects
    console.log('📝 Creating sample projects...');

    const project1 = await prisma.project.create({
      data: {
        name: 'E-commerce Platform',
        description: 'A comprehensive e-commerce platform with modern architecture',
        type: ProjectType.INNOVATION,
        estimatedWeeks: 16,
        teamSize: 8,
        status: ProjectStatus.ACTIVE
      }
    });

    const project2 = await prisma.project.create({
      data: {
        name: 'Legacy System Upgrade',
        description: 'Upgrading legacy inventory management system to modern tech stack',
        type: ProjectType.MAINTENANCE,
        estimatedWeeks: 12,
        teamSize: 5,
        status: ProjectStatus.PLANNING
      }
    });

    console.log(`✅ Created projects: ${project1.name}, ${project2.name}`);

    // Create modules for project 1
    console.log('📦 Creating modules for E-commerce Platform...');

    const modules1 = await Promise.all([
      prisma.module.create({
        data: {
          projectId: project1.id,
          name: 'User Authentication',
          description: 'User registration, login, and authentication system',
          order: 0,
          status: ModuleStatus.COMPLETED
        }
      }),
      prisma.module.create({
        data: {
          projectId: project1.id,
          name: 'Product Catalog',
          description: 'Product management and catalog display',
          order: 1,
          status: ModuleStatus.IN_PROGRESS
        }
      }),
      prisma.module.create({
        data: {
          projectId: project1.id,
          name: 'Shopping Cart',
          description: 'Shopping cart and checkout functionality',
          order: 2,
          status: ModuleStatus.PENDING
        }
      }),
      prisma.module.create({
        data: {
          projectId: project1.id,
          name: 'Payment Integration',
          description: 'Payment gateway integration and processing',
          order: 3,
          status: ModuleStatus.PENDING
        }
      })
    ]);

    // Create modules for project 2
    console.log('📦 Creating modules for Legacy System Upgrade...');

    const modules2 = await Promise.all([
      prisma.module.create({
        data: {
          projectId: project2.id,
          name: 'Database Migration',
          description: 'Migrate from legacy database to PostgreSQL',
          order: 0,
          status: ModuleStatus.PENDING
        }
      }),
      prisma.module.create({
        data: {
          projectId: project2.id,
          name: 'API Development',
          description: 'Develop RESTful APIs to replace legacy interfaces',
          order: 1,
          status: ModuleStatus.PENDING
        }
      }),
      prisma.module.create({
        data: {
          projectId: project2.id,
          name: 'Frontend Modernization',
          description: 'Replace legacy UI with modern React application',
          order: 2,
          status: ModuleStatus.PENDING
        }
      })
    ]);

    console.log(`✅ Created ${modules1.length + modules2.length} modules`);

    // Create tasks for modules
    console.log('📋 Creating tasks...');

    // Tasks for User Authentication module
    const authTasks = await Promise.all([
      prisma.task.create({
        data: {
          moduleId: modules1[0].id,
          title: 'Design user database schema',
          description: 'Create user table with proper indexes and constraints',
          estimatedHours: 8,
          actualHours: 6,
          weekNumber: 1,
          status: TaskStatus.COMPLETED,
          assignedTo: 'developer1@example.com',
          dependencies: []
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules1[0].id,
          title: 'Implement user registration API',
          description: 'Create API endpoint for user registration with validation',
          estimatedHours: 16,
          actualHours: 18,
          weekNumber: 1,
          status: TaskStatus.COMPLETED,
          assignedTo: 'developer1@example.com',
          dependencies: []
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules1[0].id,
          title: 'Implement login functionality',
          description: 'Create login API with JWT token generation',
          estimatedHours: 12,
          actualHours: 10,
          weekNumber: 2,
          status: TaskStatus.COMPLETED,
          assignedTo: 'developer2@example.com',
          dependencies: []
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules1[0].id,
          title: 'Add password reset feature',
          description: 'Implement password reset via email',
          estimatedHours: 10,
          actualHours: 12,
          weekNumber: 2,
          status: TaskStatus.COMPLETED,
          assignedTo: 'developer1@example.com',
          dependencies: []
        }
      })
    ]);

    // Tasks for Product Catalog module
    const catalogTasks = await Promise.all([
      prisma.task.create({
        data: {
          moduleId: modules1[1].id,
          title: 'Design product data model',
          description: 'Create product, category, and inventory tables',
          estimatedHours: 12,
          actualHours: null,
          weekNumber: 3,
          status: TaskStatus.IN_PROGRESS,
          assignedTo: 'developer3@example.com',
          dependencies: []
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules1[1].id,
          title: 'Implement product CRUD APIs',
          description: 'Create, read, update, delete APIs for products',
          estimatedHours: 20,
          actualHours: null,
          weekNumber: 4,
          status: TaskStatus.PLANNED,
          assignedTo: 'developer3@example.com',
          dependencies: []
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules1[1].id,
          title: 'Build product search functionality',
          description: 'Implement product search with filters',
          estimatedHours: 16,
          actualHours: null,
          weekNumber: 5,
          status: TaskStatus.PLANNED,
          assignedTo: 'developer4@example.com',
          dependencies: []
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules1[1].id,
          title: 'Create product image management',
          description: 'Image upload and management system',
          estimatedHours: 14,
          actualHours: null,
          weekNumber: 5,
          status: TaskStatus.PLANNED,
          assignedTo: 'developer5@example.com',
          dependencies: []
        }
      })
    ]);

    // Tasks for Shopping Cart module
    const cartTasks = await Promise.all([
      prisma.task.create({
        data: {
          moduleId: modules1[2].id,
          title: 'Design cart data structure',
          description: 'Design database schema for shopping cart',
          estimatedHours: 6,
          actualHours: null,
          weekNumber: 6,
          status: TaskStatus.PLANNED,
          assignedTo: 'developer2@example.com',
          dependencies: [catalogTasks[0].id] // Depends on product data model
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules1[2].id,
          title: 'Implement cart operations',
          description: 'Add, remove, update cart items',
          estimatedHours: 18,
          actualHours: null,
          weekNumber: 7,
          status: TaskStatus.PLANNED,
          assignedTo: 'developer2@example.com',
          dependencies: []
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules1[2].id,
          title: 'Build checkout process',
          description: 'Order creation and validation',
          estimatedHours: 24,
          actualHours: null,
          weekNumber: 8,
          status: TaskStatus.PLANNED,
          assignedTo: 'developer6@example.com',
          dependencies: []
        }
      })
    ]);

    // Tasks for Payment Integration module
    const paymentTasks = await Promise.all([
      prisma.task.create({
        data: {
          moduleId: modules1[3].id,
          title: 'Research payment gateways',
          description: 'Evaluate Stripe, PayPal, and other options',
          estimatedHours: 8,
          actualHours: null,
          weekNumber: 9,
          status: TaskStatus.PLANNED,
          assignedTo: 'developer7@example.com',
          dependencies: []
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules1[3].id,
          title: 'Integrate Stripe payment',
          description: 'Implement Stripe payment processing',
          estimatedHours: 20,
          actualHours: null,
          weekNumber: 10,
          status: TaskStatus.PLANNED,
          assignedTo: 'developer7@example.com',
          dependencies: [cartTasks[2].id] // Depends on checkout process
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules1[3].id,
          title: 'Add payment security',
          description: 'Implement payment security measures',
          estimatedHours: 16,
          actualHours: null,
          weekNumber: 11,
          status: TaskStatus.PLANNED,
          assignedTo: 'developer8@example.com',
          dependencies: []
        }
      })
    ]);

    // Tasks for Legacy project modules
    const legacyTasks = await Promise.all([
      // Database Migration tasks
      prisma.task.create({
        data: {
          moduleId: modules2[0].id,
          title: 'Analyze legacy database schema',
          description: 'Document current database structure',
          estimatedHours: 16,
          actualHours: null,
          weekNumber: 1,
          status: TaskStatus.PLANNED,
          assignedTo: 'analyst@example.com',
          dependencies: []
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules2[0].id,
          title: 'Design new PostgreSQL schema',
          description: 'Create optimized database design',
          estimatedHours: 20,
          actualHours: null,
          weekNumber: 2,
          status: TaskStatus.PLANNED,
          assignedTo: 'architect@example.com',
          dependencies: []
        }
      }),
      // API Development tasks
      prisma.task.create({
        data: {
          moduleId: modules2[1].id,
          title: 'Design REST API specification',
          description: 'Create OpenAPI specification',
          estimatedHours: 12,
          actualHours: null,
          weekNumber: 3,
          status: TaskStatus.PLANNED,
          assignedTo: 'architect@example.com',
          dependencies: []
        }
      }),
      prisma.task.create({
        data: {
          moduleId: modules2[1].id,
          title: 'Implement inventory APIs',
          description: 'Create CRUD APIs for inventory management',
          estimatedHours: 32,
          actualHours: null,
          weekNumber: 4,
          status: TaskStatus.PLANNED,
          assignedTo: 'backend-dev@example.com',
          dependencies: []
        }
      }),
      // Frontend Modernization tasks
      prisma.task.create({
        data: {
          moduleId: modules2[2].id,
          title: 'Create React application setup',
          description: 'Initialize React app with TypeScript',
          estimatedHours: 8,
          actualHours: null,
          weekNumber: 5,
          status: TaskStatus.PLANNED,
          assignedTo: 'frontend-dev@example.com',
          dependencies: []
        }
      })
    ]);

    const totalTasks = authTasks.length + catalogTasks.length + cartTasks.length + paymentTasks.length + legacyTasks.length;
    console.log(`✅ Created ${totalTasks} tasks with dependencies`);

    // Create sample cycle records
    console.log('🔄 Creating cycle records...');

    const cycle1 = await prisma.cycleRecord.create({
      data: {
        projectId: project1.id,
        weekNumber: 1,
        plannedTasks: [authTasks[0].id, authTasks[1].id],
        completedTasks: [authTasks[0].id, authTasks[1].id],
        totalPlannedHours: 24,
        totalActualHours: 24
      }
    });

    const cycle2 = await prisma.cycleRecord.create({
      data: {
        projectId: project1.id,
        weekNumber: 2,
        plannedTasks: [authTasks[2].id, authTasks[3].id],
        completedTasks: [authTasks[2].id, authTasks[3].id],
        totalPlannedHours: 22,
        totalActualHours: 22
      }
    });

    const cycle3 = await prisma.cycleRecord.create({
      data: {
        projectId: project1.id,
        weekNumber: 3,
        plannedTasks: [catalogTasks[0].id],
        completedTasks: [],
        totalPlannedHours: 12,
        totalActualHours: 0
      }
    });

    console.log(`✅ Created 3 cycle records`);

    // Summary
    console.log('\n📊 Seeding Summary:');
    console.log(`   • Projects: 2`);
    console.log(`   • Modules: ${modules1.length + modules2.length}`);
    console.log(`   • Tasks: ${totalTasks}`);
    console.log(`   • Cycle Records: 3`);
    console.log(`   • Task Dependencies: Multiple`);
    console.log('\n🎉 Database seeded successfully!');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main()
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

export { main as seedDatabase };