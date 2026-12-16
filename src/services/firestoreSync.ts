import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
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

async function ensureWorkspaceRootExists(uid: string): Promise<{ existed: boolean; seeded: boolean }> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    return {
      existed: true,
      seeded: Boolean(snap.data()?.seeded),
    };
  }

  try {
    await setDoc(userRef, {
      ownerId: uid,
      seeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { existed: false, seeded: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }
}

export async function ensureWorkspaceAndSeedIfEmpty(
  uid: string,
  localEntries: WorkEntry[],
  localEmployees: Employee[],
  localRates: Record<string, EmployeeRateConfig>
): Promise<boolean> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  const { existed, seeded } = await ensureWorkspaceRootExists(uid);
  if (existed && seeded) {
    return false;
  }

  // Verify subcollections are truly empty before seeding so interrupted seeds never overwrite cloud records
  try {
    const [existingEmployeesSnap, existingEntriesSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'employees'), where('ownerId', '==', uid), limit(1))),
      getDocs(query(collection(db, 'users', uid, 'workEntries'), where('ownerId', '==', uid), limit(1))),
    ]);

    if (!existingEmployeesSnap.empty || !existingEntriesSnap.empty) {
      await updateDoc(userRef, {
        seeded: true,
        updatedAt: serverTimestamp(),
      });
      return false;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, userPath);
  }

  try {
    const opsMap = new Map<string, { ref: ReturnType<typeof doc>; data: Record<string, unknown> }>();

    localEmployees.forEach((emp, idx) => {
      const empPayload = sanitizeEmployeeForCreate(uid, emp, idx);
      const key = `employees/${empPayload.id}`;
      opsMap.set(key, {
        ref: doc(db, 'users', uid, 'employees', empPayload.id),
        data: empPayload,
      });
    });

    localEntries.forEach((entry) => {
      const entryPayload = sanitizeWorkEntryForCreate(uid, entry);
      const key = `workEntries/${entryPayload.id}`;
      opsMap.set(key, {
        ref: doc(db, 'users', uid, 'workEntries', entryPayload.id),
        data: entryPayload,
      });
    });

    Object.entries(localRates).forEach(([empName, cfg]) => {
      if (!empName.trim() || !cfg) return;
      const rateId = rateIdForEmployee(empName);
      const key = `employeeRates/${rateId}`;
      opsMap.set(key, {
        ref: doc(db, 'users', uid, 'employeeRates', rateId),
        data: sanitizeRateConfig(uid, empName, cfg, false),
      });
    });

    const ops = Array.from(opsMap.values());
    const CHUNK_SIZE = 400;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const chunk = ops.slice(i, i + CHUNK_SIZE);
      chunk.forEach((op) => {
        batch.set(op.ref, op.data);
      });
      await batch.commit();
    }

    await updateDoc(userRef, {
      seeded: true,
      updatedAt: serverTimestamp(),
    });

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
    onError: (err: Error) => void;
  }
): Unsubscribe {
  const entriesPath = `users/${uid}/workEntries`;
  const employeesPath = `users/${uid}/employees`;
  const ratesPath = `users/${uid}/employeeRates`;

  const reportListenerError = (error: unknown, path: string) => {
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch (wrapped) {
      callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  const unsubEntries = onSnapshot(
    query(collection(db, entriesPath), where('ownerId', '==', uid), limit(500)),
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
      reportListenerError(error, entriesPath);
    }
  );

  const unsubEmployees = onSnapshot(
    query(collection(db, employeesPath), where('ownerId', '==', uid), limit(100)),
    (snapshot) => {
      const cloudIds = new Set<string>();
      const rows: Array<Employee & { sortOrder: number }> = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        cloudIds.add(docSnap.id);
        rows.push({
          id: docSnap.id,
          name: String(d.name || ''),
          role: String(d.role || ''),
          color: d.color ? String(d.color) : undefined,
          sortOrder: Number.isFinite(Number(d.sortOrder)) ? Number(d.sortOrder) : 999,
        });
      });
      rows.sort((a, b) => a.sortOrder - b.sortOrder);
      callbacks.onEmployees(
        rows.map(({ sortOrder: _sortOrder, ...emp }) => emp),
        cloudIds
      );
    },
    (error) => {
      reportListenerError(error, employeesPath);
    }
  );

  const unsubRates = onSnapshot(
    query(collection(db, ratesPath), where('ownerId', '==', uid), limit(100)),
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
      reportListenerError(error, ratesPath);
    }
  );

  return () => {
    unsubEntries();
    unsubEmployees();
    unsubRates();
  };
}

