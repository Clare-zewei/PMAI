import React from 'react';

interface WeeksSelectProps {
  value: number | null;
  onChange: (weeks: number | null) => void;
  disabled?: boolean;
}

const WeeksSelect: React.FC<WeeksSelectProps> = ({
  value,
  onChange,
  disabled = false
}) => {
  const weekOptions = [
    { value: null, label: 'Let AI suggest duration' },
    { value: 1, label: '1 week (Sprint/Quick fix)' },
    { value: 2, label: '2 weeks (Standard sprint)' },
    { value: 4, label: '1 month (Small feature)' },
    { value: 8, label: '2 months (Medium project)' },
    { value: 12, label: '3 months (Quarter project)' },
    { value: 24, label: '6 months (Major initiative)' },
    { value: 52, label: '1 year (Long-term project)' }
  ];

  const getDurationDescription = (weeks: number | null): string => {
    if (weeks === null) return 'AI will analyze your project and suggest optimal duration';
    if (weeks === 1) return 'Perfect for hotfixes and urgent tasks';
    if (weeks <= 4) return 'Ideal for small features and improvements';
    if (weeks <= 12) return 'Suitable for significant features or modules';
    if (weeks <= 26) return 'Major projects with multiple modules';
    return 'Large-scale initiatives with complex requirements';
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-start">
        <label className="block text-sm font-medium text-gray-700">
          Estimated Duration
        </label>
        {value && (
          <div className="text-right text-sm">
            <div className="font-medium text-gray-900">
              {value} {value === 1 ? 'week' : 'weeks'}
            </div>
            <div className="text-gray-500">
              ≈ {Math.round(value * 40)} hours
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        {weekOptions.map((option) => (
          <label
            key={option.value || 'auto'}
            className={`flex items-start p-3 border rounded-lg cursor-pointer transition-colors ${
              value === option.value
                ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500'
                : 'border-gray-200 hover:border-gray-300 bg-white'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <input
              type="radio"
              name="estimatedWeeks"
              value={option.value || ''}
              checked={value === option.value}
              onChange={() => !disabled && onChange(option.value)}
              disabled={disabled}
              className="mt-1 h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
            />
            <div className="ml-3 flex-1">
              <div className="text-sm font-medium text-gray-900">
                {option.label}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {getDurationDescription(option.value)}
              </div>
            </div>
          </label>
        ))}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <div className="flex items-start">
          <svg
            className="flex-shrink-0 w-4 h-4 text-blue-600 mt-0.5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
          <div className="ml-2 text-sm text-blue-800">
            <strong>Tip:</strong> If unsure, choose "Let AI suggest duration" for the most accurate estimate based on your project complexity and team size.
          </div>
        </div>
      </div>
    </div>
  );
};

export default WeeksSelect;