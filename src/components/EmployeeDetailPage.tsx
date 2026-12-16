import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Clock,
  Layers,
  MapPin,
  Calculator,
  RotateCcw,
  Copy,
  Check,
  Printer,
  Edit2,
  Plus,
  User,
  Trash2,
} from 'lucide-react';
import {
  Employee,
  EmployeeRateConfig,
  WeekSummary,
} from '../types';
import {
  calculateEmployeePayoutSummary,
  formatHours,
  formatSquareMeters,
  formatMoneyNumber,
} from '../utils/calculations';

interface EmployeeDetailPageProps {
  employeeName: string;
  employees: Employee[];
  weekSummary: WeekSummary;
  rateConfig: EmployeeRateConfig;
  onBack: () => void;
  onSelectEmployee: (name: string) => void;
  onUpdateRateConfig: (employeeName: string, nextConfig: EmployeeRateConfig) => void;
  onEditDayEntry: (dateStr: string, employeeName: string) => void;
  onDeleteDayEntry: (dateStr: string, employeeName: string) => void;
  onPrint: () => void;
}

const CURRENCIES = ['€', 'грн', '$', 'zł'];

function parseDecimalInput(raw: string): number {
  const normalized = raw.replace(',', '.').trim();
  if (!normalized) return 0;
  const parsed = parseFloat(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export const EmployeeDetailPage: React.FC<EmployeeDetailPageProps> = ({
  employeeName,
  employees,
  weekSummary,
  rateConfig,
  onBack,
  onSelectEmployee,
  onUpdateRateConfig,
  onEditDayEntry,
  onDeleteDayEntry,
  onPrint,
}) => {
  const [copied, setCopied] = useState(false);
  const [confirmDeleteDate, setConfirmDeleteDate] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDeleteDate(null);
  }, [employeeName]);

  const employeeSummary = weekSummary.employeeSummaries.find(
    (e) => e.employeeName.trim() === employeeName.trim()
  );

  const employeeRecord = employees.find(
    (e) => e.name.trim() === employeeName.trim()
  );

  const payout = calculateEmployeePayoutSummary(
    weekSummary.days,
    employeeSummary,
    rateConfig
  );

  const handleDefaultHourlyChange = (raw: string) => {
    const val = parseDecimalInput(raw);
    onUpdateRateConfig(employeeName, {
      ...rateConfig,
      hourlyRate: val,
    });
  };

  const handleDefaultSqmChange = (raw: string) => {
    const val = parseDecimalInput(raw);
    onUpdateRateConfig(employeeName, {
      ...rateConfig,
      sqmRate: val,
    });
  };

  const handleCurrencyChange = (currency: string) => {
    onUpdateRateConfig(employeeName, {
      ...rateConfig,
      currency,
    });
  };

  const handleDayOverrideChange = (
    date: string,
    field: 'hourlyRate' | 'sqmRate',
    raw: string
  ) => {
    const nextOverrides = { ...(rateConfig.dailyOverrides || {}) };
    const currentDay = { ...(nextOverrides[date] || {}) };

    if (raw.trim() === '') {
      delete currentDay[field];
    } else {
      currentDay[field] = parseDecimalInput(raw);
    }

    if (currentDay.hourlyRate === undefined && currentDay.sqmRate === undefined) {
      delete nextOverrides[date];
    } else {
      nextOverrides[date] = currentDay;
    }

    onUpdateRateConfig(employeeName, {
      ...rateConfig,
      dailyOverrides: nextOverrides,
    });
  };

  const handleResetDayOverride = (date: string) => {
    if (!rateConfig.dailyOverrides?.[date]) return;
    const nextOverrides = { ...rateConfig.dailyOverrides };
    delete nextOverrides[date];
    onUpdateRateConfig(employeeName, {
      ...rateConfig,
      dailyOverrides: nextOverrides,
    });
  };

  const handleResetAllOverrides = () => {
    onUpdateRateConfig(employeeName, {
      ...rateConfig,
      dailyOverrides: {},
    });
  };

  const handleCopyReport = async () => {
    const lines: string[] = [
      `CICWMA • Розрахунок працівника: ${employeeName}`,
      `Тиждень №${weekSummary.weekNumber} (${weekSummary.formattedRange})`,
      `Базові ставки: ${formatMoneyNumber(rateConfig.hourlyRate)} ${payout.currency}/год | ${formatMoneyNumber(rateConfig.sqmRate)} ${payout.currency}/м²`,
      '',
    ];

    payout.dailyRows.forEach((row) => {
      if (row.hours > 0 || row.sqm > 0) {
        const descParts: string[] = [];
        if (row.hoursDescriptions.length > 0) descParts.push(row.hoursDescriptions.join(', '));
        if (row.tasks.length > 0) descParts.push(row.tasks.join(', '));
        const locStr = row.locations.length > 0 ? ` [${row.locations.join(', ')}]` : '';
        const descStr = descParts.length > 0 ? ` (${descParts.join('; ')})` : '';
        lines.push(`${row.dayName} (${row.displayDate})${locStr}${descStr}: ${row.fullExpression}`);
      }
    });

    lines.push('');
    lines.push(`Всього годин: ${formatHours(payout.totalHours)} год → ${formatMoneyNumber(payout.hoursPayoutTotal)} ${payout.currency}`);
    lines.push(`Всього збудовано: ${formatSquareMeters(payout.totalSquareMeters)} м² → ${formatMoneyNumber(payout.sqmPayoutTotal)} ${payout.currency}`);
    lines.push(`Підсумок по днях: ${payout.weeklySumExpression}`);
    lines.push(`РАЗОМ ЗА ТИЖДЕНЬ: ${formatMoneyNumber(payout.grandTotal)} ${payout.currency}`);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const hasAnyDayOverride =
    Boolean(rateConfig.dailyOverrides) &&
    Object.keys(rateConfig.dailyOverrides || {}).length > 0;

  return (
    <div className="space-y-3">
      {/* Top Bar: Back Button + Employee Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 bg-[#090e1c] border border-slate-800/90 rounded-2xl p-2.5 shadow-xl print:hidden">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition cursor-pointer self-start"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-amber-400" />
          <span>Назад до загальної таблиці</span>
        </button>

        {/* Quick Switcher for All Employees */}
        <nav aria-label="Перемикач працівників" className="flex flex-wrap items-center gap-1">
          {employees.map((emp) => {
            const isActive = emp.name.trim() === employeeName.trim();
            return (
              <button
                key={emp.id}
                type="button"
                onClick={() => onSelectEmployee(emp.name)}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
                }`}
              >
                {emp.name}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Employee Header & Default Rate Multipliers */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* Left: Employee Overview */}
        <div className="xl:col-span-5 bg-[#090e1c] border border-slate-800/90 rounded-2xl p-3 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                    {employeeName}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {employeeRecord?.role || 'Працівник бригади'} • Тиждень №{weekSummary.weekNumber} ({weekSummary.formattedRange})
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 print:hidden">
                <button
                  type="button"
                  onClick={handleCopyReport}
                  title="Копіювати вираз і розрахунок"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700 transition cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-300">Скопійовано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Копіювати</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onPrint}
                  title="Друк сторінки працівника"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-2.5 pt-2.5 border-t border-slate-800/80">
              <div className="bg-[#070b16] border border-slate-800/80 rounded-xl p-2">
                <span className="text-[10px] text-slate-400 block">Робочих днів</span>
                <span className="text-base font-black text-white mt-0.5 block">
                  {employeeSummary?.daysWorkedCount || 0}
                </span>
              </div>
              <div className="bg-[#070b16] border border-amber-500/20 rounded-xl p-2">
                <span className="text-[10px] text-amber-300/80 block">Всього годин</span>
                <span className="text-base font-black text-amber-400 mt-0.5 block">
                  {formatHours(payout.totalHours)} год.
                </span>
              </div>
              <div className="bg-[#070b16] border border-emerald-500/20 rounded-xl p-2">
                <span className="text-[10px] text-emerald-300/80 block">Всього м²</span>
                <span className="text-base font-black text-emerald-400 mt-0.5 block">
                  {formatSquareMeters(payout.totalSquareMeters)} м²
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Multiplier Controls (Сума за одиницю) */}
        <div className="xl:col-span-7 bg-[#090e1c] border border-slate-800/90 rounded-2xl p-3 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs sm:text-sm font-extrabold text-white">
                Множення денних результатів на суму (базова ставка працівника)
              </h3>
            </div>

            {/* Currency Switcher */}
            <div className="flex items-center gap-1 bg-[#070b16] p-0.5 rounded-xl border border-slate-800 self-start">
              <span className="text-[10px] text-slate-400 px-1.5">Валюта:</span>
              {CURRENCIES.map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => handleCurrencyChange(cur)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    payout.currency === cur
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Rate per Hour */}
            <div className="bg-[#070b16] border border-amber-500/30 rounded-xl p-2.5">
              <label
                htmlFor="default-hourly-rate"
                className="block text-[11px] font-bold text-amber-300 mb-1 flex items-center gap-1.5"
              >
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Сума за 1 годину ({payout.currency}/год)
              </label>
              <input
                id="default-hourly-rate"
                type="number"
                step="0.5"
                min="0"
                value={rateConfig.hourlyRate}
                onChange={(e) => handleDefaultHourlyChange(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-sm font-black text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {[10, 12, 15, 18, 20, 25].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      onUpdateRateConfig(employeeName, { ...rateConfig, hourlyRate: preset })
                    }
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                      rateConfig.hourlyRate === preset
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:text-amber-300'
                    }`}
                  >
                    ×{preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Rate per Square Meter */}
            <div className="bg-[#070b16] border border-emerald-500/30 rounded-xl p-2.5">
              <label
                htmlFor="default-sqm-rate"
                className="block text-[11px] font-bold text-emerald-300 mb-1 flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                Сума за 1 м² ({payout.currency}/м²)
              </label>
              <input
                id="default-sqm-rate"
                type="number"
                step="0.5"
                min="0"
                value={rateConfig.sqmRate}
                onChange={(e) => handleDefaultSqmChange(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-sm font-black text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {[10, 15, 20, 25, 30, 40].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      onUpdateRateConfig(employeeName, { ...rateConfig, sqmRate: preset })
                    }
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                      rateConfig.sqmRate === preset
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:text-emerald-300'
                    }`}
                  >
                    ×{preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
            <span>
              Можна також змінити суму множення окремо для будь-якого дня у таблиці нижче.
            </span>
            {hasAnyDayOverride && (
              <button
                type="button"
                onClick={handleResetAllOverrides}
                className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Скинути денні зміни ставок</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Daily Results & Expression Table */}
      <div className="w-full overflow-x-auto rounded-2xl border border-slate-800/90 bg-[#090e1c] shadow-2xl">
        <table className="w-full min-w-[860px] text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-[#0b1224] text-slate-300">
              <th className="py-2 px-3 text-[11px] sm:text-xs font-black text-white whitespace-nowrap">
                День / Об'єкт
              </th>
              <th className="py-2 px-2.5 text-left text-[11px] sm:text-xs font-black text-white border-l border-slate-800/80">
                Денний результат
              </th>
              <th className="py-2 px-2 text-center text-[11px] sm:text-xs font-black text-amber-400 border-l border-slate-800/80 w-[115px]">
                × за 1 год ({payout.currency})
              </th>
              <th className="py-2 px-2 text-center text-[11px] sm:text-xs font-black text-emerald-400 border-l border-slate-800/80 w-[115px]">
                × за 1 м² ({payout.currency})
              </th>
              <th className="py-2 px-3 text-left text-[11px] sm:text-xs font-black text-sky-300 border-l border-slate-800/80">
                Вираз розрахунку за день
              </th>
              <th className="py-2 px-3 text-right text-[11px] sm:text-xs font-black text-white border-l border-slate-800/80 whitespace-nowrap">
                Сума за день
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800/60">
            {payout.dailyRows.map((row) => {
              const hasWork = row.hours > 0 || row.sqm > 0;
              const isOverridden = row.isHourlyOverridden || row.isSqmOverridden;

              return (
                <tr
                  key={row.date}
                  className={`transition-colors ${
                    hasWork ? 'hover:bg-slate-800/25' : 'opacity-65 hover:bg-slate-900/60'
                  }`}
                >
                  {/* Day & Locations */}
                  <td className="py-1.5 px-3 align-top whitespace-nowrap">
                    <div className="font-extrabold text-xs text-white">
                      {row.dayName}
                    </div>
                    <div className="text-[11px] font-bold text-amber-400">
                      {row.displayDate}
                    </div>
                    {row.locations.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {row.locations.map((loc, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-1.5 py-0 rounded-full text-[10px] font-semibold bg-sky-950/80 text-sky-300 border border-sky-500/30"
                          >
                            <MapPin className="w-2.5 h-2.5 text-sky-400" />
                            {loc}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>

                  {/* Daily Result (Hours + Descriptions, SQM + Tasks) */}
                  <td className="py-1.5 px-2.5 border-l border-slate-800/80 align-top">
                    <div className="flex items-start justify-between gap-2">
                      {hasWork ? (
                        <div className="space-y-1">
                          {row.hours > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="font-black text-amber-400 text-xs sm:text-sm">
                                {formatHours(row.hours)} год
                              </span>
                              {row.hoursDescriptions.length > 0 && (
                                <span className="px-1.5 py-0 text-[10px] font-bold text-amber-200 bg-amber-950/80 rounded border border-amber-500/40">
                                  {row.hoursDescriptions.join(', ')}
                                </span>
                              )}
                            </div>
                          )}
                          {row.sqm > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="font-black text-emerald-400 text-xs sm:text-sm">
                                {formatSquareMeters(row.sqm)} м²
                              </span>
                              {row.tasks.length > 0 && (
                                <span className="px-1.5 py-0 text-[10px] font-bold text-emerald-200 bg-emerald-950/80 rounded border border-emerald-500/40">
                                  {row.tasks.join(', ')}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500 text-[11px] font-medium">Немає запису</span>
                      )}

                      <div className="flex items-center gap-1 shrink-0 print:hidden">
                        <button
                          type="button"
                          onClick={() => onEditDayEntry(row.date, employeeName)}
                          title={
                            hasWork
                              ? `Редагувати запис за ${row.dayName}`
                              : `Додати запис за ${row.dayName}`
                          }
                          aria-label={
                            hasWork
                              ? `Редагувати запис ${employeeName} за ${row.dayName}`
                              : `Додати запис ${employeeName} за ${row.dayName}`
                          }
                          className="p-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-amber-300 border border-slate-700/80 transition cursor-pointer shrink-0"
                        >
                          {hasWork ? <Edit2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        </button>

                        {hasWork && (
                          confirmDeleteDate === row.date ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteDayEntry(row.date, employeeName);
                                  setConfirmDeleteDate(null);
                                }}
                                aria-label={`Підтвердити видалення ${employeeName} за ${row.dayName}`}
                                className="px-1.5 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold transition cursor-pointer"
                              >
                                Так
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDate(null)}
                                aria-label={`Скасувати видалення ${employeeName} за ${row.dayName}`}
                                className="px-1.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-semibold transition cursor-pointer"
                              >
                                Ні
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDate(row.date)}
                              title={`Видалити запис за ${row.dayName}`}
                              aria-label={`Видалити запис ${employeeName} за ${row.dayName}`}
                              className="p-1 rounded-lg bg-slate-800/80 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-700/80 hover:border-rose-500/40 transition cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Per-day Hourly Multiplier */}
                  <td className="py-1.5 px-2 border-l border-slate-800/80 align-top text-center">
                    <div className="flex flex-col items-center gap-1">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        aria-label={`Множник годин ${row.dayName}`}
                        value={
                          row.isHourlyOverridden
                            ? rateConfig.dailyOverrides?.[row.date]?.hourlyRate ?? ''
                            : rateConfig.hourlyRate
                        }
                        onChange={(e) =>
                          handleDayOverrideChange(row.date, 'hourlyRate', e.target.value)
                        }
                        disabled={row.hours === 0}
                        className={`w-18 text-center rounded-lg px-2 py-1 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                          row.hours === 0
                            ? 'bg-slate-950/40 border border-slate-800/60 text-slate-600 cursor-not-allowed'
                            : row.isHourlyOverridden
                            ? 'bg-amber-950/60 border border-amber-400 text-amber-200'
                            : 'bg-slate-900 border border-slate-700 text-amber-300'
                        }`}
                      />
                      {row.isHourlyOverridden && (
                        <button
                          type="button"
                          onClick={() => handleResetDayOverride(row.date)}
                          className="text-[10px] text-amber-400 hover:underline cursor-pointer print:hidden"
                        >
                          базова ({formatMoneyNumber(rateConfig.hourlyRate)})
                        </button>
                      )}
                    </div>
                  </td>

                  {/* Per-day SQM Multiplier */}
                  <td className="py-1.5 px-2 border-l border-slate-800/80 align-top text-center">
                    <div className="flex flex-col items-center gap-1">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        aria-label={`Множник м² ${row.dayName}`}
                        value={
                          row.isSqmOverridden
                            ? rateConfig.dailyOverrides?.[row.date]?.sqmRate ?? ''
                            : rateConfig.sqmRate
                        }
                        onChange={(e) =>
                          handleDayOverrideChange(row.date, 'sqmRate', e.target.value)
                        }
                        disabled={row.sqm === 0}
                        className={`w-18 text-center rounded-lg px-2 py-1 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                          row.sqm === 0
                            ? 'bg-slate-950/40 border border-slate-800/60 text-slate-600 cursor-not-allowed'
                            : row.isSqmOverridden
                            ? 'bg-emerald-950/60 border border-emerald-400 text-emerald-200'
                            : 'bg-slate-900 border border-slate-700 text-emerald-300'
                        }`}
                      />
                      {isOverridden && row.isSqmOverridden && (
                        <button
                          type="button"
                          onClick={() => handleResetDayOverride(row.date)}
                          className="text-[10px] text-emerald-400 hover:underline cursor-pointer print:hidden"
                        >
                          базова ({formatMoneyNumber(rateConfig.sqmRate)})
                        </button>
                      )}
                    </div>
                  </td>

                  {/* Daily Math Expression */}
                  <td className="py-1.5 px-3 border-l border-slate-800/80 align-top">
                    {hasWork ? (
                      <div className="space-y-1 font-mono text-[11px] sm:text-xs">
                        {row.hoursExpression && (
                          <div className="text-amber-200 bg-amber-950/40 border border-amber-500/25 rounded-lg px-2 py-0.5 inline-block mr-1.5">
                            {row.hoursExpression}
                          </div>
                        )}
                        {row.sqmExpression && (
                          <div className="text-emerald-200 bg-emerald-950/40 border border-emerald-500/25 rounded-lg px-2 py-0.5 inline-block">
                            {row.sqmExpression}
                          </div>
                        )}
                        {row.hours > 0 && row.sqm > 0 && (
                          <div className="text-[11px] font-semibold text-sky-300">
                            Вираз дня: {row.fullExpression}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-600 text-xs">—</span>
                    )}
                  </td>

                  {/* Day Total Amount */}
                  <td className="py-1.5 px-3 border-l border-slate-800/80 align-top text-right whitespace-nowrap">
                    {hasWork ? (
                      <span className="text-sm sm:text-base font-black text-white">
                        {formatMoneyNumber(row.dayTotal)} {payout.currency}
                      </span>
                    ) : (
                      <span className="text-slate-600 text-xs">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* Weekly Totals Footer */}
          <tfoot>
            <tr className="border-t-2 border-slate-700 bg-[#080d1a]">
              <td colSpan={4} className="py-2 px-3 align-middle">
                <div className="space-y-0.5">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Загальний тижневий вираз ({employeeName}):
                  </div>
                  <div className="font-mono text-xs sm:text-sm font-bold text-sky-300">
                    {payout.weeklySumExpression}
                  </div>
                  <div className="flex flex-wrap gap-3 pt-0.5 text-[11px]">
                    <span className="text-amber-300 font-semibold">
                      За години: {formatHours(payout.totalHours)} год = {formatMoneyNumber(payout.hoursPayoutTotal)} {payout.currency}
                    </span>
                    <span className="text-emerald-300 font-semibold">
                      За м²: {formatSquareMeters(payout.totalSquareMeters)} м² = {formatMoneyNumber(payout.sqmPayoutTotal)} {payout.currency}
                    </span>
                  </div>
                </div>
              </td>
              <td className="py-2 px-3 text-right text-xs font-black text-slate-300 uppercase tracking-wider border-l border-slate-800/80 align-middle">
                РАЗОМ ЗА ТИЖДЕНЬ:
              </td>
              <td className="py-2 px-3 text-right text-base sm:text-lg font-black text-amber-400 border-l border-slate-800/80 whitespace-nowrap align-middle">
                {formatMoneyNumber(payout.grandTotal)} {payout.currency}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