export async function createWorkEntryInCloud(uid: string, entry: WorkEntry): Promise<void> {
  const safeId = toSafeDocId(entry.id, 'entry');
  const path = `users/${uid}/workEntries/${safeId}`;
  const docRef = doc(db, 'users', uid, 'workEntries', safeId);

  let exists = false;
  try {
    const snap = await getDoc(docRef);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (exists) {
    try {
      await updateDoc(docRef, sanitizeWorkEntryForUpdate(entry));
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  await ensureWorkspaceRootExists(uid);
  try {
    await setDoc(docRef, sanitizeWorkEntryForCreate(uid, entry));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorkEntryInCloud(uid: string, entry: WorkEntry): Promise<void> {
  await createWorkEntryInCloud(uid, entry);
}

export async function deleteWorkEntriesInCloud(uid: string, entryIds: string[]): Promise<void> {
  if (entryIds.length === 0) return;
  const path = `users/${uid}/workEntries`;
  const uniqueSafeIds = Array.from(new Set(entryIds.map((id) => toSafeDocId(id, 'entry'))));
  try {
    if (uniqueSafeIds.length === 1) {
      await deleteDoc(doc(db, 'users', uid, 'workEntries', uniqueSafeIds[0]));
      return;
    }
    const batch = writeBatch(db);
    uniqueSafeIds.forEach((safeId) => {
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
  const docRef = doc(db, 'users', uid, 'employees', payload.id);

  let exists = false;
  try {
    const snap = await getDoc(docRef);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (exists) {
    try {
      await updateDoc(docRef, {
        name: payload.name,
        role: payload.role,
        ...(payload.color ? { color: payload.color } : {}),
        sortOrder: payload.sortOrder,
        updatedAt: serverTimestamp(),
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  await ensureWorkspaceRootExists(uid);
  try {
    await setDoc(docRef, payload);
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
  const uniqueEmpIds = Array.from(new Set(employeeIds.map((id) => toSafeDocId(id, 'emp'))));
  const uniqueEntryIds = Array.from(new Set(entryIds.map((id) => toSafeDocId(id, 'entry'))));
  try {
    const batch = writeBatch(db);
    uniqueEmpIds.forEach((safeId) => {
      batch.delete(doc(db, 'users', uid, 'employees', safeId));
    });
    uniqueEntryIds.forEach((safeId) => {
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
  config: EmployeeRateConfig
): Promise<void> {
  const rateId = rateIdForEmployee(employeeName);
  const path = `users/${uid}/employeeRates/${rateId}`;
  const docRef = doc(db, 'users', uid, 'employeeRates', rateId);

  let exists = false;
  try {
    const snap = await getDoc(docRef);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (exists) {
    try {
      await updateDoc(docRef, sanitizeRateConfig(uid, employeeName, config, true));
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  await ensureWorkspaceRootExists(uid);
  try {
    await setDoc(docRef, sanitizeRateConfig(uid, employeeName, config, false));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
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
  await ensureWorkspaceRootExists(uid);

  // Step 1: Delete existing records first so recreating matching IDs is always a clean CREATE
  try {
    const deleteRefs: Array<ReturnType<typeof doc>> = [];
    const seenDeleteKeys = new Set<string>();

    oldEntryIds.forEach((id) => {
      const safeId = toSafeDocId(id, 'entry');
      const key = `workEntries/${safeId}`;
      if (!seenDeleteKeys.has(key)) {
        seenDeleteKeys.add(key);
        deleteRefs.push(doc(db, 'users', uid, 'workEntries', safeId));
      }
    });

    oldEmployeeIds.forEach((id) => {
      const safeId = toSafeDocId(id, 'emp');
      const key = `employees/${safeId}`;
      if (!seenDeleteKeys.has(key)) {
        seenDeleteKeys.add(key);
        deleteRefs.push(doc(db, 'users', uid, 'employees', safeId));
      }
    });

    const CHUNK_SIZE = 400;
    for (let i = 0; i < deleteRefs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      deleteRefs.slice(i, i + CHUNK_SIZE).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  // Step 2: Create fresh sample records
  try {
    const createOps: Array<{ ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [];
    const seenCreateKeys = new Set<string>();

    nextEmployees.forEach((emp, idx) => {
      const payload = sanitizeEmployeeForCreate(uid, emp, idx);
      const key = `employees/${payload.id}`;
      if (!seenCreateKeys.has(key)) {
        seenCreateKeys.add(key);
        createOps.push({ ref: doc(db, 'users', uid, 'employees', payload.id), data: payload });
      }
    });

    nextEntries.forEach((entry) => {
      const payload = sanitizeWorkEntryForCreate(uid, entry);
      const key = `workEntries/${payload.id}`;
      if (!seenCreateKeys.has(key)) {
        seenCreateKeys.add(key);
        createOps.push({ ref: doc(db, 'users', uid, 'workEntries', payload.id), data: payload });
      }
    });

    const CHUNK_SIZE = 400;
    for (let i = 0; i < createOps.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      createOps.slice(i, i + CHUNK_SIZE).forEach((op) => batch.set(op.ref, op.data));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
