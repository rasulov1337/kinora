import { useEffect, useEffectEvent, useRef, useReducer } from "react";
import { getNodesBounds, useReactFlow } from "@xyflow/react";
import type { FamilyNode } from "../components/PersonNode.tsx";
import type { XYPosition } from "@xyflow/react";
import { W, H } from "../layout/layout.mts";

export function useTreeViewport(nodes: FamilyNode[]) {
  const [fitRequest, requestFit] = useReducer((n: number) => n + 1, 0);
  const flow = useReactFlow();
  const canvas = useRef<HTMLElement>(null);
  function fit(animate = true) {
    if (!nodes.length || !canvas.current) return;
    const { clientWidth: w, clientHeight: h } = canvas.current;
    const bounds = getNodesBounds(nodes);
    const reserve = h > 350 ? 72 : 42;
    const zoom = Math.max(
      0.03,
      Math.min(1, (w - 40) / bounds.width, (h - reserve - 44) / bounds.height),
    );
    flow.setViewport(
      {
        zoom,
        x: w / 2 - (bounds.x + bounds.width / 2) * zoom,
        y: (h - reserve) / 2 - (bounds.y + bounds.height / 2) * zoom,
      },
      {
        duration:
          animate && !matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 220
            : 0,
      },
    );
  }
  // A new observer fires immediately. Keep it mounted across profile edits.
  const fitCurrentTree = useEffectEvent(() => fit(false));
  useEffect(() => {
    const observer = new ResizeObserver(() => fitCurrentTree());
    if (canvas.current) observer.observe(canvas.current);
    return () => observer.disconnect();
  }, []);
  const hasNodes = nodes.length > 0;
  useEffect(() => {
    if (hasNodes) fitCurrentTree();
  }, [fitRequest, hasNodes]);
  function centerPerson(center: XYPosition) {
    if (!canvas.current) return;
    if (canvas.current.clientWidth > 760 && flow.getZoom() >= 0.65) {
      fit();
      return;
    }
    requestAnimationFrame(() =>
      flow.setCenter(center.x + W / 2, center.y + H / 2, {
        zoom: 1.25,
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 280,
      }),
    );
  }
  return { canvas, fit, centerPerson, requestFit };
}
