import React, { useMemo, useCallback, useState } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  MiniMap,
  Background,
  ReactFlowProvider,
  useReactFlow,
} from 'react-flow-renderer';
import dagre from 'dagre';

import { ParsedProject } from '../../types/project';
import { transformToGraphData, getModuleColor, calculateCriticalPath } from '../../utils/dataTransformers';

// Custom Task Node Component for Dependency Graph
const TaskNode = ({ data }: { data: any }) => {
  const getDifficultyColor = (hours: number) => {
    if (hours <= 4) return 'border-green-500 bg-green-50';
    if (hours <= 8) return 'border-yellow-500 bg-yellow-50';
    if (hours <= 16) return 'border-orange-500 bg-orange-50';
    return 'border-red-500 bg-red-50';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'in-progress': return 'bg-yellow-500';
      case 'delayed': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <div className={`px-3 py-2 shadow-md rounded-lg border-2 ${getDifficultyColor(data.hours)} min-w-[180px] max-w-[220px]`}>
      <div className="flex items-center justify-between mb-2">
        <div className={`w-3 h-3 rounded-full ${getStatusColor(data.status)}`}></div>
        <span className="text-xs text-gray-500">Week {data.week}</span>
      </div>

      <div className="font-semibold text-sm text-gray-900 mb-1 line-clamp-2">
        {data.label}
      </div>

      <div className="text-xs text-gray-600 mb-2">
        {data.module}
      </div>

      <div className="flex justify-between items-center text-xs">
        <span className="text-gray-500">{data.hours}h</span>
        <span className="text-gray-500">
          {Math.ceil(data.hours / 8)}d
        </span>
      </div>
    </div>
  );
};

const nodeTypes = {
  taskNode: TaskNode,
};

interface DependencyViewProps {
  project: ParsedProject;
  onNodeSelect?: (nodeId: string) => void;
}

