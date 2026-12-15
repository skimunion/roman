import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDaySummary,
  calculateWeekSummary,
  calculateEmployeePayoutSummary,
} from './calculations';
import { WorkEntry } from '../types';
import { getArchivePhotoWorkEntries } from './initialData';

test('години та квадратні метри є повністю незалежними розрахунками', () => {
  const date = new Date(2026, 10, 2); // Monday Nov 2, 2026
  const entries: WorkEntry[] = [
    // Працівник 1: тільки години (прибирання, риштування, підготовка), 0 м²
    {
      id: '1',
      date: '2026-11-02',
      employeeName: 'Олександр Мельник',
      location: 'ЖК Сонячний, Секція 1',
      hoursDescription: 'Підготовчі роботи та прийом матеріалів',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 8,
      squareMeters: 0,
      createdAt: 1000,
    },
    // Працівник 2: тільки метри квадратні (виконано за відрядною формою), 0 годин
    {
      id: '2',
      date: '2026-11-02',
      employeeName: 'Олена Бондаренко',
      location: 'ЖК Сонячний, Секція 2',
      taskDescription: 'Укладання плитки у вестибюлі',
      category: 'Плитка та підлога',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 25,
      createdAt: 2000,
    },
    // Працівник 3: і години, і метри квадратні
    {
      id: '3',
      date: '2026-11-02',
      employeeName: 'Дмитро Кравченко',
      location: 'БЦ Панорама',
      hoursDescription: 'Підготовка основи',
      taskDescription: 'Бетонна стяжка',
      category: 'Бетон та фундамент',
      recordType: 'both',
      hoursWorked: 7.5,
      squareMeters: 30,
      createdAt: 3000,
    },
  ];

  const summary = calculateDaySummary(date, entries);

  // Перевірка незалежності розрахунку 1: Людино-години (8 + 0 + 7.5 = 15.5)
  assert.equal(summary.totalHours, 15.5);

  // Перевірка незалежності розрахунку 2: Квадратні метри (0 + 25 + 30 = 55)
  assert.equal(summary.totalSquareMeters, 55);

  assert.equal(summary.entryCount, 3);
  assert.equal(summary.employeeCount, 3);
  assert.equal(summary.locationsCount, 3);
});

test('calculateWeekSummary виконує два окремих розрахунки за тиждень та групує за локаціями і описами годин', () => {
  const monday = new Date(2026, 10, 2);
  const entries: WorkEntry[] = [
    // Пн: 8 годин, 20 м² на Об'єкті А
    {
      id: 'm1',
      date: '2026-11-02',
      employeeName: 'Олександр Мельник',
      location: 'ЖК Сонячний',
      hoursDescription: 'Підготовка розчину',
      taskDescription: 'Цегляна кладка',
      category: 'Мурування та кладка',
      hoursWorked: 8,
      squareMeters: 20,
      createdAt: 1,
    },
    // Вт: тільки 8 годин, 0 м² на Об'єкті Б
    {
      id: 't1',
      date: '2026-11-03',
      employeeName: 'Олександр Мельник',
      location: 'Котеджне містечко',
      hoursDescription: 'Монтаж риштування',
      category: 'Загальнобудівельні роботи',
      hoursWorked: 8,
      squareMeters: 0,
      createdAt: 2,
    },
    // Ср: тільки 45 м², 0 годин на Об'єкті А
    {
      id: 'w1',
      date: '2026-11-04',
      employeeName: 'Олена Бондаренко',
      location: 'ЖК Сонячний',
      taskDescription: 'Укладання плитки',
      category: 'Плитка та підлога',
      hoursWorked: 0,
      squareMeters: 45,
      createdAt: 3,
    },
  ];

  const weekSummary = calculateWeekSummary(monday, entries);

  // РОЗРАХУНОК 1: Людино-години = 8 + 8 = 16 год.
  assert.equal(weekSummary.totalManHours, 16);

  // РОЗРАХУНОК 2: Збудовані квадратні метри = 20 + 45 = 65 м²
  assert.equal(weekSummary.totalSquareMeters, 65);

  // Перевірка розрахунку за локаціями (де виконувалися роботи)
  const locA = weekSummary.locationSummaries.find((l) => l.location === 'ЖК Сонячний');
  assert.ok(locA);
  assert.equal(locA?.totalHours, 8);
  assert.equal(locA?.totalSquareMeters, 65);
  assert.equal(locA?.dayHours['2026-11-02'], 8);
  assert.equal(locA?.daySquareMeters['2026-11-04'], 45);
  assert.equal(locA?.daysWorkedCount, 2);
  assert.equal(locA?.percentageOfHours, 50);

  const locB = weekSummary.locationSummaries.find((l) => l.location === 'Котеджне містечко');
  assert.ok(locB);
  assert.equal(locB?.totalHours, 8);
  assert.equal(locB?.totalSquareMeters, 0);
  assert.equal(locB?.dayHours['2026-11-03'], 8);
  assert.equal(locB?.percentageOfHours, 50);

  // Перевірка назв об'єктів у днях тижня
  const mondaySummary = weekSummary.days.find((d) => d.date === '2026-11-02');
  assert.deepEqual(mondaySummary?.locations, ['ЖК Сонячний']);

  const tuesdaySummary = weekSummary.days.find((d) => d.date === '2026-11-03');
  assert.deepEqual(tuesdaySummary?.locations, ['Котеджне містечко']);

  // Перевірка прив'язки локації та опису годин до працівника
  const empMelnyk = weekSummary.employeeSummaries.find((e) => e.employeeName === 'Олександр Мельник');
  assert.deepEqual(empMelnyk?.dayLocations['2026-11-02'], ['ЖК Сонячний']);
  assert.deepEqual(empMelnyk?.dayLocations['2026-11-03'], ['Котеджне містечко']);
  assert.deepEqual(empMelnyk?.dayHoursDescriptions['2026-11-02'], ['Підготовка розчину']);
  assert.deepEqual(empMelnyk?.dayHoursDescriptions['2026-11-03'], ['Монтаж риштування']);
});

