import { ParsedProject, GanttTask, GraphNode, GraphEdge } from '../types/project';

// Module colors for consistent theming
const MODULE_COLORS = [
  '#3B82F6', // Blue
  '#10B981', // Green
  '#F59E0B', // Yellow
  '#EF4444', // Red
  '#8B5CF6', // Purple
  '#F97316', // Orange
  '#06B6D4', // Cyan
  '#84CC16', // Lime
];

// Convert project data to Gantt chart format
export const transformToGanttData = (project: ParsedProject): GanttTask[] => {
  const tasks: GanttTask[] = [];
  const startDate = new Date(); // Use today as project start date

  project.modules
    .sort((a, b) => a.order - b.order)
    .forEach((module, moduleIndex) => {
      const moduleColor = MODULE_COLORS[moduleIndex % MODULE_COLORS.length];

      module.tasks.forEach((task, taskIndex) => {
        // Calculate task start and end dates based on week number
        const taskStartDate = new Date(startDate);
        taskStartDate.setDate(startDate.getDate() + (task.weekNumber - 1) * 7);

        const taskEndDate = new Date(taskStartDate);
        const daysForTask = Math.ceil(task.estimatedHours / 8); // 8 hours per day
        taskEndDate.setDate(taskStartDate.getDate() + daysForTask - 1);

        const ganttTask: GanttTask = {
          id: `module-${moduleIndex}-task-${taskIndex}`,
          name: task.title,
          start: taskStartDate,
          end: taskEndDate,
          progress: 0, // Default to 0% progress
          dependencies: task.dependencies.map(dep =>
            // Try to find dependency task ID
            findTaskIdByName(project, dep) || dep
          ),
          project: module.name,
          type: 'task',
          moduleIndex,
          taskIndex,
          styles: {
            backgroundColor: moduleColor,
            backgroundSelectedColor: adjustColor(moduleColor, -20),
            progressColor: adjustColor(moduleColor, 20),
            progressSelectedColor: adjustColor(moduleColor, 40),
          }
        };

        tasks.push(ganttTask);
      });
    });

  return tasks;
};

// Convert project data to dependency graph format
export const transformToGraphData = (project: ParsedProject): { nodes: GraphNode[], edges: GraphEdge[] } => {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const nodeMap = new Map<string, GraphNode>();

  // Create nodes
  project.modules
    .sort((a, b) => a.order - b.order)
    .forEach((module, moduleIndex) => {
      module.tasks.forEach((task, taskIndex) => {
        const nodeId = `module-${moduleIndex}-task-${taskIndex}`;

        const node: GraphNode = {
          id: nodeId,
          type: 'taskNode',
          position: { x: 0, y: 0 }, // Will be calculated by layout algorithm
          data: {
            label: task.title,
            hours: task.estimatedHours,
            week: task.weekNumber,
            status: 'planned', // Default status
            module: module.name,
            moduleIndex,
            taskIndex,
          }
        };

        nodes.push(node);
        nodeMap.set(task.title, node);
        nodeMap.set(nodeId, node);
      });
    });

  // Create edges based on dependencies
  project.modules.forEach((module, moduleIndex) => {
    module.tasks.forEach((task, taskIndex) => {
      const sourceNodeId = `module-${moduleIndex}-task-${taskIndex}`;

      task.dependencies.forEach(depName => {
        // Find target node by dependency name
        const targetNode = findNodeByTaskName(nodes, depName);
        if (targetNode) {
          const edge: GraphEdge = {
            id: `edge-${targetNode.id}-${sourceNodeId}`,
            source: targetNode.id,
            target: sourceNodeId,
            type: 'smoothstep',
            animated: false,
            style: {
              stroke: '#6B7280',
              strokeWidth: 2,
            }
          };
          edges.push(edge);
        }
      });
    });
  });

  return { nodes, edges };
};

// Helper function to find task ID by task name
const findTaskIdByName = (project: ParsedProject, taskName: string): string | null => {
  for (let moduleIndex = 0; moduleIndex < project.modules.length; moduleIndex++) {
    const module = project.modules[moduleIndex];
    for (let taskIndex = 0; taskIndex < module.tasks.length; taskIndex++) {
      const task = module.tasks[taskIndex];
      if (task.title === taskName) {
        return `module-${moduleIndex}-task-${taskIndex}`;
      }
    }
  }
  return null;
};

// Helper function to find node by task name
const findNodeByTaskName = (nodes: GraphNode[], taskName: string): GraphNode | null => {
  return nodes.find(node => node.data.label === taskName) || null;
};

// Helper function to adjust color brightness
const adjustColor = (color: string, amount: number): string => {
  const usePound = color[0] === '#';
  const col = usePound ? color.slice(1) : color;

  const num = parseInt(col, 16);
  let r = (num >> 16) + amount;
  let g = (num >> 8 & 0x00FF) + amount;
  let b = (num & 0x0000FF) + amount;

  r = r > 255 ? 255 : r < 0 ? 0 : r;
  g = g > 255 ? 255 : g < 0 ? 0 : g;
  b = b > 255 ? 255 : b < 0 ? 0 : b;

  return (usePound ? '#' : '') + (r << 16 | g << 8 | b).toString(16).padStart(6, '0');
};

// Calculate critical path
export const calculateCriticalPath = (project: ParsedProject): string[] => {
  // This is a simplified critical path calculation
  // In a real implementation, you'd use a more sophisticated algorithm
  const allTasks: Array<{name: string, hours: number, dependencies: string[]}> = [];

  project.modules.forEach(module => {
    module.tasks.forEach(task => {
      allTasks.push({
        name: task.title,
        hours: task.estimatedHours,
        dependencies: task.dependencies
      });
    });
  });

  // For now, return the existing critical path from summary
  return project.summary.criticalPath || [];
};

// Get module color by index
export const getModuleColor = (moduleIndex: number): string => {
  return MODULE_COLORS[moduleIndex % MODULE_COLORS.length];
};