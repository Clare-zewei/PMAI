import React from 'react';

interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  services?: {
    database: 'connected' | 'disconnected';
    redis: 'connected' | 'disconnected';
    claude: 'connected' | 'disconnected';
  };
}

interface HeaderProps {
  healthStatus?: HealthStatus;
  onNewProject?: () => void;
}

const Header: React.FC<HeaderProps> = ({ healthStatus, onNewProject }) => {
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500';
      case 'unhealthy':
        return 'bg-yellow-500';
      default:
        return 'bg-red-500';
    }
  };

  const getStatusText = (status?: string) => {
    switch (status) {
      case 'healthy':
        return 'All systems operational';
      case 'unhealthy':
        return 'Some services unavailable';
      default:
        return 'System offline';
    }
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Title */}
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">AI</span>
                </div>
                <h1 className="ml-3 text-xl font-semibold text-gray-900">
                  PM Assistant
                </h1>
              </div>
            </div>
          </div>

          {/* Status Indicator and Actions */}
          <div className="flex items-center space-x-4">
            {/* System Status */}
            {healthStatus && (
              <div className="flex items-center space-x-2">
                <div
                  className={`w-2 h-2 rounded-full ${getStatusColor(healthStatus.status)}`}
                  title={getStatusText(healthStatus.status)}
                />
                <span className="text-sm text-gray-600 hidden sm:inline">
                  {getStatusText(healthStatus.status)}
                </span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center space-x-2">
              {onNewProject && (
                <button
                  onClick={onNewProject}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <svg
                    className="w-4 h-4 mr-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  <span className="hidden sm:inline">New Project</span>
                </button>
              )}

              {/* History Button (reserved for future) */}
              <button
                disabled
                className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-400 bg-gray-50 cursor-not-allowed"
                title="Coming soon"
              >
                <svg
                  className="w-4 h-4 mr-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="hidden sm:inline">History</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;