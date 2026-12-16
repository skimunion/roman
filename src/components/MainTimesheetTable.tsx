import React, { useState } from 'react';
import { MapPin, ChevronRight, Trash2, UserPlus, Check, X } from 'lucide-react';
import { WeekSummary, WorkEntry } from '../types';
import { formatHours, formatSquareMeters } from '../utils/calculations';

interface MainTimesheetTableProps {
  summary: WeekSummary;
  allEntries: WorkEntry[];
  onCellClick: (dateStr: string, employeeName: string) => void;
  onAddEntryForDate: (dateStr: string) => void;
  onEmployeeClick: (employeeName: string) => void;
  onAddEmployee: (name: string, role: string) => void;
  onDeleteEmployee: (employeeName: string) => void;
}

export const MainTimesheetTable: React.FC<MainTimesheetTableProps> = ({
  summary,
  onCellClick,
  onAddEntryForDate,
  onEmployeeClick,
  onAddEmployee,
  onDeleteEmployee,
}) => {
  const [confirmDeleteName, setConfirmDeleteName] = useState<string | null>(null);
  const [isAddingEmployee, setIsAddingEmployee] = useState(false);
  const [newEmployeeName, setNewEmployeeName] = useState('');
  const [newEmployeeRole, setNewEmployeeRole] = useState('');
  const [addError, setAddError] = useState('');

  const handleOpenAdd = () => {
    setIsAddingEmployee(true);
    setAddError('');
    setConfirmDeleteName(null);
  };

  const handleCancelAdd = () => {
    setIsAddingEmployee(false);
    setNewEmployeeName('');
    setNewEmployeeRole('');
    setAddError('');
  };

  const handleSubmitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newEmployeeName.trim();
    if (!trimmed) {
      setAddError("Вкажіть ім'я працівника");
      return;
    }
    const alreadyExists = summary.employeeSummaries.some(
      (emp) => emp.employeeName.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (alreadyExists) {
      setAddError('Такий працівник вже є у таблиці');
      return;
    }
    onAddEmployee(trimmed, newEmployeeRole.trim());
    setNewEmployeeName('');
    setNewEmployeeRole('');
    setAddError('');
    setIsAddingEmployee(false);
  };

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-800/90 bg-[#090e1c] shadow-2xl">
      <table className="w-full min-w-[960px] text-left border-collapse select-none">
        {/* Table Header */}
        <thead>
          <tr className="border-b border-slate-800 bg-[#0b1224] text-slate-300">
            {/* Employee Name Column */}
            <th className="py-2 px-2.5 text-xs sm:text-sm font-black text-white whitespace-nowrap min-w-[155px]">
              <div className="flex items-center justify-between gap-1.5">
                <span>ПІБ працівника</span>
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  title="Додати працівника до таблиці"
                  aria-label="Додати працівника до таблиці"
                  className="p-1 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                </button>
              </div>
            </th>

            {/* 7 Days: Monday - Sunday */}
            {summary.days.map((d) => {
              const parts = d.date.split('-');
              const dayNum = parts[2] || '';
              const monthNum = parts[1] || '';
              const dayLocs =
                d.locations && d.locations.length > 0
                  ? d.locations
                  : Array.from(
                      new Set(
                        d.entries.map((e) => e.location?.trim()).filter(Boolean) as string[]
                      )
                    );

              return (
                <th
                  key={d.date}
                  className="py-1.5 px-1.5 text-center align-top border-l border-slate-800/80 min-w-[84px]"
                >
                  <div className="font-extrabold text-xs sm:text-sm text-white tracking-wide">
                    {d.shortDayName}
                  </div>
                  <div className="text-[11px] font-bold text-amber-400">
                    {dayNum}.{monthNum}
                  </div>

                  {/* Location badge on the day */}
                  <div className="mt-1 flex flex-col items-center gap-0.5">
                    {dayLocs.length > 0 ? (
                      dayLocs.map((loc, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onAddEntryForDate(d.date)}
                          title={`Додати роботу на об'єкті: ${loc}`}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-950/80 hover:bg-sky-900 text-sky-400 border border-sky-500/40 hover:border-sky-400 transition cursor-pointer max-w-[110px] truncate shadow-sm"
                        >
                          <MapPin className="w-2.5 h-2.5 shrink-0 text-sky-400" />
                          <span className="truncate">{loc}</span>
                        </button>
                      ))
                    ) : (
                      <span className="text-[10px] text-slate-600 font-medium py-0.5">—</span>
                    )}
                  </div>
                </th>
              );
            })}

            {/* Totals Columns */}
            <th className="py-2 px-2 text-center text-xs sm:text-sm font-extrabold text-white border-l border-slate-800/80 min-w-[52px]">
              Днів
            </th>
            <th className="py-2 px-2.5 text-right text-xs sm:text-sm font-black text-amber-400 border-l border-slate-800/80 min-w-[88px]">
              Всього годин
            </th>
            <th className="py-2 px-2.5 text-right text-xs sm:text-sm font-black text-emerald-400 border-l border-slate-800/80 min-w-[98px]">
              Всього збудовано
            </th>
          </tr>
        </thead>

        {/* Table Body - Rows for Employees */}
        <tbody className="divide-y divide-slate-800/60 font-medium">
          {summary.employeeSummaries.map((emp) => (
            <tr
              key={emp.employeeName}
              className="hover:bg-slate-800/30 transition-colors group"
            >
              {/* Employee Name - Clickable to open Employee Detail Page + Delete Button */}
              <td className="py-1.5 px-2.5 text-xs sm:text-sm font-bold text-white whitespace-nowrap">
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => onEmployeeClick(emp.employeeName)}
                    title={`Відкрити сторінку працівника: ${emp.employeeName}`}
                    aria-label={`Відкрити сторінку працівника ${emp.employeeName}`}
                    className="inline-flex items-center gap-1.5 text-left rounded-lg px-1.5 py-0.5 -ml-1.5 hover:bg-amber-500/15 hover:text-amber-300 transition cursor-pointer group/name min-w-0"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 shadow-sm shadow-amber-400/50" />
                    <span className="tracking-wide underline decoration-slate-700 underline-offset-4 group-hover/name:decoration-amber-400 truncate max-w-[115px]">
                      {emp.employeeName}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover/name:text-amber-400 transition-transform group-hover/name:translate-x-0.5 shrink-0" />
                  </button>

                  {confirmDeleteName === emp.employeeName ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteEmployee(emp.employeeName);
                          setConfirmDeleteName(null);
                        }}
                        aria-label={`Підтвердити видалення працівника ${emp.employeeName} з таблиці`}
                        className="px-1.5 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold transition cursor-pointer"
                      >
                        Так
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteName(null)}
                        aria-label={`Скасувати видалення працівника ${emp.employeeName}`}
                        className="px-1.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-semibold transition cursor-pointer"
                      >
                        Ні
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteName(emp.employeeName)}
                      title={
                        emp.daysWorkedCount > 0
                          ? `Видалити ${emp.employeeName} та записи за цей тиждень з таблиці`
                          : `Видалити ${emp.employeeName} з таблиці`
                      }
                      aria-label={`Видалити працівника ${emp.employeeName} з таблиці`}
                      className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/15 border border-transparent hover:border-rose-500/30 transition cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </td>

              {/* 7 Daily Cells */}
              {summary.days.map((d) => {
                const h = emp.dayHours[d.date];
                const hDescs = emp.dayHoursDescriptions?.[d.date] || [];
                const sqm = emp.daySquareMeters[d.date];
                const tasks = emp.dayTasks?.[d.date] || [];
                const hasData = Boolean(h || sqm);

                return (
                  <td
                    key={d.date}
                    onClick={() => onCellClick(d.date, emp.employeeName)}
                    title={`Клікніть щоб записати або змінити роботу: ${emp.employeeName} (${d.dayName}, ${d.date})`}
                    className={`py-1.5 px-1.5 text-center text-xs border-l border-slate-800/80 transition cursor-pointer select-none ${
                      hasData ? 'hover:bg-amber-500/10' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    {hasData ? (
                      <div className="space-y-0.5">
                        {h ? (
                          <div className="flex flex-col items-center">
                            <span className="block font-black text-amber-400 text-xs sm:text-sm tracking-tight leading-tight">
                              {formatHours(h)}г
                            </span>
                            {hDescs.length > 0 && (
                              <span
                                title={`Опис (години): ${hDescs.join(', ')}`}
                                className="inline-block mt-0.5 px-1 py-0 text-[10px] font-bold text-amber-200 bg-amber-950/80 rounded border border-amber-500/40 max-w-[95px] truncate shadow-sm"
                              >
                                {hDescs.join(', ')}
                              </span>
                            )}
                          </div>
                        ) : null}
                        {sqm ? (
                          <div className="flex flex-col items-center">
                            <span className="block font-black text-emerald-400 text-xs sm:text-sm tracking-tight leading-tight">
                              {formatSquareMeters(sqm)}м²
                            </span>
                            {tasks.length > 0 && (
                              <span
                                title={`Збудовано: ${tasks.join(', ')}`}
                                className="inline-block mt-0.5 px-1 py-0 text-[10px] font-bold text-emerald-200 bg-emerald-950/80 rounded border border-emerald-500/40 max-w-[95px] truncate shadow-sm"
                              >
                                {tasks.join(', ')}
                              </span>
                            )}
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-slate-600 font-normal text-xs group-hover:text-slate-500">
                        —
                      </span>
                    )}
                  </td>
                );
              })}

              {/* Days count */}
              <td className="py-1.5 px-2 text-center text-xs sm:text-sm font-bold text-white border-l border-slate-800/80">
                {emp.daysWorkedCount}
              </td>

              {/* Total Hours for employee */}
              <td className="py-1.5 px-2.5 text-right font-black text-amber-400 text-xs sm:text-sm border-l border-slate-800/80 whitespace-nowrap">
                {formatHours(emp.totalHours)} год.
              </td>

              {/* Total Square Meters for employee */}
              <td className="py-1.5 px-2.5 text-right font-black text-emerald-400 text-xs sm:text-sm border-l border-slate-800/80 whitespace-nowrap">
                {formatSquareMeters(emp.totalSquareMeters)} м²
              </td>
            </tr>
          ))}

          {/* Inline Add Employee Row inside the Table */}
          <tr className="bg-[#080d1a]/70">
            <td colSpan={11} className="py-1.5 px-2.5">
              {isAddingEmployee ? (
                <form
                  onSubmit={handleSubmitAdd}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    type="text"
                    autoFocus
                    value={newEmployeeName}
                    onChange={(e) => {
                      setNewEmployeeName(e.target.value);
                      if (addError) setAddError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') handleCancelAdd();
                    }}
                    placeholder="Ім'я працівника (напр. Тарас)"
                    aria-label="Ім'я нового працівника"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1 text-[11px] sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/60 min-w-[180px]"
                  />
                  <input
                    type="text"
                    value={newEmployeeRole}
                    onChange={(e) => setNewEmployeeRole(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') handleCancelAdd();
                    }}
                    placeholder="Спеціальність (необов'язково)"
                    aria-label="Спеціальність нового працівника"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1 text-[11px] sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/60 min-w-[180px]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] sm:text-xs font-bold transition cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Додати</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelAdd}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] sm:text-xs font-semibold transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Скасувати</span>
                  </button>
                  {addError && (
                    <span className="text-[11px] font-semibold text-rose-400">
                      {addError}
                    </span>
                  )}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold text-amber-300 hover:text-slate-950 bg-amber-500/10 hover:bg-amber-500 border border-amber-500/30 transition cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Додати працівника до таблиці</span>
                </button>
              )}
            </td>
          </tr>
        </tbody>

        {/* Table Footer - Grand Totals matching photo */}
        <tfoot>
          <tr className="border-t-2 border-slate-700 bg-[#080d1a] font-black">
            <td className="py-2 px-2.5 text-xs sm:text-sm font-black text-white uppercase tracking-wider">
              РАЗОМ ЗА ДЕНЬ:
            </td>

            {summary.days.map((d) => {
              const h = d.totalHours;
              const sqm = d.totalSquareMeters;
              const hasData = h > 0 || sqm > 0;

              return (
                <td
                  key={d.date}
                  className="py-1.5 px-1.5 text-center text-xs border-l border-slate-800/80"
                >
                  {hasData ? (
                    <div className="space-y-0.5">
                      {h > 0 ? (
                        <span className="block font-black text-amber-400 text-xs sm:text-sm tracking-tight">
                          {formatHours(h)}г
                        </span>
                      ) : null}
                      {sqm > 0 ? (
                        <span className="block font-black text-emerald-400 text-xs sm:text-sm tracking-tight">
                          {formatSquareMeters(sqm)}м²
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-slate-600 font-medium text-xs">—</span>
                  )}
                </td>
              );
            })}

            {/* Total Workers count */}
            <td className="py-1.5 px-2 text-center text-[11px] font-bold text-white border-l border-slate-800/80 leading-tight">
              {summary.uniqueEmployeesCount} майстрів
            </td>

            {/* Grand Total Hours */}
            <td className="py-1.5 px-2.5 text-right text-sm sm:text-base font-black text-amber-400 border-l border-slate-800/80 whitespace-nowrap">
              {formatHours(summary.totalManHours)} год.
            </td>

            {/* Grand Total Square Meters */}
            <td className="py-1.5 px-2.5 text-right text-sm sm:text-base font-black text-emerald-400 border-l border-slate-800/80 whitespace-nowrap">
              {formatSquareMeters(summary.totalSquareMeters)} м²
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

