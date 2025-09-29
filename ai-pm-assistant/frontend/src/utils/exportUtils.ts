import { ParsedProject, ProjectFormData } from '../types/project';

export type ExportFormat = 'json' | 'csv' | 'markdown' | 'xlsx';

export interface ExportOptions {
  format: ExportFormat;
  includeMetadata?: boolean;
  includeFormData?: boolean;
  groupByModule?: boolean;
  includeTimeline?: boolean;
}

// Generate JSON export
export const exportToJSON = (
  project: ParsedProject,
  formData?: ProjectFormData,
  options: Partial<ExportOptions> = {}
): string => {
  const exportData: any = {
    project: {
      suggestedWeeks: project.suggestedWeeks,
      modules: project.modules,
      summary: project.summary
    },
    exportTimestamp: new Date().toISOString(),
    exportFormat: 'json'
  };

  if (options.includeFormData && formData) {
    exportData.formData = formData;
  }

  if (options.includeMetadata) {
    exportData.metadata = {
      exportedBy: 'AI PM Assistant',
      version: '1.0.0',
      totalModules: project.summary.totalModules,
      totalTasks: project.summary.totalTasks,
      totalHours: project.summary.totalHours
    };
  }

  return JSON.stringify(exportData, null, 2);
};

// Generate CSV export
export const exportToCSV = (
  project: ParsedProject,
  options: Partial<ExportOptions> = {}
): string => {
  const headers = [
    'Module Order',
    'Module Name',
    'Module Description',
    'Task Title',
    'Task Description',
    'Estimated Hours',
    'Week Number',
    'Dependencies'
  ];

  const rows: string[][] = [headers];

  project.modules
    .sort((a, b) => a.order - b.order)
    .forEach(module => {
      if (module.tasks.length === 0) {
        rows.push([
          module.order.toString(),
          module.name,
          module.description,
          '',
          '',
          '',
          '',
          ''
        ]);
      } else {
        module.tasks.forEach(task => {
          rows.push([
            module.order.toString(),
            module.name,
            module.description,
            task.title,
            task.description,
            task.estimatedHours.toString(),
            task.weekNumber.toString(),
            task.dependencies.join('; ')
          ]);
        });
      }
    });

  return rows.map(row =>
    row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(',')
  ).join('\n');
};

// Generate Markdown export
export const exportToMarkdown = (
  project: ParsedProject,
  formData?: ProjectFormData,
  options: Partial<ExportOptions> = {}
): string => {
  let markdown = '';

  // Header
  markdown += '# Project Plan\n\n';

  if (options.includeFormData && formData) {
    markdown += '## Project Information\n\n';
    markdown += `- **Type**: ${formData.projectType === 'innovation' ? 'Innovation Project' : 'Maintenance Project'}\n`;
    markdown += `- **Team Size**: ${formData.teamSize} ${formData.teamSize === 1 ? 'person' : 'people'}\n`;
    markdown += `- **Estimated Duration**: ${formData.estimatedWeeks || project.suggestedWeeks} weeks\n`;
    markdown += `- **Description**: ${formData.description}\n\n`;
  }

  // Summary
  markdown += '## Project Summary\n\n';
  markdown += `- **Total Modules**: ${project.summary.totalModules}\n`;
  markdown += `- **Total Tasks**: ${project.summary.totalTasks}\n`;
  markdown += `- **Total Hours**: ${project.summary.totalHours}h (${Math.ceil(project.summary.totalHours / 8)} days)\n`;
  markdown += `- **Suggested Duration**: ${project.suggestedWeeks} weeks\n\n`;

  // Critical Path
  if (project.summary.criticalPath && project.summary.criticalPath.length > 0) {
    markdown += '## Critical Path\n\n';
    project.summary.criticalPath.forEach((task, index) => {
      markdown += `${index + 1}. ${task}\n`;
    });
    markdown += '\n';
  }

  // Modules and Tasks
  markdown += '## Modules and Tasks\n\n';

  project.modules
    .sort((a, b) => a.order - b.order)
    .forEach(module => {
      markdown += `### ${module.order}. ${module.name}\n\n`;
      markdown += `${module.description}\n\n`;

      if (module.tasks.length > 0) {
        module.tasks.forEach((task, index) => {
          markdown += `#### ${module.order}.${index + 1} ${task.title}\n\n`;
          markdown += `${task.description}\n\n`;
          markdown += `- **Duration**: ${task.estimatedHours}h (${Math.ceil(task.estimatedHours / 8)} days)\n`;
          markdown += `- **Week**: ${task.weekNumber}\n`;
          markdown += `- **Dependencies**: ${task.dependencies.length > 0 ? task.dependencies.join(', ') : 'None'}\n\n`;
        });
      } else {
        markdown += '*No tasks defined for this module.*\n\n';
      }
    });

  // Timeline
  if (options.includeTimeline) {
    markdown += '## Timeline\n\n';

    const weeklyTasks: { [week: number]: { module: string; tasks: string[] } } = {};

    project.modules.forEach(module => {
      module.tasks.forEach(task => {
        if (!weeklyTasks[task.weekNumber]) {
          weeklyTasks[task.weekNumber] = { module: module.name, tasks: [] };
        }
        weeklyTasks[task.weekNumber].tasks.push(`${task.title} (${task.estimatedHours}h)`);
      });
    });

    Object.keys(weeklyTasks)
      .map(Number)
      .sort((a, b) => a - b)
      .forEach(week => {
        markdown += `### Week ${week}\n\n`;
        weeklyTasks[week].tasks.forEach(task => {
          markdown += `- ${task}\n`;
        });
        markdown += '\n';
      });
  }

  // Footer
  if (options.includeMetadata) {
    markdown += '---\n\n';
    markdown += `*Generated by AI PM Assistant on ${new Date().toLocaleDateString()}*\n`;
  }

  return markdown;
};

// Download file helper
export const downloadFile = (content: string, filename: string, contentType: string): void => {
  const blob = new Blob([content], { type: contentType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};

// Generate filename with timestamp
export const generateFilename = (
  baseName: string,
  format: ExportFormat,
  includeTimestamp: boolean = true
): string => {
  const sanitizedName = baseName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  const timestamp = includeTimestamp
    ? `_${new Date().toISOString().slice(0, 19).replace(/[:-]/g, '')}`
    : '';

  return `${sanitizedName}${timestamp}.${format}`;
};

// Main export function
export const exportProject = async (
  project: ParsedProject,
  format: ExportFormat,
  formData?: ProjectFormData,
  options: Partial<ExportOptions> = {}
): Promise<void> => {
  let content: string;
  let contentType: string;
  let filename: string;

  const projectName = formData?.description.split(' ').slice(0, 3).join('_') || 'project_plan';

  switch (format) {
    case 'json':
      content = exportToJSON(project, formData, options);
      contentType = 'application/json';
      filename = generateFilename(projectName, 'json');
      break;

    case 'csv':
      content = exportToCSV(project, options);
      contentType = 'text/csv';
      filename = generateFilename(projectName, 'csv');
      break;

    case 'markdown':
      content = exportToMarkdown(project, formData, options);
      contentType = 'text/markdown';
      filename = generateFilename(projectName, 'md');
      break;

    default:
      throw new Error(`Unsupported export format: ${format}`);
  }

  downloadFile(content, filename, contentType);
};