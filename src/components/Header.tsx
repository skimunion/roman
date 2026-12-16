import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Users,
  CalendarDays,
  Printer,
  Download,
  RotateCcw,
  LogIn,
  LogOut,
  Cloud
} from 'lucide-react';

interface HeaderProps {
  currentWeekMonday: Date;
  formattedRange: string;
  weekNumber: number;
  year: number;
  totalManHours: number;
  totalSquareMeters: number;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onToday: () => void;
  onOpenDatePicker: () => void;
  onOpenAddEntry: () => void;
  onOpenRoster: () => void;
  onPrint: () => void;
  onExportCSV: () => void;
  onResetToPhoto: () => void;
  employeesCount?: number;
  syncUserEmail?: string | null;
  authLoading?: boolean;
  onSignIn?: () => void;
  onSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  formattedRange,
  weekNumber,
  totalManHours,
  totalSquareMeters,
  onPrevWeek,
  onNextWeek,
  onToday,
  onOpenDatePicker,
  onOpenAddEntry,
  onOpenRoster,
  onPrint,
  onExportCSV,
  onResetToPhoto,
  employeesCount = 8,
  syncUserEmail,
  authLoading = false,
  onSignIn,
  onSignOut,
}) => {
  return (
    <header className="bg-[#0b1224] border-b border-slate-800 text-white sticky top-0 z-30 shadow-xl">
      {/* Top Branding & Main Controls */}
      <div className="w-full max-w-[1700px] mx-auto px-3 sm:px-4 py-1.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          {/* Logo & App Title */}
          <div className="flex items-center space-x-2 min-w-0 shrink">
            <div className="h-9 w-9 rounded-xl bg-white/95 border border-amber-500/40 p-0.5 flex items-center justify-center shadow-lg shadow-amber-500/15 overflow-hidden shrink-0">
              <img
                src="./logo.png"
                alt="CICWMA Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-1.5 whitespace-nowrap">
                  <span className="text-amber-400">CICWMA</span>
                  <span className="text-[10px] uppercase px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                    Табель обліку
                  </span>
                </h1>
              </div>
              <p className="text-[11px] text-slate-400 truncate max-w-[260px] 2xl:max-w-none" title="Незалежний облік людино-годин та збудованих м² за об'єктами">
                Незалежний облік людино-годин та збудованих м² за об'єктами
              </p>
            </div>
          </div>

          {/* Week Navigation Controls */}
          <div className="flex items-center gap-0.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800 shadow-sm self-start lg:self-center max-w-full lg:shrink-0">
            <button
              onClick={onPrevWeek}
              aria-label="Попередній тиждень"
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
              title="Попередній тиждень"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={onToday}
              className="px-2 py-1 text-[11px] font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Перейти на поточний тиждень"
            >
              Сьогодні
            </button>

            <button
              onClick={onOpenDatePicker}
              className="px-2 py-1 text-[11px] sm:text-xs font-medium rounded-lg hover:bg-slate-800 text-amber-300 flex items-center gap-1.5 transition-colors cursor-pointer min-w-0 sm:whitespace-nowrap"
              title="Обрати дату або тиждень"
            >
              <CalendarDays className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate sm:overflow-visible">
                Тиждень {weekNumber} • <strong className="text-white">{formattedRange}</strong>
              </span>
            </button>

            <button
              onClick={onNextWeek}
              aria-label="Наступний тиждень"
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
              title="Наступний тиждень"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Action Buttons & Totals */}
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-1 shrink-0">
            <button
              onClick={onOpenRoster}
              className="px-2 py-1 text-[11px] font-semibold rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
              title={`Керування списком працівників (${employeesCount} майстрів)`}
            >
              <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Бригада ({employeesCount})</span>
            </button>

            <button
              onClick={onExportCSV}
              className="px-2 py-1 text-[11px] font-semibold rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
              title="Завантажити звіт у форматі CSV"
            >
              <Download className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="hidden sm:inline">CSV</span>
            </button>

            <button
              onClick={onPrint}
              className="px-2 py-1 text-[11px] font-semibold rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
              title="Роздрукувати таблицю на принтері"
            >
              <Printer className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="hidden sm:inline">Друк</span>
            </button>

            <button
              onClick={onResetToPhoto}
              className="px-2 py-1 text-[11px] font-semibold rounded-xl bg-slate-800/60 hover:bg-slate-700 text-slate-300 border border-slate-700/60 flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
              title="Скинути дані точно до фотографії"
            >
              <RotateCcw className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="hidden md:inline">Зразок з фото</span>
            </button>

            {syncUserEmail ? (
              <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-950/60 border border-emerald-500/35 text-[11px] shrink-0">
                <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-emerald-200 font-semibold max-w-[130px] truncate" title={syncUserEmail}>
                  {syncUserEmail}
                </span>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    title="Вийти з акаунта"
                    aria-label="Вийти з акаунта"
                    className="p-0.5 rounded-lg text-slate-300 hover:text-rose-300 hover:bg-slate-800 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              onSignIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={authLoading}
                  className="px-2 py-1 text-[11px] font-bold rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/40 flex items-center gap-1 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  title="Увійти через Google для збереження даних між пристроями"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Увійти (Google)</span>
                </button>
              )
            )}

            <button
              onClick={onOpenAddEntry}
              className="px-2.5 py-1 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1 shadow-lg shadow-amber-500/25 transition-all transform active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
              <span>Записати роботу</span>
            </button>
          </div>
        </div>

        {/* Sub-bar: Real-Time Totals Pill */}
        <div className="mt-1.5 pt-1.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 text-slate-400">
            <span className="font-semibold text-slate-200">Табель за тиждень:</span>
            <span>Клікніть на будь-яку клітинку щоб швидко внести або змінити години чи м²</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-900/90 px-2 py-0.5 rounded-lg border border-slate-800">
              <span className="text-slate-400">Людино-годин:</span>
              <span className="font-black text-amber-400">{totalManHours} год.</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-900/90 px-2 py-0.5 rounded-lg border border-slate-800">
              <span className="text-slate-400">Збудовано:</span>
              <span className="font-black text-emerald-400">{totalSquareMeters} м²</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
