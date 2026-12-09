import { Component, type ErrorInfo, type ReactNode } from 'react';
interface Props {
  children: ReactNode;
}
interface State {
  failed: boolean;
}
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };
  static getDerivedStateFromError(): State {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('OpenDesk view failed', error, info);
  }
  render() {
    return this.state.failed ? (
      <main className="content" role="alert">
        <h1>Something went wrong</h1>
        <p>Your files are stored on this device. Reload to try again.</p>
        <button className="primary-button" onClick={() => window.location.reload()}>
          Reload OpenDesk
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
