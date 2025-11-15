import { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import type { Core, EventObject } from 'cytoscape';
import type { GraphEdge, GraphNode } from '../types';
import { formatRelativeEdited } from '../utils/graphUtils';

interface GraphCanvasProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  isLoading: boolean;
  statusMessage?: string | null;
}

interface TooltipState {
  x: number;
  y: number;
  title: string;
  lastEdited: string;
  property?: string | null;
}

const getPrimaryProperty = (properties: Record<string, any>): string | null => {
  for (const [name, value] of Object.entries(properties || {})) {
    if (value?.type === 'status' && value.status?.name) {
      return `${name}: ${value.status.name}`;
    }
    if (value?.type === 'select' && value.select?.name) {
      return `${name}: ${value.select.name}`;
    }
    if (value?.type === 'multi_select' && Array.isArray(value.multi_select) && value.multi_select.length) {
      const labels = value.multi_select.map((option: any) => option.name).filter(Boolean);
      if (labels.length) {
        return `${name}: ${labels.join(', ')}`;
      }
    }
  }
  return null;
};

const GraphCanvas = ({ nodes, edges, isLoading, statusMessage }: GraphCanvasProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const cy = cytoscape({
      container: containerRef.current,
      elements: [],
      style: [
        {
          selector: 'node',
          style: {
            width: 'data(size)',
            height: 'data(size)',
            'background-color': '#FFFFFF',
            'border-color': '#222222',
            'border-width': 1.25,
            label: 'data(label)',
            color: '#111111',
            'font-size': 13,
            'font-weight': 500,
            'text-wrap': 'wrap',
            'text-max-width': '120px',
            'text-valign': 'center',
            'text-halign': 'center',
          },
        },
        {
          selector: 'node.highlighted',
          style: {
            'border-color': '#0A84FF',
            'border-width': 2,
          },
        },
        {
          selector: 'node.faded',
          style: {
            opacity: 0.25,
          },
        },
        {
          selector: 'edge',
          style: {
            width: 1,
            'line-color': '#DDDDDD',
            'curve-style': 'bezier',
            'target-arrow-shape': 'none',
          },
        },
        {
          selector: 'edge.highlighted',
          style: {
            'line-color': '#AAAAAA',
            width: 1.5,
          },
        },
        {
          selector: 'edge.faded',
          style: {
            opacity: 0.25,
          },
        },
      ],
      wheelSensitivity: 0.2,
      minZoom: 0.2,
      maxZoom: 2,
      autoungrabify: true,
      textureOnViewport: true,
    });

    const clearHighlight = () => {
      cy.nodes().removeClass('highlighted faded');
      cy.edges().removeClass('highlighted faded');
    };

    const handleMouseOver = (event: EventObject) => {
      const node = event.target;
      cy.nodes().addClass('faded');
      cy.edges().addClass('faded');
      node.removeClass('faded').addClass('highlighted');
      node
        .connectedEdges()
        .removeClass('faded')
        .addClass('highlighted');
      node.connectedEdges().connectedNodes().removeClass('faded');
      const metadata = node.data('metadata') as GraphNode['data']['metadata'];
      setTooltip({
        x: event.renderedPosition.x,
        y: event.renderedPosition.y,
        title: metadata.title,
        lastEdited: formatRelativeEdited(metadata.lastEdited),
        property: getPrimaryProperty(metadata.properties),
      });
    };

    const handleMouseOut = () => {
      clearHighlight();
      setTooltip(null);
    };

    const handleTap = (event: EventObject) => {
      const metadata = event.target.data('metadata') as GraphNode['data']['metadata'];
      if (metadata?.url) {
        window.open(metadata.url, '_blank', 'noopener,noreferrer');
      }
    };

    cy.on('mouseover', 'node', handleMouseOver);
    cy.on('mouseout', 'node', handleMouseOut);
    cy.on('tap', 'node', handleTap);

    cyRef.current = cy;

    return () => {
      cy.off('mouseover', 'node', handleMouseOver);
      cy.off('mouseout', 'node', handleMouseOut);
      cy.off('tap', 'node', handleTap);
      cy.destroy();
      cyRef.current = null;
    };
  }, []);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.stop();
    cy.elements().remove();
    setTooltip(null);
    if (!nodes.length) {
      cy.resize();
      return;
    }
    cy.add([...nodes, ...edges]);
    const layout = cy.layout({
      name: 'cose',
      animate: nodes.length < 100,
      animationDuration: 600,
      fit: true,
      padding: 80,
      idealEdgeLength: 120,
      nodeRepulsion: () => 4000,
      gravity: 0.8,
    });
    layout.run();
  }, [nodes, edges]);

  const handleFit = () => {
    const cy = cyRef.current;
    if (!cy || !cy.elements().length) return;
    cy.fit(undefined, 60);
  };

  return (
    <div className="graph-container">
      <div className="graph-controls">
        <button onClick={handleFit} disabled={!nodes.length}>
          Fit to view
        </button>
      </div>
      <div ref={containerRef} className="graph-canvas" />
      {tooltip && (
        <div
          className="graph-tooltip"
          style={{ left: tooltip.x, top: tooltip.y }}
          data-testid="graph-tooltip"
        >
          <p className="title">{tooltip.title}</p>
          <p className="meta">Edited {tooltip.lastEdited}</p>
          {tooltip.property && <p className="property">{tooltip.property}</p>}
        </div>
      )}
      {(statusMessage || isLoading) && (
        <div className="graph-status">
          <p>{statusMessage || 'Building graph...'}</p>
        </div>
      )}
    </div>
  );
};

export default GraphCanvas;
