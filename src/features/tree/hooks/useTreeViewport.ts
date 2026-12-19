import { useEffect, useEffectEvent, useRef } from "react";
import { getNodesBounds, useReactFlow } from "@xyflow/react";
import type { Person } from "@/domain/people/person.mts";
import type { FamilyNode } from "../components/PersonNode.tsx";
import type { XYPosition } from "@xyflow/react";
import { W, H } from "../layout/layout.mts";

export function useTreeViewport(
  nodes: FamilyNode[],
  visible: Person[],
  route: object | null,
  hidden: boolean,
) {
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
  // Read current node bounds without resetting zoom when highlights change.
  const fitOnResize = useEffectEvent(() => fit(false));
  useEffect(() => {
    const observer = new ResizeObserver(() => fitOnResize());
    if (canvas.current) observer.observe(canvas.current);
    return () => observer.disconnect();
  }, [visible, route, hidden]);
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
  return { canvas, fit, centerPerson };
}
