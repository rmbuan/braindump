"use client";

import { useTRPC } from "@trpc/react-query";
import { useRef, useEffect, useState } from "react";
import * as d3 from "d3";

interface GraphNode {
  id: string;
  label: string;
  domain: string;
  tags: string[];
}

interface GraphLink {
  source: string;
  target: string;
}

export default function GraphPage() {
  const trpc = useTRPC();
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  const { data: graphData, isLoading } = trpc.links.graphData.useQuery();

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };
    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  useEffect(() => {
    if (!graphData || !svgRef.current) return;

    const { nodes, links: linkData } = graphData;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = dimensions.width;
    const height = dimensions.height;

    const simulation = d3
      .forceSimulation(nodes as d3.SimulationNodeDatum[])
      .force(
        "link",
        d3.forceLink(linkData).id((d: any) => d.id).distance(100)
      )
      .force("charge", d3.forceManyBody().strength(-200))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius(40));

    const link = svg
      .selectAll(".link")
      .data(linkData)
      .join("line")
      .attr("class", "link")
      .attr("stroke", "#999")
      .attr("stroke-opacity", 0.4)
      .attr("stroke-width", 1.5);

    const node = svg
      .selectAll(".node")
      .data(nodes)
      .join("g")
      .attr("class", "node")
      .call(
        d3
          .drag()
          .on("start", (event, d) => {
            d.fx = d.x;
            d.fy = d.y;
          })
          .on("drag", (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
      );

    node
      .append("circle")
      .attr("r", 20)
      .attr("fill", (d: GraphNode) => {
        const colors: Record<string, string> = {
          github: "#24292e",
          youtube: "#FF0000",
          default: "#7c3aed",
        };
        return colors[d.domain?.toLowerCase()] || colors.default;
      })
      .attr("stroke", "#fff")
      .attr("stroke-width", 2);

    node
      .append("text")
      .attr("x", 0)
      .attr("y", 35)
      .attr("text-anchor", "middle")
      .attr("fill", "currentColor")
      .attr("font-size", "10px")
      .text((d: GraphNode) => d.label.slice(0, 20));

    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      node.attr("transform", (d: any) => `translate(${d.x},${d.y})`);
    });

    return () => simulation.stop();
  }, [graphData, dimensions]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Knowledge Graph</h1>
        <p className="text-muted-foreground">
          Drag nodes to rearrange. Links show manual backlinks.
        </p>
      </div>

      <div
        ref={containerRef}
        className="border border-border rounded-xl overflow-hidden bg-card h-[600px]"
      >
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">Loading graph...</p>
          </div>
        ) : (
          <svg ref={svgRef} width={dimensions.width} height={dimensions.height} />
        )}
      </div>
    </div>
  );
}
