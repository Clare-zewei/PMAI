import React from 'react';

interface TeamSizeSliderProps {
  value: number;
  onChange: (size: number) => void;
  disabled?: boolean;
  min?: number;
  max?: number;
}

const TeamSizeSlider: React.FC<TeamSizeSliderProps> = ({
  value,
  onChange,
  disabled = false,
  min = 1,
  max = 20
}) => {
  const getTeamSizeLabel = (size: number): string => {
    if (size === 1) return 'Solo developer';
    if (size <= 3) return 'Small team';
    if (size <= 7) return 'Medium team';
    if (size <= 12) return 'Large team';
    return 'Enterprise team';
  };

  const getMarkerPositions = () => {
    const markers = [1, 5, 10, 15, 20];
    return markers.map(marker => ({
      value: marker,
      position: ((marker - min) / (max - min)) * 100
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <label className="block text-sm font-medium text-gray-700">
          Team Size
        </label>
        <div className="text-right">
          <div className="text-lg font-semibold text-gray-900">
            {value} {value === 1 ? 'person' : 'people'}
          </div>
          <div className="text-sm text-gray-500">
            {getTeamSizeLabel(value)}
          </div>
        </div>
      </div>

      <div className="relative">
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value))}
          disabled={disabled}
          className={`w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider ${
            disabled ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          style={{
            background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${
              ((value - min) / (max - min)) * 100
            }%, #e5e7eb ${((value - min) / (max - min)) * 100}%, #e5e7eb 100%)`
          }}
        />

        {/* Marker dots */}
        <div className="relative mt-2">
          {getMarkerPositions().map((marker) => (
            <div
              key={marker.value}
              className="absolute transform -translate-x-1/2"
              style={{ left: `${marker.position}%` }}
            >
              <div
                className={`w-2 h-2 rounded-full border-2 ${
                  value >= marker.value
                    ? 'bg-blue-600 border-blue-600'
                    : 'bg-white border-gray-300'
                }`}
              />
              <div className="mt-1 text-xs text-gray-500 text-center whitespace-nowrap">
                {marker.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-between text-xs text-gray-500 mt-6">
        <span>Individual</span>
        <span>Small</span>
        <span>Medium</span>
        <span>Large</span>
        <span>Enterprise</span>
      </div>
    </div>
  );
};

export default TeamSizeSlider;