import { Component } from 'react';

export default class ErrorBoundary extends Component {
    state = { error: null };

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, info) {
        console.error('UI crashed:', error, info.componentStack);
    }

    render() {
        if (!this.state.error) return this.props.children;

        return (
            <div className="flex min-h-dvh items-center justify-center bg-slate-50 p-6">
                <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
                    <h1 className="text-xl font-bold text-slate-900">Something went wrong</h1>
                    <p className="mt-2 text-sm text-slate-500">
                        The page hit an unexpected error. Reloading usually fixes it.
                    </p>
                    <pre className="mt-4 max-h-32 overflow-auto rounded-xl bg-slate-50 p-3 text-left text-xs text-red-600">
                        {String(this.state.error?.message || this.state.error)}
                    </pre>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="mt-5 rounded-xl bg-primary-600 px-5 py-3 font-semibold text-white hover:bg-primary-700"
                    >
                        Reload page
                    </button>
                </div>
            </div>
        );
    }
}