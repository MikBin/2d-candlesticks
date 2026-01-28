import { ViewState } from '../types/index';

/**
 * Handles ViewState updates based on inputs.
 */

export const handleZoom = (
  currentView: ViewState,
  delta: number, // +1 or -1 usually
  zoomSpeed: number = 0.1
): ViewState => {
  const newZoom = currentView.zoom * (1 - delta * zoomSpeed);
  // Clamp zoom?
  const clampedZoom = Math.max(0.1, Math.min(newZoom, 50));

  return {
    ...currentView,
    zoom: clampedZoom
  };
};

export const handlePan = (
  currentView: ViewState,
  deltaX: number,
  deltaY: number
): ViewState => {
  // Pan X: Modify Offset.
  // DeltaX is in pixels. Offset is in World Units.
  // Move offset by (Pixels / Zoom).

  const offsetChange = deltaX / currentView.zoom;

  return {
    ...currentView,
    offset: currentView.offset - offsetChange, // Drag left -> Move view right (increase offset)
    panY: currentView.panY + deltaY
  };
};
