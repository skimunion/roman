import React from 'react';
import { MapPin, ChevronRight } from 'lucide-react';
import { WeekSummary, WorkEntry } from '../types';
import { formatHours, formatSquareMeters } from '../utils/calculations';

interface MainTimesheetTableProps {
  summary: WeekSummary;
  allEntries: WorkEntry[];
  onCellClick: (dateStr: string, employeeName: string) => void;
  onAddEntryForDate: (dateStr: string) => void;
  onEmployeeClick: (employeeName: string) => void;
}

export const MainTimesheetTable: React.FC<MainTimesheetTableProps> = ({
  summary,
  onCellClick,
  onAddEntryForDate,
  onEmployeeClick,
}) => {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-800/90 bg-[#090e1c] shadow-2xl">
      <table className="w-full min-w-[1080px] text-left border-collapse select-none">
        {/* Table Header */}
        <thead>
          <tr className="border-b border-slate-800 bg-[#0b1224] text-slate-300">
            {/* Employee Name Column */}
            <th className="py-4 px-4 text-sm sm:text-base font-black text-white whitespace-nowrap min-w-[155px]">
              ПІБ працівника
            </th>

            {/* 7 Days: Monday - Sunday */}
            {summary.days.map((d) => {
              const parts = d.date.split('-');
              const dayNum = parts[2] || '';
              const monthNum = parts[1] || '';
              const dayLocs = d.locations && d.locations.length > 0
                ? d.locations
                : Array.from(new Set(d.entries.map((e) => e.location?.trim()).filter(Boolean) as string[]));

              return (
                <th
                  key={d.date}
                  className="py-3.5 px-2 text-center align-top border-l border-slate-800/80 min-w-[104px]"
                >
                  <div className="font-extrabold text-sm sm:text-base text-white tracking-wide">
                    {d.shortDayName}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-amber-400 mt-0.5">
                    {dayNum}.{monthNum}
                  </div>

                  {/* Location badge on the day */}
                  <div className="mt-2 flex flex-col items-center gap-1">
                    {dayLocs.length > 0 ? (
                      dayLocs.map((loc, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onAddEntryForDate(d.date)}
                          title={`Додати роботу на об'єкті: ${loc}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-950/80 hover:bg-sky-900 text-sky-400 border border-sky-500/40 hover:border-sky-400 transition cursor-pointer max-w-[120px] truncate shadow-sm"
                        >
                          <MapPin className="w-3 h-3 shrink-0 text-sky-400" />
                          <span className="truncate">{loc}</span>
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-slate-600 font-medium py-1">—</span>
                    )}
                  </div>
                </th>
              );
            })}

            {/* Totals Columns */}
            <th className="py-4 px-3 text-center text-sm sm:text-base font-extrabold text-white border-l border-slate-800/80 min-w-[65px]">
              Днів
            </th>
            <th className="py-4 px-4 text-right text-sm sm:text-base font-black text-amber-400 border-l border-slate-800/80 min-w-[120px]">
              Всього годин
            </th>
            <th className="py-4 px-4 text-right text-sm sm:text-base font-black text-emerald-400 border-l border-slate-800/80 min-w-[135px]">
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
              {/* Employee Name - Clickable to open Employee Detail Page */}
              <td className="py-3.5 px-4 text-sm sm:text-base font-bold text-white whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onEmployeeClick(emp.employeeName)}
                  title={`Відкрити сторінку працівника: ${emp.employeeName}`}
                  aria-label={`Відкрити сторінку працівника ${emp.employeeName}`}
                  className="inline-flex items-center gap-2 text-left rounded-lg px-2 py-1 -ml-2 hover:bg-amber-500/15 hover:text-amber-300 transition cursor-pointer group/name"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0 shadow-sm shadow-amber-400/50" />
                  <span className="tracking-wide underline decoration-slate-700 underline-offset-4 group-hover/name:decoration-amber-400">
                    {emp.employeeName}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover/name:text-amber-400 transition-transform group-hover/name:translate-x-0.5" />
                </button>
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
                    className={`py-3.5 px-2 text-center text-sm border-l border-slate-800/80 transition cursor-pointer select-none ${
                      hasData ? 'hover:bg-amber-500/10' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    {hasData ? (
                      <div className="space-y-1">
                        {h ? (
                          <div className="flex flex-col items-center">
                            <span className="block font-black text-amber-400 text-sm sm:text-base tracking-tight">
                              {formatHours(h)}г
                            </span>
                            {hDescs.length > 0 && (
                              <span
                                title={`Опис (години): ${hDescs.join(', ')}`}
                                className="inline-block mt-0.5 px-2 py-0.5 text-[11px] font-bold text-amber-200 bg-amber-950/80 rounded border border-amber-500/40 max-w-[105px] truncate shadow-sm"
                              >
                                {hDescs.join(', ')}
                              </span>
                            )}
                          </div>
                        ) : null}
                        {sqm ? (
                          <div className="flex flex-col items-center">
                            <span className="block font-black text-emerald-400 text-sm sm:text-base tracking-tight">
                              {formatSquareMeters(sqm)}м²
                            </span>
                            {tasks.length > 0 && (
                              <span
                                title={`Збудовано: ${tasks.join(', ')}`}
                                className="inline-block mt-0.5 px-2 py-0.5 text-[11px] font-bold text-emerald-200 bg-emerald-950/80 rounded border border-emerald-500/40 max-w-[105px] truncate shadow-sm"
                              >
                                {tasks.join(', ')}
                              </span>
                            )}
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-slate-600 font-normal text-sm sm:text-base group-hover:text-slate-500">—</span>
                    )}
                  </td>
                );
              })}

              {/* Days count */}
              <td className="py-3.5 px-3 text-center text-sm sm:text-base font-bold text-white border-l border-slate-800/80">
                {emp.daysWorkedCount}
              </td>

              {/* Total Hours for employee */}
              <td className="py-3.5 px-4 text-right font-black text-amber-400 text-sm sm:text-base border-l border-slate-800/80 whitespace-nowrap">
                {formatHours(emp.totalHours)} год.
              </td>

              {/* Total Square Meters for employee */}
              <td className="py-3.5 px-4 text-right font-black text-emerald-400 text-sm sm:text-base border-l border-slate-800/80 whitespace-nowrap">
                {formatSquareMeters(emp.totalSquareMeters)} м²
              </td>
            </tr>
          ))}
        </tbody>

        {/* Table Footer - Grand Totals matching photo */}
        <tfoot>
          <tr className="border-t-2 border-slate-700 bg-[#080d1a] font-black">
            <td className="py-4 px-4 text-sm sm:text-base font-black text-white uppercase tracking-wider">
              РАЗОМ ЗА ДЕНЬ:
            </td>

            {summary.days.map((d) => {
              const h = d.totalHours;
              const sqm = d.totalSquareMeters;
              const hasData = h > 0 || sqm > 0;

              return (
                <td
                  key={d.date}
                  className="py-3.5 px-2 text-center text-sm border-l border-slate-800/80"
                >
                  {hasData ? (
                    <div className="space-y-0.5">
                      {h > 0 ? (
                        <span className="block font-black text-amber-400 text-sm sm:text-base tracking-tight">
                          {formatHours(h)}г
                        </span>
                      ) : null}
                      {sqm > 0 ? (
                        <span className="block font-black text-emerald-400 text-sm sm:text-base tracking-tight">
                          {formatSquareMeters(sqm)}м²
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-slate-600 font-medium text-sm sm:text-base">—</span>
                  )}
                </td>
              );
            })}

            {/* Total Workers count */}
            <td className="py-4 px-3 text-center text-xs sm:text-sm font-bold text-white border-l border-slate-800/80 leading-tight">
              {summary.uniqueEmployeesCount} майстрів
            </td>

            {/* Grand Total Hours */}
            <td className="py-4 px-4 text-right text-base sm:text-lg font-black text-amber-400 border-l border-slate-800/80 whitespace-nowrap">
              {formatHours(summary.totalManHours)} год.
            </td>

            {/* Grand Total Square Meters */}
            <td className="py-4 px-4 text-right text-base sm:text-lg font-black text-emerald-400 border-l border-slate-800/80 whitespace-nowrap">
              {formatSquareMeters(summary.totalSquareMeters)} м²
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};
