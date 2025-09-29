import { ParsedProject } from '../types/project';

export interface DraftData {
  id: string;
  projectName?: string;
  project: ParsedProject;
  timestamp: number;
  lastModified: number;
}

class AutosaveService {
  private autosaveInterval: NodeJS.Timeout | null = null;
  private readonly STORAGE_KEY = 'project_drafts';
  private readonly AUTOSAVE_INTERVAL = 30000; // 30 seconds
  private readonly MAX_DRAFTS = 10;
  private readonly DRAFT_EXPIRY_DAYS = 7;

  /**
   * Start autosave for a project
   */
  startAutosave(project: ParsedProject, projectName?: string): string {
    // Generate a unique draft ID
    const draftId = `draft_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Save initial draft
    this.saveDraft(draftId, project, projectName);

    // Start periodic autosave
    this.stopAutosave(); // Clear any existing interval
    this.autosaveInterval = setInterval(() => {
      this.saveDraft(draftId, project, projectName);
    }, this.AUTOSAVE_INTERVAL);

    console.log('🤖 Autosave: Started for draft:', draftId);
    return draftId;
  }

  /**
   * Stop autosave
   */
  stopAutosave(): void {
    if (this.autosaveInterval) {
      clearInterval(this.autosaveInterval);
      this.autosaveInterval = null;
      console.log('🤖 Autosave: Stopped');
    }
  }

  /**
   * Save draft to localStorage
   */
  saveDraft(draftId: string, project: ParsedProject, projectName?: string): void {
    try {
      const now = Date.now();
      const draftData: DraftData = {
        id: draftId,
        projectName,
        project: { ...project }, // Create a copy
        timestamp: now,
        lastModified: now
      };

      const drafts = this.getAllDrafts();

      // Update existing draft or add new one
      const existingIndex = drafts.findIndex(d => d.id === draftId);
      if (existingIndex >= 0) {
        drafts[existingIndex] = { ...drafts[existingIndex], ...draftData };
      } else {
        drafts.push(draftData);
      }

      // Clean up old drafts
      this.cleanupOldDrafts(drafts);

      // Save to localStorage
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(drafts));

      console.log('💾 Autosave: Draft saved:', draftId);
    } catch (error) {
      console.warn('⚠️ Autosave: Failed to save draft:', error);
    }
  }

  /**
   * Get all drafts from localStorage
   */
  getAllDrafts(): DraftData[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (!stored) return [];

      const drafts = JSON.parse(stored) as DraftData[];
      return Array.isArray(drafts) ? drafts : [];
    } catch (error) {
      console.warn('⚠️ Autosave: Failed to parse drafts:', error);
      return [];
    }
  }

  /**
   * Get recent drafts (not expired)
   */
  getRecentDrafts(): DraftData[] {
    const drafts = this.getAllDrafts();
    const now = Date.now();
    const expiryTime = this.DRAFT_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

    return drafts.filter(draft => (now - draft.timestamp) < expiryTime);
  }

  /**
   * Get a specific draft by ID
   */
  getDraft(draftId: string): DraftData | null {
    const drafts = this.getAllDrafts();
    return drafts.find(d => d.id === draftId) || null;
  }

  /**
   * Delete a specific draft
   */
  deleteDraft(draftId: string): void {
    try {
      const drafts = this.getAllDrafts();
      const filteredDrafts = drafts.filter(d => d.id !== draftId);
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filteredDrafts));
      console.log('🗑️ Autosave: Draft deleted:', draftId);
    } catch (error) {
      console.warn('⚠️ Autosave: Failed to delete draft:', error);
    }
  }

  /**
   * Clear all drafts
   */
  clearAllDrafts(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      console.log('🗑️ Autosave: All drafts cleared');
    } catch (error) {
      console.warn('⚠️ Autosave: Failed to clear drafts:', error);
    }
  }

  /**
   * Update draft with new project data
   */
  updateDraft(draftId: string, project: ParsedProject, projectName?: string): void {
    const existingDraft = this.getDraft(draftId);
    if (existingDraft) {
      existingDraft.project = { ...project };
      existingDraft.projectName = projectName;
      existingDraft.lastModified = Date.now();

      const drafts = this.getAllDrafts();
      const index = drafts.findIndex(d => d.id === draftId);
      if (index >= 0) {
        drafts[index] = existingDraft;
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(drafts));
      }
    }
  }

  /**
   * Check if there are any unsaved drafts
   */
  hasUnsavedDrafts(): boolean {
    const recentDrafts = this.getRecentDrafts();
    return recentDrafts.length > 0;
  }

  /**
   * Get the most recent draft
   */
  getMostRecentDraft(): DraftData | null {
    const recentDrafts = this.getRecentDrafts();
    if (recentDrafts.length === 0) return null;

    return recentDrafts.reduce((latest, current) =>
      current.lastModified > latest.lastModified ? current : latest
    );
  }

  /**
   * Format relative time for display
   */
  formatRelativeTime(timestamp: number): string {
    const now = Date.now();
    const diff = now - timestamp;

    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
  }

  /**
   * Clean up old drafts to prevent localStorage from growing too large
   */
  private cleanupOldDrafts(drafts: DraftData[]): DraftData[] {
    const now = Date.now();
    const expiryTime = this.DRAFT_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

    // Filter out expired drafts
    let filteredDrafts = drafts.filter(draft => (now - draft.timestamp) < expiryTime);

    // If still too many, keep only the most recent ones
    if (filteredDrafts.length > this.MAX_DRAFTS) {
      filteredDrafts = filteredDrafts
        .sort((a, b) => b.lastModified - a.lastModified)
        .slice(0, this.MAX_DRAFTS);
    }

    return filteredDrafts;
  }

  /**
   * Get storage usage information
   */
  getStorageInfo(): {
    draftCount: number;
    totalSize: string;
    oldestDraft?: string;
    newestDraft?: string;
  } {
    const drafts = this.getAllDrafts();
    const storageData = localStorage.getItem(this.STORAGE_KEY) || '[]';
    const sizeInBytes = new Blob([storageData]).size;

    let sizeStr = '';
    if (sizeInBytes < 1024) {
      sizeStr = `${sizeInBytes} B`;
    } else if (sizeInBytes < 1024 * 1024) {
      sizeStr = `${Math.round(sizeInBytes / 1024)} KB`;
    } else {
      sizeStr = `${Math.round(sizeInBytes / (1024 * 1024))} MB`;
    }

    const oldestDraft = drafts.length > 0
      ? this.formatRelativeTime(Math.min(...drafts.map(d => d.timestamp)))
      : undefined;

    const newestDraft = drafts.length > 0
      ? this.formatRelativeTime(Math.max(...drafts.map(d => d.lastModified)))
      : undefined;

    return {
      draftCount: drafts.length,
      totalSize: sizeStr,
      oldestDraft,
      newestDraft
    };
  }
}

export const autosaveService = new AutosaveService();