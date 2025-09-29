import React from 'react';
import LoadingSpinner from './LoadingSpinner';

interface LoadingStateProps {
  message?: string;
  submessage?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fullScreen?: boolean;
  overlay?: boolean;
  className?: string;
}

const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading...',
  submessage,
  size = 'lg',
  fullScreen = false,
  overlay = false,
  className = ''
}) => {
  const baseClasses = 'flex flex-col items-center justify-center';
  const fullScreenClasses = fullScreen ? 'fixed inset-0 z-50' : 'py-12';
  const overlayClasses = overlay ? 'bg-black bg-opacity-50' : 'bg-transparent';

  return (
    <div className={`${baseClasses} ${fullScreenClasses} ${overlayClasses} ${className}`}>
      <div className="text-center">
        <LoadingSpinner size={size} className="mx-auto mb-4" />

        <div className="space-y-2">
          <p className="text-lg font-medium text-gray-900">
            {message}
          </p>

          {submessage && (
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              {submessage}
            </p>
          )}
        </div>

        {/* Progress indicator dots */}
        <div className="flex justify-center space-x-1 mt-6">
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
};

// Specialized loading states for different scenarios
export const ProjectParsingLoader: React.FC<{ teamSize?: number }> = ({ teamSize = 1 }) => (
  <LoadingState
    message="Analyzing your project..."
    submessage={`Our AI is breaking down your project into manageable tasks for a team of ${teamSize}. This typically takes 10-30 seconds.`}
    size="xl"
  />
);

export const HealthCheckLoader: React.FC = () => (
  <LoadingState
    message="Checking system status..."
    submessage="Verifying connection to AI services and databases"
    size="md"
  />
);

export const ExportLoader: React.FC = () => (
  <LoadingState
    message="Preparing export..."
    submessage="Generating your project plan in the requested format"
    size="md"
    overlay
    fullScreen
  />
);

export default LoadingState;