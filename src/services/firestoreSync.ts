import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Employee, EmployeeRateConfig, WorkEntry, EntryRecordType } from '../types';

const ALLOWED_CURRENCIES = new Set(['€', 'грн', '$', 'zł']);
const ALLOWED_RECORD_TYPES = new Set<EntryRecordType>(['both', 'hours_only', 'sqm_only']);
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function toSafeDocId(raw: string, prefix: string): string {
  const trimmed = (raw || '').trim();
  if (SAFE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }
  // Deterministic ASCII-safe hex encoding for arbitrary Unicode names/IDs
  let hash = 2166136261;
  let hexParts = '';
  for (let i = 0; i < trimmed.length; i++) {
    const code = trimmed.charCodeAt(i);
    hash ^= code;
    hash = Math.imul(hash, 16777619);
    if (hexParts.length < 40) {
      hexParts += code.toString(16);
    }
  }
  const unsigned = (hash >>> 0).toString(36);
  return `${prefix}-${unsigned}-${hexParts || '0'}`.slice(0, 120);
}

export function rateIdForEmployee(employeeName: string): string {
  return toSafeDocId(employeeName.trim().toLowerCase(), 'rate');
}

function clampNumber(val: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function sanitizeWorkEntryForCreate(uid: string, entry: WorkEntry) {
  const safeId = toSafeDocId(entry.id, 'entry');
  const safeDate = DATE_REGEX.test(entry.date) ? entry.date : '2026-01-01';
  const taskDescription = (entry.taskDescription || '').trim().slice(0, 200);
  const hoursDescription = (entry.hoursDescription || '').trim().slice(0, 200);
  const notes = (entry.notes || '').trim().slice(0, 500);
  const recordType =
    entry.recordType && ALLOWED_RECORD_TYPES.has(entry.recordType)
      ? entry.recordType
      : undefined;

  return {
    id: safeId,
    ownerId: uid,
    date: safeDate,
    employeeName: (entry.employeeName || 'Працівник').trim().slice(0, 100) || 'Працівник',
    location: (entry.location || 'Genk Турки').trim().slice(0, 120) || 'Genk Турки',
    category: (entry.category || 'Загальнобудівельні роботи').trim().slice(0, 100) || 'Загальнобудівельні роботи',
    hoursWorked: clampNumber(entry.hoursWorked, 0, 24),
    squareMeters: clampNumber(entry.squareMeters, 0, 1000),
    ...(taskDescription ? { taskDescription } : {}),
    ...(hoursDescription ? { hoursDescription } : {}),
    ...(recordType ? { recordType } : {}),
    ...(notes ? { notes } : {}),
    clientCreatedAt: Number(entry.createdAt) || Date.now(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function sanitizeWorkEntryForUpdate(entry: WorkEntry) {
  const safeDate = DATE_REGEX.test(entry.date) ? entry.date : '2026-01-01';
  const recordType: EntryRecordType =
    entry.recordType && ALLOWED_RECORD_TYPES.has(entry.recordType)
      ? entry.recordType
      : entry.hoursWorked > 0 && entry.squareMeters === 0
        ? 'hours_only'
        : entry.hoursWorked === 0 && entry.squareMeters > 0
          ? 'sqm_only'
          : 'both';

  return {
    date: safeDate,
    employeeName: (entry.employeeName || 'Працівник').trim().slice(0, 100) || 'Працівник',
    location: (entry.location || 'Genk Турки').trim().slice(0, 120) || 'Genk Турки',
    taskDescription: (entry.taskDescription || '').trim().slice(0, 200),
    hoursDescription: (entry.hoursDescription || '').trim().slice(0, 200),
    category: (entry.category || 'Загальнобудівельні роботи').trim().slice(0, 100) || 'Загальнобудівельні роботи',
    recordType,
    hoursWorked: clampNumber(entry.hoursWorked, 0, 24),
    squareMeters: clampNumber(entry.squareMeters, 0, 1000),
    notes: (entry.notes || '').trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  };
}

function sanitizeEmployeeForCreate(uid: string, emp: Employee, sortOrder: number) {
  const safeId = toSafeDocId(emp.id, 'emp');
  const color = (emp.color || '').trim().slice(0, 30);
  return {
    id: safeId,
    ownerId: uid,
    name: (emp.name || 'Працівник').trim().slice(0, 100) || 'Працівник',
    role: (emp.role || '').trim().slice(0, 100),
    ...(color ? { color } : {}),
    sortOrder: clampNumber(sortOrder, 0, 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function sanitizeRateConfig(uid: string, employeeName: string, config: EmployeeRateConfig, isUpdate: boolean) {
  const safeCurrency = ALLOWED_CURRENCIES.has(config.currency) ? config.currency : '€';
  const cleanOverrides: Record<string, { hourlyRate?: number; sqmRate?: number }> = {};
  if (config.dailyOverrides) {
    const entries = Object.entries(config.dailyOverrides).slice(0, 366);
    for (const [dateKey, override] of entries) {
      if (DATE_REGEX.test(dateKey) && override) {
        const cleanDay: { hourlyRate?: number; sqmRate?: number } = {};
        if (override.hourlyRate !== undefined) {
          cleanDay.hourlyRate = clampNumber(override.hourlyRate, 0, 100000);
        }
        if (override.sqmRate !== undefined) {
          cleanDay.sqmRate = clampNumber(override.sqmRate, 0, 100000);
        }
        if (cleanDay.hourlyRate !== undefined || cleanDay.sqmRate !== undefined) {
          cleanOverrides[dateKey] = cleanDay;
        }
      }
    }
  }

  const mutableFields = {
    hourlyRate: clampNumber(config.hourlyRate, 0, 100000),
    sqmRate: clampNumber(config.sqmRate, 0, 100000),
    currency: safeCurrency,
    dailyOverrides: cleanOverrides,
    updatedAt: serverTimestamp(),
  };

  if (isUpdate) {
    return mutableFields;
  }

  return {
    ownerId: uid,
    employeeName: employeeName.trim().slice(0, 100) || 'Працівник',
    ...mutableFields,
    createdAt: serverTimestamp(),
  };
}

export async function ensureWorkspaceAndSeedIfEmpty(
  uid: string,
  localEntries: WorkEntry[],
  localEmployees: Employee[],
  localRates: Record<string, EmployeeRateConfig>
): Promise<boolean> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let existsInCloud = false;
  try {
    const snap = await getDoc(userRef);
    existsInCloud = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (existsInCloud) {
    return false;
  }

  try {
    // Batch 1: Create root workspace doc + up to 350 initial documents atomically
    const ops: Array<{ type: 'set'; ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [
      {
        type: 'set',
        ref: userRef,
        data: {
          ownerId: uid,
          seeded: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      },
    ];

    localEmployees.forEach((emp, idx) => {
      const empPayload = sanitizeEmployeeForCreate(uid, emp, idx);
      ops.push({
        type: 'set',
        ref: doc(db, 'users', uid, 'employees', empPayload.id),
        data: empPayload,
      });
    });

    localEntries.forEach((entry) => {
      const entryPayload = sanitizeWorkEntryForCreate(uid, entry);
      ops.push({
        type: 'set',
        ref: doc(db, 'users', uid, 'workEntries', entryPayload.id),
        data: entryPayload,
      });
    });

    Object.entries(localRates).forEach(([empName, cfg]) => {
      if (!empName.trim() || !cfg) return;
      const rateId = rateIdForEmployee(empName);
      ops.push({
        type: 'set',
        ref: doc(db, 'users', uid, 'employeeRates', rateId),
        data: sanitizeRateConfig(uid, empName, cfg, false),
      });
    });

    const CHUNK_SIZE = 400;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const chunk = ops.slice(i, i + CHUNK_SIZE);
      chunk.forEach((op) => {
        batch.set(op.ref, op.data);
      });
      await batch.commit();
    }

    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeToWorkspaceData(
  uid: string,
  callbacks: {
    onEntries: (entries: WorkEntry[], cloudIds: Set<string>) => void;
    onEmployees: (employees: Employee[], cloudIds: Set<string>) => void;
    onRates: (rates: Record<string, EmployeeRateConfig>, cloudRateIds: Set<string>) => void;
  }
): Unsubscribe {
  const entriesPath = `users/${uid}/workEntries`;
  const employeesPath = `users/${uid}/employees`;
  const ratesPath = `users/${uid}/employeeRates`;

  const unsubEntries = onSnapshot(
    query(collection(db, entriesPath), limit(500)),
    (snapshot) => {
      const cloudIds = new Set<string>();
      const list: WorkEntry[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        cloudIds.add(docSnap.id);
        list.push({
          id: docSnap.id,
          date: String(d.date || ''),
          employeeName: String(d.employeeName || ''),
          location: String(d.location || ''),
          taskDescription: d.taskDescription ? String(d.taskDescription) : undefined,
          hoursDescription: d.hoursDescription ? String(d.hoursDescription) : undefined,
          category: String(d.category || 'Загальнобудівельні роботи'),
          recordType: d.recordType as EntryRecordType | undefined,
          hoursWorked: Number(d.hoursWorked) || 0,
          squareMeters: Number(d.squareMeters) || 0,
          notes: d.notes ? String(d.notes) : undefined,
          createdAt: Number(d.clientCreatedAt) || Date.now(),
        });
      });
      callbacks.onEntries(list, cloudIds);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, entriesPath);
    }
  );

  const unsubEmployees = onSnapshot(
    query(collection(db, employeesPath), orderBy('sortOrder', 'asc'), limit(100)),
    (snapshot) => {
      const cloudIds = new Set<string>();
      const list: Employee[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        cloudIds.add(docSnap.id);
        list.push({
          id: docSnap.id,
          name: String(d.name || ''),
          role: String(d.role || ''),
          color: d.color ? String(d.color) : undefined,
        });
      });
      callbacks.onEmployees(list, cloudIds);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, employeesPath);
    }
  );

  const unsubRates = onSnapshot(
    query(collection(db, ratesPath), limit(100)),
    (snapshot) => {
      const cloudRateIds = new Set<string>();
      const map: Record<string, EmployeeRateConfig> = {};
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        cloudRateIds.add(docSnap.id);
        const empName = String(d.employeeName || '').trim();
        if (empName) {
          map[empName] = {
            hourlyRate: Number(d.hourlyRate) || 0,
            sqmRate: Number(d.sqmRate) || 0,
            currency: String(d.currency || '€'),
            dailyOverrides:
              d.dailyOverrides && typeof d.dailyOverrides === 'object'
                ? (d.dailyOverrides as EmployeeRateConfig['dailyOverrides'])
                : {},
          };
        }
      });
      callbacks.onRates(map, cloudRateIds);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, ratesPath);
    }
  );

  return () => {
    unsubEntries();
    unsubEmployees();
    unsubRates();
  };
}

export async function createWorkEntryInCloud(uid: string, entry: WorkEntry): Promise<void> {
  const payload = sanitizeWorkEntryForCreate(uid, entry);
  const path = `users/${uid}/workEntries/${payload.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'workEntries', payload.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorkEntryInCloud(uid: string, entry: WorkEntry): Promise<void> {
  const safeId = toSafeDocId(entry.id, 'entry');
  const path = `users/${uid}/workEntries/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'workEntries', safeId), sanitizeWorkEntryForUpdate(entry));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkEntriesInCloud(uid: string, entryIds: string[]): Promise<void> {
  if (entryIds.length === 0) return;
  const path = `users/${uid}/workEntries`;
  try {
    if (entryIds.length === 1) {
      const safeId = toSafeDocId(entryIds[0], 'entry');
      await deleteDoc(doc(db, 'users', uid, 'workEntries', safeId));
      return;
    }
    const batch = writeBatch(db);
    entryIds.forEach((id) => {
      const safeId = toSafeDocId(id, 'entry');
      batch.delete(doc(db, 'users', uid, 'workEntries', safeId));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addEmployeeInCloud(uid: string, emp: Employee, sortOrder: number): Promise<void> {
  const payload = sanitizeEmployeeForCreate(uid, emp, sortOrder);
  const path = `users/${uid}/employees/${payload.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'employees', payload.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteEmployeeAndEntriesInCloud(
  uid: string,
  employeeIds: string[],
  entryIds: string[]
): Promise<void> {
  const path = `users/${uid}/employees`;
  try {
    const batch = writeBatch(db);
    employeeIds.forEach((id) => {
      const safeId = toSafeDocId(id, 'emp');
      batch.delete(doc(db, 'users', uid, 'employees', safeId));
    });
    entryIds.forEach((id) => {
      const safeId = toSafeDocId(id, 'entry');
      batch.delete(doc(db, 'users', uid, 'workEntries', safeId));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertEmployeeRateInCloud(
  uid: string,
  employeeName: string,
  config: EmployeeRateConfig,
  existsInCloud: boolean
): Promise<void> {
  const rateId = rateIdForEmployee(employeeName);
  const path = `users/${uid}/employeeRates/${rateId}`;
  const docRef = doc(db, 'users', uid, 'employeeRates', rateId);
  try {
    if (existsInCloud) {
      await updateDoc(docRef, sanitizeRateConfig(uid, employeeName, config, true));
    } else {
      await setDoc(docRef, sanitizeRateConfig(uid, employeeName, config, false));
    }
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function resetWorkspaceInCloud(
  uid: string,
  oldEntryIds: string[],
  oldEmployeeIds: string[],
  nextEntries: WorkEntry[],
  nextEmployees: Employee[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ops: Array<
      | { type: 'delete'; ref: ReturnType<typeof doc> }
      | { type: 'set'; ref: ReturnType<typeof doc>; data: Record<string, unknown> }
    > = [];

    oldEntryIds.forEach((id) => {
      ops.push({ type: 'delete', ref: doc(db, 'users', uid, 'workEntries', toSafeDocId(id, 'entry')) });
    });
    oldEmployeeIds.forEach((id) => {
      ops.push({ type: 'delete', ref: doc(db, 'users', uid, 'employees', toSafeDocId(id, 'emp')) });
    });
    nextEmployees.forEach((emp, idx) => {
      const payload = sanitizeEmployeeForCreate(uid, emp, idx);
      ops.push({ type: 'set', ref: doc(db, 'users', uid, 'employees', payload.id), data: payload });
    });
    nextEntries.forEach((entry) => {
      const payload = sanitizeWorkEntryForCreate(uid, entry);
      ops.push({ type: 'set', ref: doc(db, 'users', uid, 'workEntries', payload.id), data: payload });
    });

    const CHUNK_SIZE = 400;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const chunk = ops.slice(i, i + CHUNK_SIZE);
      chunk.forEach((op) => {
        if (op.type === 'delete') batch.delete(op.ref);
        else batch.set(op.ref, op.data);
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
