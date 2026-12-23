import { Menu, RefreshCw, Search, Cloud, HardDrive, Settings } from "lucide-react";
import type { SyncStatus } from "../types";

interface HeaderProps {
  search: string;
  onSearchChange: (value: string) => void;
  syncStatus: SyncStatus | null;
  syncing: boolean;
  isGasMode: boolean;
  onSync: () => void;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
}

export function Header({
  search,
  onSearchChange,
  syncStatus,
  syncing,
  isGasMode,
  onSync,
  onOpenSettings,
  onToggleSidebar,
}: HeaderProps) {
  const isSheets = syncStatus?.mode === "sheets";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 shadow-sm">
      <button
        type="button"
        onClick={onToggleSidebar}
        className="rounded-full p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        aria-label="メニューを開く"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-orange text-sm font-bold text-white shadow-sm">
          au
        </div>
        <div className="hidden sm:block">
          <h1 className="text-base font-semibold leading-tight text-slate-900">
            店舗運営タスク管理
          </h1>
          <p className="text-[11px] text-slate-500">北名古屋 / 茶屋</p>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-md flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="タスク・スタッフ・本文を検索"
          className="w-full rounded-full border border-slate-200 bg-slate-100 py-2 pl-9 pr-4 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-brand-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
        />
      </div>

      <div className="flex items-center gap-2">
        <span
          title={syncStatus?.last_sync_message ?? ""}
          className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium md:inline-flex ${
            isSheets
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-slate-50 text-slate-600"
          }`}
        >
          {isSheets ? (
            <Cloud className="h-3.5 w-3.5" />
          ) : (
            <HardDrive className="h-3.5 w-3.5" />
          )}
          {isSheets ? "シート同期有効" : "ローカル保存"}
        </span>

        <button
          type="button"
          onClick={onSync}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">{isGasMode ? "再読込" : "同期"}</span>
        </button>

        {isGasMode && (
          <button
            type="button"
            onClick={onOpenSettings}
            title="GAS接続設定"
            className="rounded-full border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50"
          >
            <Settings className="h-4 w-4" />
          </button>
        )}
      </div>
    </header>
  );
}
