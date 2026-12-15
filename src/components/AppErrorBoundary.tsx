import { Component, type ErrorInfo, type ReactNode } from 'react';
import { normalizeError } from '../lib/errors';
import { routeToHash } from '../lib/routes';
import { AppErrorPage } from './AppErrorPage';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

/**
 * Catches render and lifecycle errors anywhere below the app root and swaps in
 * the full-page fallback. Reload retries the app; going back to the gallery also
 * resets the boundary, and a browser back/forward hash change does the same.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return { error: normalizeError(error) };
  }

  componentDidMount(): void {
    window.addEventListener('hashchange', this.handleHashChange);
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error('TesselMapper crashed while rendering:', normalizeError(error), info.componentStack);
  }

  componentWillUnmount(): void {
    window.removeEventListener('hashchange', this.handleHashChange);
  }

  private handleHashChange = (): void => {
    if (this.state.error) this.setState({ error: null });
  };

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleBackToGallery = (): void => {
    const galleryHash = routeToHash('maps');
    if (window.location.hash !== galleryHash) window.location.hash = galleryHash;
    this.setState({ error: null });
  };

  render(): ReactNode {
    if (this.state.error) {
      return (
        <AppErrorPage
          error={this.state.error}
          onReload={this.handleReload}
          onBackToGallery={this.handleBackToGallery}
        />
      );
    }
    return this.props.children;
  }
}
