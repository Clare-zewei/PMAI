import { useState, useEffect, useCallback } from 'react';
import { healthApi } from '../services/api';

interface HealthStatus {
  status: 'healthy' | 'unhealthy' | 'unknown';
  services?: {
    database: 'connected' | 'disconnected';
    redis: 'connected' | 'disconnected';
    claude: 'connected' | 'disconnected';
  };
  timestamp?: string;
  message?: string;
}

interface HealthState {
  health: HealthStatus;
  isChecking: boolean;
  error: string | null;
  lastChecked: Date | null;
}

export const useHealth = (checkInterval: number = 30000) => {
  const [state, setState] = useState<HealthState>({
    health: { status: 'unknown' },
    isChecking: false,
    error: null,
    lastChecked: null
  });

  const checkHealth = useCallback(async (silent: boolean = false) => {
    if (!silent) {
      setState(prev => ({ ...prev, isChecking: true, error: null }));
    }

    try {
      const healthData = await healthApi.getHealth();

      setState(prev => ({
        ...prev,
        health: healthData,
        isChecking: false,
        error: null,
        lastChecked: new Date()
      }));

      return healthData;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Health check failed';

      setState(prev => ({
        ...prev,
        health: { status: 'unhealthy', message: errorMessage },
        isChecking: false,
        error: errorMessage,
        lastChecked: new Date()
      }));

      return null;
    }
  }, []);

  // Initial health check
  useEffect(() => {
    checkHealth(true);
  }, [checkHealth]);

  // Periodic health checks
  useEffect(() => {
    if (checkInterval <= 0) return;

    const interval = setInterval(() => {
      checkHealth(true); // Silent check
    }, checkInterval);

    return () => clearInterval(interval);
  }, [checkHealth, checkInterval]);

  // Manual refresh
  const refresh = useCallback(() => {
    return checkHealth(false);
  }, [checkHealth]);

  // Clear error
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  // Get status summary
  const getStatusSummary = useCallback(() => {
    const { health } = state;

    if (health.status === 'unknown') {
      return { text: 'Checking system...', color: 'gray' };
    }

    if (health.status === 'healthy') {
      return { text: 'All systems operational', color: 'green' };
    }

    if (health.services) {
      const disconnected = Object.entries(health.services)
        .filter(([_, status]) => status === 'disconnected')
        .map(([service]) => service);

      if (disconnected.length === 0) {
        return { text: 'All services connected', color: 'green' };
      }

      if (disconnected.length === 1) {
        return { text: `${disconnected[0]} unavailable`, color: 'yellow' };
      }

      return { text: `${disconnected.length} services unavailable`, color: 'red' };
    }

    return { text: health.message || 'System offline', color: 'red' };
  }, [state.health]);

  // Check if critical services are available
  const isCriticalServiceDown = useCallback(() => {
    const { health } = state;

    if (health.status === 'unknown' || !health.services) {
      return false;
    }

    // Claude API is critical for the main functionality
    return health.services.claude === 'disconnected';
  }, [state.health]);

  return {
    // State
    ...state,

    // Actions
    checkHealth: refresh,
    clearError,

    // Computed
    getStatusSummary,
    isCriticalServiceDown,
    isHealthy: state.health.status === 'healthy',
    isUnknown: state.health.status === 'unknown',

    // Helpers
    timeSinceLastCheck: state.lastChecked ?
      Date.now() - state.lastChecked.getTime() : null
  };
};