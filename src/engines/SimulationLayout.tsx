import React from 'react';
import { SimulationWorkspace } from './workspace/SimulationWorkspace';

interface SimulationLayoutProps {
  onOpenPresentation?: () => void;
  onChooseAnotherModel?: () => void;
}

/**
 * SimulationLayout
 * Standardized entry wrapper delegating to the unified SimulationWorkspace architecture
 * so every simulation across Grades 10, 11, and 12 shares one consistent workspace.
 */
export const SimulationLayout: React.FC<SimulationLayoutProps> = ({
  onOpenPresentation,
  onChooseAnotherModel,
}) => {
  return (
    <SimulationWorkspace
      onOpenPresentation={onOpenPresentation}
      onChooseAnotherModel={onChooseAnotherModel}
    />
  );
};
