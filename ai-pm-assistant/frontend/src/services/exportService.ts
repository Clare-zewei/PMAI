import { ParsedProject, ParsedTask, ParsedModule } from '../types/project';

export type ExportFormat = 'json' | 'csv' | 'teamturbo';

export interface ExportMetadata {
  version: string;
  exportedAt: string;
  totalTasks: number;
  totalHours: number;
  teamSize?: number;
}

export interface ExportedProject {
  project: {
    name: string;
    type: string;
    description: string;
    teamSize: number;
    estimatedWeeks: number;
    createdAt: string;
  };
  modules: Array<{
    name: string;
    order: number;
    description: string;
    tasks: Array<{
      title: string;
      estimatedHours: number;
      weekNumber: number;
      dependencies: string[];
      status?: string;
    }>;
  }>;
  metadata: ExportMetadata;
}

export interface TeamTurboFormat {
  version: string;
  project: {
    id: string;
    name: string;
    type: string;
    description?: string;
  };
  cycles: Array<{
    weekNumber: number;
    tasks: string[];
  }>;
  tasks: Array<{
    id: string;
    title: string;
    estimatedHours: number;
    suggestedCoins: number | null;
    moduleId: string;
    dependencies: string[];
  }>;
}

class ExportService {
  /**
   * Generate a standardized filename for export
   */
  generateFileName(projectName: string, format: ExportFormat): string {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0].replace(/-/g, '');
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '');
    const sanitizedName = projectName.replace(/[^a-zA-Z0-9]/g, '_');

    const extensions = {
      json: 'json',
      csv: 'csv',
      teamturbo: 'json'
    };

    return `${sanitizedName}_${dateStr}_${timeStr}.${extensions[format]}`;
  }

  /**
   * Create and trigger file download
   */
  downloadFile(content: string, fileName: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up the URL after a short delay
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }

  /**
   * Calculate project metadata
   */
  private calculateMetadata(project: ParsedProject): ExportMetadata {
    const totalTasks = project.modules.reduce((sum, module) => sum + module.tasks.length, 0);
    const totalHours = project.modules.reduce((sum, module) =>
      sum + module.tasks.reduce((taskSum, task) => taskSum + task.estimatedHours, 0), 0
    );

    return {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      totalTasks,
      totalHours,
      teamSize: project.summary?.teamSize
    };
  }

  /**
   * Export project as JSON format
   */
  exportAsJSON(project: ParsedProject, projectName?: string): void {
    const exportData: ExportedProject = {
      project: {
        name: projectName || 'Untitled Project',
        type: 'project',
        description: project.summary?.description || '',
        teamSize: project.summary?.teamSize || 1,
        estimatedWeeks: project.suggestedWeeks || 1,
        createdAt: new Date().toISOString()
      },
      modules: project.modules.map(module => ({
        name: module.name,
        order: module.order,
        description: module.description,
        tasks: module.tasks.map(task => ({
          title: task.title,
          estimatedHours: task.estimatedHours,
          weekNumber: task.weekNumber,
          dependencies: task.dependencies || [],
          status: 'planned'
        }))
      })),
      metadata: this.calculateMetadata(project)
    };

    const content = JSON.stringify(exportData, null, 2);
    const fileName = this.generateFileName(projectName || 'project', 'json');
    this.downloadFile(content, fileName, 'application/json');
  }

  /**
   * Convert array data to CSV format
   */
  private convertToCSV(data: any[][]): string {
    return data.map(row =>
      row.map(cell => {
        const cellStr = String(cell || '');
        // Escape quotes and wrap in quotes if contains comma, quote, or newline
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr.replace(/"/g, '""')}"`;
        }
        return cellStr;
      }).join(',')
    ).join('\n');
  }

  /**
   * Export project as CSV format
   */
  exportAsCSV(project: ParsedProject, projectName?: string): void {
    const headers = [
      'Module Name',
      'Task Title',
      'Estimated Hours',
      'Planned Week',
      'Dependencies',
      'Status'
    ];

    const rows: any[][] = [headers];

    project.modules.forEach(module => {
      module.tasks.forEach(task => {
        const dependencies = (task.dependencies || []).join('; ');
        rows.push([
          module.name,
          task.title,
          task.estimatedHours,
          task.weekNumber,
          dependencies,
          'Planned'
        ]);
      });
    });

    const csvContent = this.convertToCSV(rows);
    const fileName = this.generateFileName(projectName || 'project', 'csv');
    this.downloadFile(csvContent, fileName, 'text/csv');
  }

  /**
   * Export project as TeamTurbo format
   */
  exportAsTeamTurbo(project: ParsedProject, projectName?: string): void {
    const projectId = `project-${Date.now()}`;

    // Generate cycles (weeks)
    const cycles: { [week: number]: string[] } = {};
    const tasks: TeamTurboFormat['tasks'] = [];

    project.modules.forEach((module, moduleIndex) => {
      module.tasks.forEach((task, taskIndex) => {
        const taskId = `task-${moduleIndex}-${taskIndex}`;

        // Add to cycles
        if (!cycles[task.weekNumber]) {
          cycles[task.weekNumber] = [];
        }
        cycles[task.weekNumber].push(taskId);

        // Calculate suggested coins (rough estimation: 1 coin per 4 hours)
        const suggestedCoins = Math.ceil(task.estimatedHours / 4);

        tasks.push({
          id: taskId,
          title: task.title,
          estimatedHours: task.estimatedHours,
          suggestedCoins,
          moduleId: `module-${moduleIndex}`,
          dependencies: task.dependencies || []
        });
      });
    });

    const teamTurboData: TeamTurboFormat = {
      version: '1.0',
      project: {
        id: projectId,
        name: projectName || 'Untitled Project',
        type: 'innovation',
        description: project.summary?.description
      },
      cycles: Object.entries(cycles).map(([week, taskIds]) => ({
        weekNumber: parseInt(week),
        tasks: taskIds
      })),
      tasks
    };

    const content = JSON.stringify(teamTurboData, null, 2);
    const fileName = this.generateFileName(projectName || 'project', 'teamturbo');
    this.downloadFile(content, fileName, 'application/json');
  }

  /**
   * Get export preview data
   */
  getExportPreview(project: ParsedProject, format: ExportFormat, maxRows: number = 10): {
    preview: string;
    totalRows: number;
    estimatedSize: string;
  } {
    let preview = '';
    let totalRows = 0;

    switch (format) {
      case 'json': {
        const exportData: ExportedProject = {
          project: {
            name: 'Preview Project',
            type: 'project',
            description: project.summary?.description || '',
            teamSize: project.summary?.teamSize || 1,
            estimatedWeeks: project.suggestedWeeks || 1,
            createdAt: new Date().toISOString()
          },
          modules: project.modules.slice(0, 2).map(module => ({
            name: module.name,
            order: module.order,
            description: module.description,
            tasks: module.tasks.slice(0, 3).map(task => ({
              title: task.title,
              estimatedHours: task.estimatedHours,
              weekNumber: task.weekNumber,
              dependencies: task.dependencies || [],
              status: 'planned'
            }))
          })),
          metadata: this.calculateMetadata(project)
        };
        preview = JSON.stringify(exportData, null, 2);
        totalRows = this.calculateMetadata(project).totalTasks;
        break;
      }

      case 'csv': {
        const headers = ['Module Name', 'Task Title', 'Estimated Hours', 'Planned Week', 'Dependencies', 'Status'];
        const rows: any[][] = [headers];

        let rowCount = 0;
        for (const module of project.modules) {
          for (const task of module.tasks) {
            if (rowCount >= maxRows) break;
            const dependencies = (task.dependencies || []).join('; ');
            rows.push([
              module.name,
              task.title,
              task.estimatedHours,
              task.weekNumber,
              dependencies,
              'Planned'
            ]);
            rowCount++;
          }
          if (rowCount >= maxRows) break;
        }

        preview = this.convertToCSV(rows);
        totalRows = this.calculateMetadata(project).totalTasks;
        break;
      }

      case 'teamturbo': {
        const projectId = `project-${Date.now()}`;
        const previewData: Partial<TeamTurboFormat> = {
          version: '1.0',
          project: {
            id: projectId,
            name: 'Preview Project',
            type: 'innovation'
          },
          cycles: [
            {
              weekNumber: 1,
              tasks: ['task-0-0', 'task-0-1']
            }
          ],
          tasks: project.modules[0]?.tasks.slice(0, 2).map((task, index) => ({
            id: `task-0-${index}`,
            title: task.title,
            estimatedHours: task.estimatedHours,
            suggestedCoins: Math.ceil(task.estimatedHours / 4),
            moduleId: 'module-0',
            dependencies: task.dependencies || []
          })) || []
        };
        preview = JSON.stringify(previewData, null, 2);
        totalRows = this.calculateMetadata(project).totalTasks;
        break;
      }
    }

    // Estimate file size (rough calculation)
    const estimatedSizeBytes = new Blob([preview]).size * (totalRows / maxRows);
    const estimatedSize = estimatedSizeBytes < 1024
      ? `${Math.round(estimatedSizeBytes)} B`
      : estimatedSizeBytes < 1024 * 1024
      ? `${Math.round(estimatedSizeBytes / 1024)} KB`
      : `${Math.round(estimatedSizeBytes / (1024 * 1024))} MB`;

    return {
      preview: preview.slice(0, 1000) + (preview.length > 1000 ? '\n...' : ''),
      totalRows,
      estimatedSize
    };
  }
}

export const exportService = new ExportService();