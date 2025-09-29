import React from 'react';
import Button from './Button';

interface ErrorStateProps {
  title?: string;
  message: string;
  suggestion?: string;
  onRetry?: () => void;
  onGoBack?: () => void;
  retryLabel?: string;
  icon?: 'error' | 'warning' | 'offline' | 'timeout';
  className?: string;
}

const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  suggestion,
  onRetry,
  onGoBack,
  retryLabel = 'Try Again',
  icon = 'error',
  className = ''
}) => {
  const getIcon = () => {
    const iconClass = "mx-auto h-16 w-16 mb-4";

    switch (icon) {
      case 'warning':
        return (
          <svg className={`${iconClass} text-yellow-500`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        );
      case 'offline':
        return (
          <svg className={`${iconClass} text-gray-500`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192L5.636 18.364M12 2.25a9.75 9.75 0 100 19.5 9.75 9.75 0 000-19.5z" />
          </svg>
        );
      case 'timeout':
        return (
          <svg className={`${iconClass} text-orange-500`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      default:
        return (
          <svg className={`${iconClass} text-red-500`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  return (
    <div className={`text-center py-12 ${className}`}>
      {getIcon()}

      <div className="max-w-md mx-auto">
        {title && (
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {title}
          </h3>
        )}

        <p className="text-sm text-gray-600 mb-4">
          {message}
        </p>

        {suggestion && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-left">
            <div className="flex items-start">
              <svg className="flex-shrink-0 w-4 h-4 text-blue-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <div className="ml-2 text-sm text-blue-800">
                <strong>Suggestion:</strong> {suggestion}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {onRetry && (
            <Button onClick={onRetry} variant="primary" size="md">
              {retryLabel}
            </Button>
          )}

          {onGoBack && (
            <Button onClick={onGoBack} variant="secondary" size="md">
              Go Back
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

// Specialized error states for different scenarios
export const NetworkError: React.FC<{ onRetry?: () => void }> = ({ onRetry }) => (
  <ErrorState
    title="Connection Failed"
    message="Unable to connect to the server. Please check your internet connection."
    suggestion="Verify your internet connection and try again. If the problem persists, the server may be temporarily unavailable."
    icon="offline"
    onRetry={onRetry}
    retryLabel="Retry Connection"
  />
);

export const APIError: React.FC<{ message?: string; onRetry?: () => void; onGoBack?: () => void }> = ({
  message = "The AI service is currently unavailable.",
  onRetry,
  onGoBack
}) => (
  <ErrorState
    title="AI Service Error"
    message={message}
    suggestion="This is usually temporary. Please try again in a few moments. If the issue persists, try with a simpler project description."
    icon="warning"
    onRetry={onRetry}
    onGoBack={onGoBack}
  />
);

export const TimeoutError: React.FC<{ onRetry?: () => void }> = ({ onRetry }) => (
  <ErrorState
    title="Request Timeout"
    message="The analysis is taking longer than expected and has timed out."
    suggestion="Try breaking down your project description into smaller, more specific parts, or simplify the requirements."
    icon="timeout"
    onRetry={onRetry}
  />
);

export const ValidationError: React.FC<{ message: string; onGoBack?: () => void }> = ({
  message,
  onGoBack
}) => (
  <ErrorState
    title="Invalid Input"
    message={message}
    suggestion="Please review your input and make sure all required fields are properly filled out."
    icon="warning"
    onGoBack={onGoBack}
  />
);

export default ErrorState;