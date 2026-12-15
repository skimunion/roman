import { Employee, WorkEntry, WorkCategory } from '../types';
import { getMondayOfWeek, formatDateKey } from './dateUtils';

export const INITIAL_EMPLOYEES: Employee[] = [
  { id: 'emp-1', name: 'Роман', role: 'зам по ніхуям', color: 'amber' },
  { id: 'emp-2', name: 'Назар', role: 'зам', color: 'indigo' },
  { id: 'emp-3', name: 'Славік', role: '', color: 'rose' },
  { id: 'emp-4', name: 'Руслан', role: '', color: 'sky' },
  { id: 'emp-5', name: 'Саша', role: '', color: 'purple' },
  { id: 'emp-6', name: 'Борис', role: '', color: 'teal' },
  { id: 'emp-7', name: 'Ігор', role: 'бос', color: 'emerald' },
  { id: 'emp-8', name: 'Сергій', role: '', color: 'cyan' },
  { id: 'emp-9', name: 'Юрович', role: '', color: 'orange' },
];

export const INITIAL_LOCATIONS: string[] = [
  'Genk Турки',
  'Louven',
];

export const WORK_CATEGORIES: WorkCategory[] = [
  'Мурування та кладка',
  'Бетон та фундамент',
  'Малярні роботи',
  'Утеплення та фасад',
  'Загальнобудівельні роботи',
];

/**
 * Додаткові дані з фотографій користувача за попередні тижні:
 * - Тиждень 49: 30.11 – 06.12.2026 (260.5 год., 100 м²)
 * - Тиждень 50: 07.12 – 13.12.2026 (56 год., 67 м²)
 */
