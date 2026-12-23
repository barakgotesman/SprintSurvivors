import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { ui } from '@/strings';

/** Props for the error boundary. */
interface ErrorBoundaryProps {
  readonly children: ReactNode;
  /** Called when the player taps "Back to menu". */
  readonly onReset: () => void;
}

/** What the boundary remembers. */
interface ErrorBoundaryState {
  readonly failed: boolean;
}

/**
 * Catches a crash anywhere in the screens below it and shows a friendly screen with a way back,
 * instead of leaving a blank page. (Engine errors are handled separately by the run screen.)
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = { failed: false };

  /**
   * Marks the boundary as failed when a child throws.
   *
   * @returns The new state.
   */
  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  /**
   * Logs the crash for the developer console.
   *
   * @param error - What was thrown.
   * @param info - Where in the component tree it happened.
   */
  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Screen crashed', error, info.componentStack);
  }

  /**
   * Draws the children, or the error screen after a crash.
   *
   * @returns The rendered tree.
   */
  public override render(): ReactNode {
    if (!this.state.failed) {
      return this.props.children;
    }
    return (
      <main className="mx-auto flex h-full w-full max-w-[430px] flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="font-display text-3xl">{ui.errors.title}</h1>
        <p className="text-base font-semibold text-muted">{ui.errors.body}</p>
        <button
          type="button"
          onClick={() => {
            this.setState({ failed: false });
            this.props.onReset();
          }}
          className="min-h-12 w-full rounded-xl bg-gradient-to-b from-gold-light to-gold px-6 pt-2.5 pb-2 font-display text-2xl text-gold-ink"
        >
          {ui.errors.back}
        </button>
      </main>
    );
  }
}
