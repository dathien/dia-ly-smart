import { useCallback, useEffect, useState } from 'react';

export type WorkspaceDeviceClass = 'desktop' | 'tablet' | 'mobile';
export type MobileSheetHeight = 'compact' | 'medium' | 'tall';

const STORAGE_PREFIX = 'geosmart_sim_workspace_v2';

function detectDeviceClass(): WorkspaceDeviceClass {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w >= 1200) return 'desktop';
  if (w >= 768) return 'tablet';
  return 'mobile';
}

function loadSavedPanelOpen(device: WorkspaceDeviceClass): boolean {
  const fallback = device === 'desktop';
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}_panel_${device}`);
    if (raw === '1') return true;
    if (raw === '0') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

function savePanelOpen(device: WorkspaceDeviceClass, open: boolean) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}_panel_${device}`, open ? '1' : '0');
  } catch {
    // ignore storage quota restrictions
  }
}

function loadSavedMobileHeight(): MobileSheetHeight {
  if (typeof window === 'undefined') return 'medium';
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}_mobile_sheet`);
    if (raw === 'compact' || raw === 'medium' || raw === 'tall') return raw;
    return 'medium';
  } catch {
    return 'medium';
  }
}

export interface ResponsiveLayoutState {
  deviceClass: WorkspaceDeviceClass;
  isDesktop: boolean;
  isTablet: boolean;
  isMobile: boolean;
  controlsOpen: boolean;
  modelExpanded: boolean;
  mobileSheetHeight: MobileSheetHeight;
  setControlsOpen: (open: boolean) => void;
  toggleControls: () => void;
  expandModel: () => void;
  restoreLayout: () => void;
  setMobileSheetHeight: (h: MobileSheetHeight) => void;
  cycleMobileSheetHeight: () => void;
}

/**
 * ResponsiveLayoutManager hook
 * Coordinates responsive breakpoints (>=1200px desktop, 768-1199px tablet, <768px mobile),
 * remembers control panel visibility per device class, and controls expand/restore workspace actions
 * without unmounting 2D/3D canvases or losing simulation state.
 */
export function useResponsiveLayoutManager(): ResponsiveLayoutState {
  const [deviceClass, setDeviceClass] = useState<WorkspaceDeviceClass>(() => detectDeviceClass());
  const [controlsOpen, setControlsOpenState] = useState<boolean>(() =>
    loadSavedPanelOpen(detectDeviceClass())
  );
  const [modelExpanded, setModelExpanded] = useState<boolean>(false);
  const [mobileSheetHeight, setMobileSheetHeightState] = useState<MobileSheetHeight>(() =>
    loadSavedMobileHeight()
  );

  useEffect(() => {
    const handleResize = () => {
      const next = detectDeviceClass();
      setDeviceClass((prev) => {
        if (prev !== next) {
          setControlsOpenState(loadSavedPanelOpen(next));
          if (next !== 'desktop') {
            setModelExpanded(false);
          }
        }
        return next;
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const setControlsOpen = useCallback(
    (open: boolean) => {
      setControlsOpenState(open);
      savePanelOpen(deviceClass, open);
      if (open) {
        setModelExpanded(false);
      }
    },
    [deviceClass]
  );

  const toggleControls = useCallback(() => {
    setControlsOpen(!controlsOpen);
  }, [controlsOpen, setControlsOpen]);

  const expandModel = useCallback(() => {
    setModelExpanded(true);
    setControlsOpenState(false);
    savePanelOpen(deviceClass, false);
  }, [deviceClass]);

  const restoreLayout = useCallback(() => {
    setModelExpanded(false);
    const defaultOpen = deviceClass === 'desktop';
    setControlsOpenState(defaultOpen);
    savePanelOpen(deviceClass, defaultOpen);
  }, [deviceClass]);

  const setMobileSheetHeight = useCallback((h: MobileSheetHeight) => {
    setMobileSheetHeightState(h);
    try {
      localStorage.setItem(`${STORAGE_PREFIX}_mobile_sheet`, h);
    } catch {
      // ignore storage errors
    }
  }, []);

  const cycleMobileSheetHeight = useCallback(() => {
    const order: MobileSheetHeight[] = ['compact', 'medium', 'tall'];
    const idx = order.indexOf(mobileSheetHeight);
    setMobileSheetHeight(order[(idx + 1) % order.length]);
  }, [mobileSheetHeight, setMobileSheetHeight]);

  return {
    deviceClass,
    isDesktop: deviceClass === 'desktop',
    isTablet: deviceClass === 'tablet',
    isMobile: deviceClass === 'mobile',
    controlsOpen,
    modelExpanded,
    mobileSheetHeight,
    setControlsOpen,
    toggleControls,
    expandModel,
    restoreLayout,
    setMobileSheetHeight,
    cycleMobileSheetHeight,
  };
}