export function getArchivePhotoWorkEntries(): WorkEntry[] {
  let idCounter = 1000;
  const now = Date.now();

  const makeEntry = (
    date: string,
    employeeName: string,
    location: string,
    hoursWorked: number,
    squareMeters: number,
    taskDescription?: string
  ): WorkEntry => {
    const recordType =
      hoursWorked > 0 && squareMeters > 0
        ? 'both'
        : squareMeters > 0
          ? 'sqm_only'
          : 'hours_only';
    const category: WorkCategory =
      squareMeters > 0 ? 'Мурування та кладка' : 'Загальнобудівельні роботи';

    return {
      id: `photo-archive-${idCounter++}`,
      date,
      employeeName,
      location,
      ...(taskDescription ? { taskDescription } : {}),
      category,
      recordType,
      hoursWorked,
      squareMeters,
      createdAt: now - idCounter * 1000,
    };
  };

  return [
    // =========================================================
    // ТИЖДЕНЬ 49: 30.11 – 06.12.2026 (260.5 год., 100 м²)
    // =========================================================
    // Пн 30.11 - Louven (36г)
    makeEntry('2026-11-30', 'Роман', 'Louven', 8, 0),
    makeEntry('2026-11-30', 'Борис', 'Louven', 8, 0),
    makeEntry('2026-11-30', 'Юрович', 'Louven', 8, 0),
    makeEntry('2026-11-30', 'Назар', 'Louven', 4, 0),
    makeEntry('2026-11-30', 'Ігор', 'Louven', 4, 0),
    makeEntry('2026-11-30', 'Сергій', 'Louven', 4, 0),

    // Вт 01.12 - Louven (39г, 30м²)
    makeEntry('2026-12-01', 'Роман', 'Louven', 6.5, 5, 'паротерм'),
    makeEntry('2026-12-01', 'Борис', 'Louven', 6.5, 5, 'паротерм'),
    makeEntry('2026-12-01', 'Юрович', 'Louven', 6.5, 5, 'паротерм'),
    makeEntry('2026-12-01', 'Назар', 'Louven', 6.5, 5, 'паротерм'),
    makeEntry('2026-12-01', 'Ігор', 'Louven', 6.5, 5, 'паротерм'),
    makeEntry('2026-12-01', 'Сергій', 'Louven', 6.5, 5, 'паротерм'),

    // Ср 02.12 - Louven (42г, 42м²)
    makeEntry('2026-12-02', 'Роман', 'Louven', 6, 6, 'паротерм'),
    makeEntry('2026-12-02', 'Славік', 'Louven', 6, 6, 'паротерм'),
    makeEntry('2026-12-02', 'Борис', 'Louven', 6, 6, 'паротерм'),
    makeEntry('2026-12-02', 'Юрович', 'Louven', 6, 6, 'паротерм'),
    makeEntry('2026-12-02', 'Назар', 'Louven', 6, 6, 'паротерм'),
    makeEntry('2026-12-02', 'Ігор', 'Louven', 6, 6, 'паротерм'),
    makeEntry('2026-12-02', 'Сергій', 'Louven', 6, 6),

    // Чт 03.12 - Louven (45.5г, 21м²)
    makeEntry('2026-12-03', 'Роман', 'Louven', 6.5, 3, 'Бетон блок'),
    makeEntry('2026-12-03', 'Славік', 'Louven', 6.5, 3, 'Бетон блок'),
    makeEntry('2026-12-03', 'Борис', 'Louven', 6.5, 3, 'Бетон блок'),
    makeEntry('2026-12-03', 'Юрович', 'Louven', 6.5, 3, 'Бетон блок'),
    makeEntry('2026-12-03', 'Назар', 'Louven', 6.5, 3, 'Бетон блок'),
    makeEntry('2026-12-03', 'Ігор', 'Louven', 6.5, 3, 'Бетон блок'),
    makeEntry('2026-12-03', 'Сергій', 'Louven', 6.5, 3, 'Бетон блок'),

    // Пт 04.12 - Louven (56г, 7м²)
    makeEntry('2026-12-04', 'Роман', 'Louven', 8, 1, 'Ітонг'),
    makeEntry('2026-12-04', 'Славік', 'Louven', 8, 1, 'Ітонг'),
    makeEntry('2026-12-04', 'Борис', 'Louven', 8, 1, 'Ітонг'),
    makeEntry('2026-12-04', 'Юрович', 'Louven', 8, 1),
    makeEntry('2026-12-04', 'Назар', 'Louven', 8, 1, 'Ітонг'),
    makeEntry('2026-12-04', 'Ігор', 'Louven', 8, 1, 'Ітонг'),
    makeEntry('2026-12-04', 'Сергій', 'Louven', 8, 1, 'Ітонг'),

    // Сб 05.12 - Genk Турки (42г)
    makeEntry('2026-12-05', 'Славік', 'Genk Турки', 7, 0),
    makeEntry('2026-12-05', 'Борис', 'Genk Турки', 7, 0),
    makeEntry('2026-12-05', 'Юрович', 'Genk Турки', 7, 0),
    makeEntry('2026-12-05', 'Назар', 'Genk Турки', 7, 0),
    makeEntry('2026-12-05', 'Ігор', 'Genk Турки', 7, 0),
    makeEntry('2026-12-05', 'Сергій', 'Genk Турки', 7, 0),

    // =========================================================
    // ТИЖДЕНЬ 50: 07.12 – 13.12.2026 (56 год., 67 м²)
    // =========================================================
    // Пн 07.12 - Louven (20м²)
    makeEntry('2026-12-07', 'Роман', 'Louven', 0, 5, 'паротерм'),
    makeEntry('2026-12-07', 'Славік', 'Louven', 0, 5, 'паротерм'),
    makeEntry('2026-12-07', 'Борис', 'Louven', 0, 5, 'паротерм'),
    makeEntry('2026-12-07', 'Ігор', 'Louven', 0, 5, 'паротерм'),

    // Вт 08.12 - Louven (18м²)
    makeEntry('2026-12-08', 'Роман', 'Louven', 0, 4.5, 'паротерм'),
    makeEntry('2026-12-08', 'Славік', 'Louven', 0, 4.5, 'паротерм'),
    makeEntry('2026-12-08', 'Борис', 'Louven', 0, 4.5, 'паротерм'),
    makeEntry('2026-12-08', 'Руслан', 'Louven', 0, 4.5, 'паротерм'),

    // Ср 09.12 - Louven (12.6м²)
    makeEntry('2026-12-09', 'Славік', 'Louven', 0, 4.2, 'паротерм'),
    makeEntry('2026-12-09', 'Борис', 'Louven', 0, 4.2, 'паротерм'),
    makeEntry('2026-12-09', 'Руслан', 'Louven', 0, 4.2, 'паротерм'),

    // Чт 10.12 - Louven (16.4м²)
    makeEntry('2026-12-10', 'Роман', 'Louven', 0, 4.1, 'паротерм'),
    makeEntry('2026-12-10', 'Славік', 'Louven', 0, 4.1, 'паротерм'),
    makeEntry('2026-12-10', 'Борис', 'Louven', 0, 4.1, 'паротерм'),
    makeEntry('2026-12-10', 'Руслан', 'Louven', 0, 4.1, 'паротерм'),

    // Пт 11.12 - Genk Турки (32г)
    makeEntry('2026-12-11', 'Роман', 'Genk Турки', 8, 0),
    makeEntry('2026-12-11', 'Славік', 'Genk Турки', 8, 0),
    makeEntry('2026-12-11', 'Борис', 'Genk Турки', 8, 0),
    makeEntry('2026-12-11', 'Ігор', 'Genk Турки', 8, 0),

    // Сб 12.12 - Genk Турки (24г)
    makeEntry('2026-12-12', 'Роман', 'Genk Турки', 8, 0),
    makeEntry('2026-12-12', 'Славік', 'Genk Турки', 8, 0),
    makeEntry('2026-12-12', 'Борис', 'Genk Турки', 8, 0),
  ];
}

