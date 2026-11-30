import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../core/OfflineManager';
import { MainRoute } from '../core/types';

interface FooterProps {
  onNavigate: (route: MainRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const isOnline = useOnlineStatus();

  return (
    <footer className="border-t border-[#DCE5F0] bg-white text-[#50607A]">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6">
        <div className="min-w-0 text-center sm:text-left">
          <p className="text-[15px] font-bold text-[#0B3954]">
            GEO SMART 2D & 3D — Khám phá Trái Đất – Hiểu thế giới.
          </p>
          <p className="mt-1 text-[15px] text-[#50607A]">
            Copyright © 2026 – Phát triển bởi Thầy Hồ Nguyễn Đa Thiện
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-[15px]">
          <button
            onClick={() => onNavigate('guide')}
            className="font-medium text-[#172B4D] hover:text-[#0B3954] hover:underline"
          >
            Hướng dẫn sử dụng
          </button>
          <span className="text-slate-300">·</span>
          <button
            onClick={() => onNavigate('exam-studio')}
            className="font-medium text-[#172B4D] hover:text-[#0B3954] hover:underline"
          >
            Tiêu chuẩn 2026
          </button>
          <span className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            {isOnline ? (
              <>
                <Wifi className="h-4 w-4 text-emerald-600" />
                <span>Trực tuyến</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 text-amber-600" />
                <span>Chế độ Offline</span>
              </>
            )}
          </span>
        </div>
      </div>
    </footer>
  );
};