test('calculateEmployeePayoutSummary рахує денні множники, перевизначення та формує математичний вираз кожного дня', () => {
  const monday = new Date(2026, 10, 2);
  const entries: WorkEntry[] = [
    {
      id: 'r1',
      date: '2026-11-02',
      employeeName: 'Роман',
      location: 'Genk Турки',
      hoursDescription: 'Демонтаж',
      category: 'Загальнобудівельні роботи',
      hoursWorked: 10,
      squareMeters: 0,
      createdAt: 1,
    },
    {
      id: 'r2',
      date: '2026-11-03',
      employeeName: 'Роман',
      location: 'Genk Турки',
      hoursDescription: 'Підготовка',
      taskDescription: 'Стіни',
      category: 'Мурування та кладка',
      hoursWorked: 5,
      squareMeters: 16.5,
      createdAt: 2,
    },
  ];

  const weekSummary = calculateWeekSummary(monday, entries);
  const romanSummary = weekSummary.employeeSummaries.find((e) => e.employeeName === 'Роман');

  const payout = calculateEmployeePayoutSummary(weekSummary.days, romanSummary, {
    hourlyRate: 15,
    sqmRate: 20,
    currency: '€',
    dailyOverrides: {
      '2026-11-02': { hourlyRate: 18 },
    },
  });

  // Пн: 10 год * 18 (перевизначено) = 180 €
  const monRow = payout.dailyRows.find((r) => r.date === '2026-11-02')!;
  assert.equal(monRow.hourlyRate, 18);
  assert.equal(monRow.isHourlyOverridden, true);
  assert.equal(monRow.dayTotal, 180);
  assert.equal(monRow.fullExpression, '10 год × 18 = 180 €');
  assert.deepEqual(monRow.hoursDescriptions, ['Демонтаж']);

  // Вт: 5 год * 15 + 16.5 м² * 20 = 75 + 330 = 405 €
  const tueRow = payout.dailyRows.find((r) => r.date === '2026-11-03')!;
  assert.equal(tueRow.hoursTotal, 75);
  assert.equal(tueRow.sqmTotal, 330);
  assert.equal(tueRow.dayTotal, 405);
  assert.equal(tueRow.fullExpression, '5 год × 15 + 16.5 м² × 20 = 405 €');

  // Загалом за тиждень: 180 + 405 = 585 €
  assert.equal(payout.hoursPayoutTotal, 255);
  assert.equal(payout.sqmPayoutTotal, 330);
  assert.equal(payout.grandTotal, 585);
  assert.equal(payout.weeklySumExpression, '180 + 405 = 585 €');
});

test('додані архівні тижні з фото (30.11–06.12 та 07.12–13.12) мають точні підсумки', () => {
  const archive = getArchivePhotoWorkEntries();

  const week49 = calculateWeekSummary(new Date(2026, 10, 30), archive);
  assert.equal(week49.totalManHours, 260.5);
  assert.equal(week49.totalSquareMeters, 100);
  assert.equal(week49.uniqueEmployeesCount, 7);
  const w49Roman = week49.employeeSummaries.find((e) => e.employeeName === 'Роман');
  const w49Yurovych = week49.employeeSummaries.find((e) => e.employeeName === 'Юрович');
  assert.equal(w49Roman?.totalHours, 35);
  assert.equal(w49Roman?.totalSquareMeters, 15);
  assert.equal(w49Yurovych?.totalHours, 42);
  assert.equal(w49Yurovych?.totalSquareMeters, 15);

  const week50 = calculateWeekSummary(new Date(2026, 11, 7), archive);
  assert.equal(week50.totalManHours, 56);
  assert.equal(week50.totalSquareMeters, 67);
  assert.equal(week50.uniqueEmployeesCount, 5);
  const w50Roman = week50.employeeSummaries.find((e) => e.employeeName === 'Роман');
  const w50Ruslan = week50.employeeSummaries.find((e) => e.employeeName === 'Руслан');
  assert.equal(w50Roman?.totalHours, 16);
  assert.equal(w50Roman?.totalSquareMeters, 13.6);
  assert.equal(w50Ruslan?.totalHours, 0);
  assert.equal(w50Ruslan?.totalSquareMeters, 12.8);
});