/**
 * Початкові дані з фотографії користувача:
 * Локації: Genk Турки (Пн-Вт) та Louven (Ср-Сб)
 * Працівники: Роман, Назар, Славік, Руслан, Саша, Борис, Ігор, Сергій
 * Разом за тиждень: 80 годин та 243 м²
 */
export function getInitialWorkEntries(referenceDate: Date = new Date()): WorkEntry[] {
  const monday = getMondayOfWeek(referenceDate);

  const getDateStr = (offsetDays: number) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + offsetDays);
    return formatDateKey(d);
  };

  const mon = getDateStr(0); // Пн
  const tue = getDateStr(1); // Вт
  const wed = getDateStr(2); // Ср
  const thu = getDateStr(3); // Чт
  const fri = getDateStr(4); // Пт
  const sat = getDateStr(5); // Сб

  let idCounter = 1;
  const now = Date.now();

  const currentWeekEntries: WorkEntry[] = [
    // Пн 02.11 - Genk Турки (Разом: 8г)
    {
      id: `entry-${idCounter++}`,
      date: mon,
      employeeName: 'Ігор',
      location: 'Genk Турки',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 4,
      squareMeters: 0,
      createdAt: now - 600000,
    },
    {
      id: `entry-${idCounter++}`,
      date: mon,
      employeeName: 'Сергій',
      location: 'Genk Турки',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 4,
      squareMeters: 0,
      createdAt: now - 590000,
    },

    // Вт 03.11 - Genk Турки (Разом: 50г)
    {
      id: `entry-${idCounter++}`,
      date: tue,
      employeeName: 'Роман',
      location: 'Genk Турки',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 10,
      squareMeters: 0,
      createdAt: now - 500000,
    },
    {
      id: `entry-${idCounter++}`,
      date: tue,
      employeeName: 'Назар',
      location: 'Genk Турки',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 10,
      squareMeters: 0,
      createdAt: now - 490000,
    },
    {
      id: `entry-${idCounter++}`,
      date: tue,
      employeeName: 'Славік',
      location: 'Genk Турки',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 10,
      squareMeters: 0,
      createdAt: now - 480000,
    },
    {
      id: `entry-${idCounter++}`,
      date: tue,
      employeeName: 'Саша',
      location: 'Genk Турки',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 10,
      squareMeters: 0,
      createdAt: now - 470000,
    },
    {
      id: `entry-${idCounter++}`,
      date: tue,
      employeeName: 'Борис',
      location: 'Genk Турки',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 10,
      squareMeters: 0,
      createdAt: now - 460000,
    },

    // Ср 04.11 - Louven (Разом: 12г)
    {
      id: `entry-${idCounter++}`,
      date: wed,
      employeeName: 'Роман',
      location: 'Louven',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 4,
      squareMeters: 0,
      createdAt: now - 400000,
    },
    {
      id: `entry-${idCounter++}`,
      date: wed,
      employeeName: 'Назар',
      location: 'Louven',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 4,
      squareMeters: 0,
      createdAt: now - 390000,
    },
    {
      id: `entry-${idCounter++}`,
      date: wed,
      employeeName: 'Ігор',
      location: 'Louven',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 4,
      squareMeters: 0,
      createdAt: now - 380000,
    },

    // Чт 05.11 - Louven (Разом: 99м²)
    {
      id: `entry-${idCounter++}`,
      date: thu,
      employeeName: 'Роман',
      location: 'Louven',
      taskDescription: 'Стіни',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 16.5,
      createdAt: now - 300000,
    },
    {
      id: `entry-${idCounter++}`,
      date: thu,
      employeeName: 'Назар',
      location: 'Louven',
      taskDescription: 'Стіни',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 16.5,
      createdAt: now - 290000,
    },
    {
      id: `entry-${idCounter++}`,
      date: thu,
      employeeName: 'Славік',
      location: 'Louven',
      taskDescription: 'Стіни',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 16.5,
      createdAt: now - 280000,
    },
    {
      id: `entry-${idCounter++}`,
      date: thu,
      employeeName: 'Руслан',
      location: 'Louven',
      taskDescription: 'Стіни',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 16.5,
      createdAt: now - 270000,
    },
    {
      id: `entry-${idCounter++}`,
      date: thu,
      employeeName: 'Саша',
      location: 'Louven',
      taskDescription: 'Стіни',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 16.5,
      createdAt: now - 260000,
    },
    {
      id: `entry-${idCounter++}`,
      date: thu,
      employeeName: 'Ігор',
      location: 'Louven',
      taskDescription: 'Стіни',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 16.5,
      createdAt: now - 250000,
    },

    // Пт 06.11 - Louven (Разом: 10г та 104м²)
    {
      id: `entry-${idCounter++}`,
      date: fri,
      employeeName: 'Роман',
      location: 'Louven',
      taskDescription: 'Перегородки',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 26,
      createdAt: now - 200000,
    },
    {
      id: `entry-${idCounter++}`,
      date: fri,
      employeeName: 'Назар',
      location: 'Louven',
      taskDescription: 'Перегородки',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 26,
      createdAt: now - 190000,
    },
    {
      id: `entry-${idCounter++}`,
      date: fri,
      employeeName: 'Славік',
      location: 'Louven',
      taskDescription: 'Перегородки',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 26,
      createdAt: now - 180000,
    },
    {
      id: `entry-${idCounter++}`,
      date: fri,
      employeeName: 'Руслан',
      location: 'Louven',
      category: 'Загальнобудівельні роботи',
      recordType: 'hours_only',
      hoursWorked: 10,
      squareMeters: 0,
      createdAt: now - 170000,
    },
    {
      id: `entry-${idCounter++}`,
      date: fri,
      employeeName: 'Ігор',
      location: 'Louven',
      taskDescription: 'Перегородки',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 26,
      createdAt: now - 160000,
    },

    // Сб 07.11 - Louven (Разом: 40м²)
    {
      id: `entry-${idCounter++}`,
      date: sat,
      employeeName: 'Роман',
      location: 'Louven',
      taskDescription: 'Фасад',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 10,
      createdAt: now - 100000,
    },
    {
      id: `entry-${idCounter++}`,
      date: sat,
      employeeName: 'Назар',
      location: 'Louven',
      taskDescription: 'Фасад',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 10,
      createdAt: now - 90000,
    },
    {
      id: `entry-${idCounter++}`,
      date: sat,
      employeeName: 'Славік',
      location: 'Louven',
      taskDescription: 'Фасад',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 10,
      createdAt: now - 80000,
    },
    {
      id: `entry-${idCounter++}`,
      date: sat,
      employeeName: 'Ігор',
      location: 'Louven',
      taskDescription: 'Фасад',
      category: 'Мурування та кладка',
      recordType: 'sqm_only',
      hoursWorked: 0,
      squareMeters: 10,
      createdAt: now - 70000,
    },
  ];

  const existingKeys = new Set(
    currentWeekEntries.map((e) => `${e.date}::${e.employeeName.trim()}`)
  );
  const archiveEntries = getArchivePhotoWorkEntries().filter(
    (e) => !existingKeys.has(`${e.date}::${e.employeeName.trim()}`)
  );

  return [...currentWeekEntries, ...archiveEntries];
}
