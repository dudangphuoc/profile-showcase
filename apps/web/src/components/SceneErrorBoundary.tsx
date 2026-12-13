import { Component } from 'react';
import type { ReactNode } from 'react';

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  failed: boolean;
}

export class SceneErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  public constructor(props: BoundaryProps) {
    super(props);
    this.state = { failed: false };
  }

  public static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  public override render(): ReactNode {
    if (this.state.failed) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