const DependencyViewContent: React.FC<DependencyViewProps> = ({
  project,
  onNodeSelect,
}) => {
  const [showCriticalPath, setShowCriticalPath] = useState(false);
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const { fitView } = useReactFlow();

  // Transform data and apply layout
  const { initialNodes, initialEdges } = useMemo(() => {
    const { nodes, edges } = transformToGraphData(project);

    // Apply Dagre layout
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    dagreGraph.setGraph({ rankdir: 'TB', ranksep: 70, nodesep: 50 });

    // Add nodes to dagre
    nodes.forEach((node) => {
      dagreGraph.setNode(node.id, { width: 200, height: 80 });
    });

    // Add edges to dagre
    edges.forEach((edge) => {
      dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    // Apply positions from dagre
    const layoutedNodes = nodes.map((node) => {
      const nodeWithPosition = dagreGraph.node(node.id);
      const moduleColor = getModuleColor(node.data.moduleIndex);

      return {
        ...node,
        position: {
          x: nodeWithPosition.x - 100,
          y: nodeWithPosition.y - 40,
        },
        style: {
          border: `2px solid ${moduleColor}`,
          borderRadius: '8px',
        },
      };
    });

    return {
      initialNodes: layoutedNodes,
      initialEdges: edges,
    };
  }, [project]);

  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);

  // Handle node selection
  const onNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
    onNodeSelect?.(node.id);

    // Highlight connected nodes
    const connectedEdges = edges.filter(
      edge => edge.source === node.id || edge.target === node.id
    );

    const connectedNodeIds = new Set([
      node.id,
      ...connectedEdges.map(edge => edge.source),
      ...connectedEdges.map(edge => edge.target),
    ]);

    setNodes(prevNodes =>
      prevNodes.map(n => ({
        ...n,
        style: {
          ...n.style,
          opacity: connectedNodeIds.has(n.id) ? 1 : 0.3,
        },
      }))
    );

    setEdges(prevEdges =>
      prevEdges.map(e => ({
        ...e,
        style: {
          ...e.style,
          opacity: connectedEdges.find(ce => ce.id === e.id) ? 1 : 0.1,
        },
      }))
    );
  }, [edges, onNodeSelect, setNodes, setEdges]);

  // Reset highlights
  const resetHighlights = useCallback(() => {
    setNodes(prevNodes =>
      prevNodes.map(n => ({
        ...n,
        style: {
          ...n.style,
          opacity: 1,
        },
      }))
    );

    setEdges(prevEdges =>
      prevEdges.map(e => ({
        ...e,
        style: {
          ...e.style,
          opacity: 1,
        },
      }))
    );
  }, [setNodes, setEdges]);

  // Toggle critical path highlighting
  const toggleCriticalPath = useCallback(() => {
    const criticalPath = calculateCriticalPath(project);
    const isShowing = !showCriticalPath;
    setShowCriticalPath(isShowing);

    if (isShowing) {
      // Highlight critical path
      const criticalNodeIds = new Set(
        nodes
          .filter(node => criticalPath.includes(node.data.label))
          .map(node => node.id)
      );

      setNodes(prevNodes =>
        prevNodes.map(n => ({
          ...n,
          style: {
            ...n.style,
            opacity: criticalNodeIds.has(n.id) ? 1 : 0.3,
            border: criticalNodeIds.has(n.id) ? '3px solid #ef4444' : n.style?.border,
          },
        }))
      );

      setEdges(prevEdges =>
        prevEdges.map(e => {
          const isOnCriticalPath = criticalNodeIds.has(e.source) && criticalNodeIds.has(e.target);
          return {
            ...e,
            style: {
              ...e.style,
              stroke: isOnCriticalPath ? '#ef4444' : '#6B7280',
              strokeWidth: isOnCriticalPath ? 3 : 2,
              opacity: isOnCriticalPath ? 1 : 0.3,
            },
            animated: isOnCriticalPath,
          };
        })
      );
    } else {
      resetHighlights();
    }
  }, [showCriticalPath, project, nodes, setNodes, setEdges, resetHighlights]);

  // Filter by module
  const filterByModule = useCallback((moduleName: string | null) => {
    setSelectedModule(moduleName);

    if (moduleName) {
      const moduleNodeIds = new Set(
        nodes
          .filter(node => node.data.module === moduleName)
          .map(node => node.id)
      );

      setNodes(prevNodes =>
        prevNodes.map(n => ({
          ...n,
          style: {
            ...n.style,
            opacity: moduleNodeIds.has(n.id) ? 1 : 0.2,
          },
        }))
      );
    } else {
      resetHighlights();
    }
  }, [nodes, setNodes, resetHighlights]);

  const modules = useMemo(() => {
    return Array.from(new Set(nodes.map(node => node.data.module)));
  }, [nodes]);

  // Export functionality
  const handleExportCSV = useCallback(() => {
    const csvContent = [
      ['Task Name', 'Module', 'Week', 'Hours', 'Days', 'Status', 'Dependencies'].join(','),
      ...nodes.map(node => {
        const dependencies = edges
          .filter(edge => edge.target === node.id)
          .map(edge => nodes.find(n => n.id === edge.source)?.data.label)
          .filter(Boolean)
          .join('; ');

        return [
          `"${node.data.label}"`,
          `"${node.data.module}"`,
          node.data.week,
          node.data.hours,
          Math.ceil(node.data.hours / 8),
          `"${node.data.status}"`,
          `"${dependencies}"`
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `task-dependencies-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }, [nodes, edges]);

  return (
    <div className="h-full bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* Controls Panel */}
      <div className="border-b border-gray-200 p-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Task Dependencies</h3>
            <p className="text-sm text-gray-600">
              {nodes.length} tasks with dependency relationships
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Module Filter */}
            <select
              value={selectedModule || ''}
              onChange={(e) => filterByModule(e.target.value || null)}
              className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Modules</option>
              {modules.map(module => (
                <option key={module} value={module}>{module}</option>
              ))}
            </select>

            {/* Critical Path Toggle */}
            <button
              onClick={toggleCriticalPath}
              className={`text-xs px-3 py-1 rounded transition-colors ${
                showCriticalPath
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Critical Path
            </button>

            {/* Reset Button */}
            <button
              onClick={resetHighlights}
              className="text-xs px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors"
            >
              Reset View
            </button>

            {/* Fit View Button */}
            <button
              onClick={() => fitView()}
              className="text-xs px-3 py-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors"
            >
              Fit to Screen
            </button>

            {/* Export Button */}
            <button
              onClick={handleExportCSV}
              className="text-xs px-3 py-1 bg-white border border-gray-300 text-gray-600 rounded hover:bg-gray-50 hover:text-gray-900 transition-colors"
              title="Export dependency data as CSV"
            >
              <svg className="w-3 h-3 mr-1 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export CSV
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-gray-600">Completed</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <span className="text-gray-600">In Progress</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
            <span className="text-gray-600">Planned</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span className="text-gray-600">Delayed</span>
          </div>
        </div>
      </div>

      {/* React Flow */}
      <div className="flex-1 h-96">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodeClick={onNodeClick}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.1}
          maxZoom={2}
          defaultZoom={1}
        >
          <Controls />
          <MiniMap
            nodeStrokeColor="#374151"
            nodeColor="#9CA3AF"
            nodeBorderRadius={8}
            maskColor="rgba(0,0,0,0.1)"
          />
          <Background gap={20} size={1} />
        </ReactFlow>
      </div>
    </div>
  );
};

const DependencyView: React.FC<DependencyViewProps> = (props) => {
  return (
    <ReactFlowProvider>
      <DependencyViewContent {...props} />
    </ReactFlowProvider>
  );
};

export default DependencyView;