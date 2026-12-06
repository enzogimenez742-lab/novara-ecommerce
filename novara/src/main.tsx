import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { seedDemoAccounts } from '@/services/auth';
import './index.css';

interface BoundaryState {
  error: Error | null;
}

/** Último recurso: evita una pantalla en blanco si un componente falla en tiempo de ejecución. */
class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('NOVARA: error no controlado', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-2xl font-bold">Algo salió mal</p>
        <p className="mt-3 text-ink-500">Recargá la página para continuar. Si el problema persiste, restablecé los datos demo desde el panel.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-8 rounded-full bg-violet-600 px-6 py-3 text-sm font-medium text-white hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
        >
          Recargar
        </button>
      </div>
    );
  }
}

async function bootstrap() {
  try {
    await seedDemoAccounts();
  } catch (err) {
    // Sin cuentas demo la tienda sigue funcionando para compras como invitado.
    console.error('NOVARA: no se pudieron crear las cuentas demo', err);
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ErrorBoundary>
    </StrictMode>,
  );
}

void bootstrap();
