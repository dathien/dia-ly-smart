import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset?: () => void },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; onReset?: () => void }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Đã xảy ra lỗi hiển thị trong phân hệ này.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('GeoSmart ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
          <AlertTriangle className="mx-auto h-12 w-12 text-amber-600" />
          <h2 className="mt-3 text-xl font-bold text-slate-900">
            Phân hệ tạm gián đoạn hiển thị
          </h2>
          <p className="mt-2 text-[15px] text-slate-600">{this.state.message}</p>
          <button
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onReset?.();
            }}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B3B60] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
          >
            <RotateCcw className="h-4 w-4" />
            Khôi phục & Quay về trang chính
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
