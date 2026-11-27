export interface ManagedLabelInput {
  id: string;
  text: string;
  anchorX: number;
  anchorY: number;
  group: string;
  priority: number; // higher wins collisions
  isSelected?: boolean;
  widthEstimate?: number;
  heightEstimate?: number;
}

export interface ManagedLabelOutput extends ManagedLabelInput {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  needsLeader: boolean;
}

/**
 * GlobalLabelManager
 * Resolves 2D/3D/GIS label collisions, prioritizes selected objects,
 * clamps within viewport bounds, computes leader line offsets, and hides
 * lower-priority secondary labels when density is too high.
 */
export function resolveLabelLayout(
  inputs: ManagedLabelInput[],
  bounds: { width: number; height: number; padding?: number },
  options: {
    enabledGroups?: Set<string>;
    scale?: number;
    maxVisible?: number;
  } = {}
): ManagedLabelOutput[] {
  const pad = bounds.padding ?? 12;
  const scale = options.scale ?? 1;
  const maxVisible = options.maxVisible ?? 16;

  // Sort: selected first, then descending priority
  const sorted = [...inputs].sort((a, b) => {
    if (a.isSelected && !b.isSelected) return -1;
    if (!a.isSelected && b.isSelected) return 1;
    return b.priority - a.priority;
  });

  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const results: ManagedLabelOutput[] = [];
  let visibleCount = 0;

  const overlaps = (x: number, y: number, w: number, h: number) => {
    const gap = 6;
    return placed.some(
      (p) =>
        x < p.x + p.w + gap &&
        x + w + gap > p.x &&
        y < p.y + p.h + gap &&
        y + h + gap > p.y
    );
  };

  // Candidate offsets around anchor (spiral ring)
  const offsets: [number, number][] = [
    [0, -28],
    [18, -32],
    [-18, -32],
    [0, 26],
    [48, -16],
    [-48, -16],
    [32, 28],
    [-32, 28],
    [0, -54],
    [0, 50],
    [76, 0],
    [-76, 0],
  ];

  for (const item of sorted) {
    const groupAllowed = !options.enabledGroups || options.enabledGroups.has(item.group);
    const fontSize = Math.max(15, Math.round(15 * scale));
    const width = Math.max(
      item.widthEstimate ?? Math.round(item.text.length * (fontSize * 0.58) + 22),
      72
    );
    const height = Math.max(item.heightEstimate ?? Math.round(fontSize + 14), 30);

    if (!groupAllowed || (!item.isSelected && visibleCount >= maxVisible)) {
      results.push({
        ...item,
        x: item.anchorX,
        y: item.anchorY,
        width,
        height,
        visible: false,
        needsLeader: false,
      });
      continue;
    }

    let chosenX = item.anchorX - width / 2;
    let chosenY = item.anchorY - height - 10;
    let found = false;

    for (const [ox, oy] of offsets) {
      let cx = item.anchorX + ox - width / 2;
      let cy = item.anchorY + oy - height / 2;
      // Clamp within viewport
      cx = Math.max(pad, Math.min(bounds.width - width - pad, cx));
      cy = Math.max(pad, Math.min(bounds.height - height - pad, cy));

      if (!overlaps(cx, cy, width, height)) {
        chosenX = cx;
        chosenY = cy;
        found = true;
        break;
      }
    }

    if (!found && item.isSelected) {
      // Selected object always shown clamped
      chosenX = Math.max(pad, Math.min(bounds.width - width - pad, item.anchorX - width / 2));
      chosenY = Math.max(pad, Math.min(bounds.height - height - pad, item.anchorY - height - 14));
      found = true;
    }

    if (found) {
      placed.push({ x: chosenX, y: chosenY, w: width, h: height });
      visibleCount += 1;
      const centerX = chosenX + width / 2;
      const centerY = chosenY + height / 2;
      const dist = Math.hypot(centerX - item.anchorX, centerY - item.anchorY);
      results.push({
        ...item,
        x: chosenX,
        y: chosenY,
        width,
        height,
        visible: true,
        needsLeader: dist > 18,
      });
    } else {
      results.push({
        ...item,
        x: chosenX,
        y: chosenY,
        width,
        height,
        visible: false,
        needsLeader: false,
      });
    }
  }

  return results;
}
