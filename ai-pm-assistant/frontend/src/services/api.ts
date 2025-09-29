import axios, { AxiosResponse } from 'axios';
import {
  ProjectFormData,
  ParseProjectResponse,
  TemplatesResponse,
  ParsedProject
} from '../types/project';

// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds for AI generation
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 503 && error.response?.data) {
      // Service unavailable but with data (health check scenario)
      return Promise.resolve(error.response);
    }

    if (error.code === 'ECONNABORTED') {
      throw new Error('Request timeout. Please try again.');
    }

    if (!error.response) {
      throw new Error('Network error. Please check your connection.');
    }

    const errorMessage = error.response.data?.error?.message ||
                        error.response.data?.message ||
                        `Request failed with status ${error.response.status}`;

    throw new Error(errorMessage);
  }
);

// API Services
export const projectApi = {
  // Parse project description into structured tasks
  parseProject: async (formData: ProjectFormData): Promise<ParseProjectResponse> => {
    try {
      console.log('🌐 API: Sending POST request to /api/projects/parse');
      console.log('📦 API: Request data:', formData);
      console.log('🔗 API: Base URL:', API_BASE_URL);

      const response: AxiosResponse<ParseProjectResponse> = await apiClient.post(
        '/api/projects/parse',
        formData
      );

      console.log('✅ API: Request successful:', response.status);
      console.log('📄 API: Response data:', response.data);

      return response.data;
    } catch (error) {
      console.error('❌ API: Request failed:', error);
      throw error;
    }
  },

  // Get project templates for fallback scenarios
  getTemplates: async (): Promise<TemplatesResponse> => {
    try {
      const response: AxiosResponse<TemplatesResponse> = await apiClient.get(
        '/api/projects/parse/templates'
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Check Claude AI service health
  checkHealth: async (): Promise<any> => {
    try {
      const response = await apiClient.get('/api/projects/parse/health');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get system status
  getStatus: async (): Promise<any> => {
    try {
      const response = await apiClient.get('/api/status');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Save project to database
  saveProject: async (projectData: {
    name: string;
    description?: string;
    data: ParsedProject;
  }): Promise<{
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
  }> => {
    try {
      console.log('🌐 API: Saving project to database');
      const response = await apiClient.post('/api/projects', projectData);
      console.log('✅ API: Project saved successfully:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ API: Failed to save project:', error);
      throw error;
    }
  },

  // Update existing project
  updateProject: async (projectId: string, projectData: {
    name?: string;
    description?: string;
    data?: ParsedProject;
  }): Promise<{
    id: string;
    name: string;
    updatedAt: string;
  }> => {
    try {
      console.log('🌐 API: Updating project:', projectId);
      const response = await apiClient.put(`/api/projects/${projectId}`, projectData);
      console.log('✅ API: Project updated successfully:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ API: Failed to update project:', error);
      throw error;
    }
  },

  // Get user's project list
  getProjects: async (): Promise<Array<{
    id: string;
    name: string;
    description?: string;
    createdAt: string;
    updatedAt: string;
    taskCount: number;
    moduleCount: number;
  }>> => {
    try {
      console.log('🌐 API: Fetching user projects');
      const response = await apiClient.get('/api/projects');
      console.log('✅ API: Projects fetched successfully');
      return response.data;
    } catch (error) {
      console.error('❌ API: Failed to fetch projects:', error);
      throw error;
    }
  },

  // Get specific project by ID
  getProject: async (projectId: string): Promise<{
    id: string;
    name: string;
    description?: string;
    data: ParsedProject;
    createdAt: string;
    updatedAt: string;
  }> => {
    try {
      console.log('🌐 API: Fetching project:', projectId);
      const response = await apiClient.get(`/api/projects/${projectId}`);
      console.log('✅ API: Project fetched successfully');
      return response.data;
    } catch (error) {
      console.error('❌ API: Failed to fetch project:', error);
      throw error;
    }
  },

  // Delete project
  deleteProject: async (projectId: string): Promise<void> => {
    try {
      console.log('🌐 API: Deleting project:', projectId);
      await apiClient.delete(`/api/projects/${projectId}`);
      console.log('✅ API: Project deleted successfully');
    } catch (error) {
      console.error('❌ API: Failed to delete project:', error);
      throw error;
    }
  }
};

// Health check API
export const healthApi = {
  // Get overall system health
  getHealth: async (): Promise<any> => {
    try {
      const response = await apiClient.get('/health');
      return response.data;
    } catch (error) {
      // Handle 503 responses with health data
      if (error.response?.status === 503 && error.response?.data) {
        return error.response.data;
      }
      throw error;
    }
  }
};

export default apiClient;