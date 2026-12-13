export interface ControlDockProps {
  activeSession: number;
  explodeActive: boolean;
  xrayActive: boolean;
  onSelectSession: (index: number) => void;
  onToggleExplode: () => void;
  onToggleXray: () => void;
}
