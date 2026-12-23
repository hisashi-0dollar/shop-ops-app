import {
  CheckCircle2,
  ListTodo,
  PlayCircle,
  Plus,
  Store,
  Tag,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  STORES,
  type CategoryType,
  type StoreType,
  type ViewMode,
} from "../types";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  selectedStore: StoreType;
  onStoreChange: (store: StoreType) => void;
  selectedCategory: CategoryType | "すべて";
  onCategoryChange: (category: CategoryType | "すべて") => void;
  onOpenAddModal: () => void;
  counts: {
    未対応: number;
    共有済: number;
    未共有: number;
    返信履歴: number;
  };
}

export function Sidebar({
  open,
  onClose,
  viewMode,
  onViewModeChange,
  selectedStore,
  onStoreChange,
  selectedCategory,
  onCategoryChange,
  onOpenAddModal,
  counts,
}: SidebarProps) {
  const navItemClass = (active: boolean) =>
    `flex w-full items-center justify-between rounded-r-full px-4 py-2 text-sm font-medium transition ${
      active
        ? "bg-blue-50 text-brand-blue"
        : "text-slate-700 hover:bg-slate-100"
    }`;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white pt-4 transition-transform lg:static lg:z-0 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-3 flex items-center justify-between px-4 lg:hidden">
          <span className="text-sm font-semibold text-slate-800">メニュー</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 pb-4">
          <button
            type="button"
            onClick={() => {
              onOpenAddModal();
              onClose();
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-md ring-1 ring-slate-200 transition hover:bg-slate-50 hover:shadow-lg"
          >
            <Plus className="h-4 w-4 text-brand-blue" />
            <span>タスクを追加</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto pr-3">
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onViewModeChange("active");
                onClose();
              }}
              className={navItemClass(viewMode === "active")}
            >
              <span className="flex items-center gap-2.5">
                <ListTodo className="h-4 w-4" />
                未対応タスク
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                {counts.未対応}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onViewModeChange("completed");
                onClose();
              }}
              className={navItemClass(viewMode === "completed")}
            >
              <span className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4" />
                処理済み履歴
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                {counts.共有済 + counts.未共有}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onViewModeChange("jobs");
                onClose();
              }}
              className={navItemClass(viewMode === "jobs")}
            >
              <span className="flex items-center gap-2.5">
                <PlayCircle className="h-4 w-4" />
                データ収集・生成
              </span>
              <span className="text-[11px] font-normal text-slate-400">
                1〜7
              </span>
            </button>
          </div>

          <div className="mt-6">
            <div className="mb-1.5 flex items-center gap-1.5 px-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Store className="h-3.5 w-3.5" />
              店舗
            </div>
            <div className="space-y-0.5">
              {STORES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => {
                    onStoreChange(s.value);
                    if (viewMode === "jobs") onViewModeChange("active");
                    onClose();
                  }}
                  className={navItemClass(
                    viewMode !== "jobs" && selectedStore === s.value
                  )}
                >
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 pb-6">
            <div className="mb-1.5 flex items-center gap-1.5 px-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Tag className="h-3.5 w-3.5" />
              カテゴリ
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onCategoryChange("すべて");
                  if (viewMode === "jobs") onViewModeChange("active");
                  onClose();
                }}
                className={navItemClass(
                  viewMode !== "jobs" && selectedCategory === "すべて"
                )}
              >
                <span>すべて</span>
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    onCategoryChange(cat);
                    if (viewMode === "jobs") onViewModeChange("active");
                    onClose();
                  }}
                  className={navItemClass(
                    viewMode !== "jobs" && selectedCategory === cat
                  )}
                >
                  <span>{cat}</span>
                </button>
              ))}
            </div>
          </div>
        </nav>

        <div className="border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500">
          <div className="flex justify-between">
            <span>共有済</span>
            <span className="font-medium text-emerald-700">{counts.共有済}件</span>
          </div>
          <div className="mt-0.5 flex justify-between">
            <span>未共有（スキップ）</span>
            <span className="font-medium text-amber-700">{counts.未共有}件</span>
          </div>
          <div className="mt-0.5 flex justify-between">
            <span>蓄積返信履歴</span>
            <span className="font-medium text-slate-700">{counts.返信履歴}件</span>
          </div>
        </div>
      </aside>
    </>
  );
}
