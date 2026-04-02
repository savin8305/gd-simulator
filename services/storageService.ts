/**
 * Persistent Storage Service — IndexedDB with localStorage fallback.
 * Handles session records, player profiles, and room data.
 * Survives browser restarts, tab crashes, and storage quota issues.
 */

const DB_NAME = 'arena_gd';
const DB_VERSION = 1;

let db: IDBDatabase | null = null;

function openDB(): Promise<IDBDatabase> {
  if (db) return Promise.resolve(db);
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains('profile')) {
        database.createObjectStore('profile', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('sessions')) {
        const store = database.createObjectStore('sessions', { keyPath: 'id' });
        store.createIndex('date', 'date', { unique: false });
      }
      if (!database.objectStoreNames.contains('settings')) {
        database.createObjectStore('settings', { keyPath: 'key' });
      }
    };
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  });
}

async function getStore(name: string, mode: IDBTransactionMode = 'readonly'): Promise<IDBObjectStore> {
  const database = await openDB();
  return database.transaction(name, mode).objectStore(name);
}

// ── Profile ──

export async function saveProfileDB(profile: any): Promise<void> {
  try {
    const store = await getStore('profile', 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.put({ id: 'player', ...profile });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    localStorage.setItem('arena_gd_profile', JSON.stringify(profile));
  }
}

export async function loadProfileDB(): Promise<any | null> {
  try {
    const store = await getStore('profile');
    return new Promise((resolve) => {
      const req = store.get('player');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => {
        const fallback = localStorage.getItem('arena_gd_profile');
        resolve(fallback ? JSON.parse(fallback) : null);
      };
    });
  } catch {
    const fallback = localStorage.getItem('arena_gd_profile');
    return fallback ? JSON.parse(fallback) : null;
  }
}

// ── Sessions ──

export async function saveSessionDB(session: any): Promise<void> {
  try {
    const store = await getStore('sessions', 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.put(session);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    const existing = JSON.parse(localStorage.getItem('arena_gd_sessions') || '[]');
    existing.unshift(session);
    localStorage.setItem('arena_gd_sessions', JSON.stringify(existing.slice(0, 100)));
  }
}

export async function loadSessionsDB(): Promise<any[]> {
  try {
    const store = await getStore('sessions');
    return new Promise((resolve) => {
      const req = store.index('date').openCursor(null, 'prev');
      const results: any[] = [];
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor && results.length < 100) {
          results.push(cursor.value);
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      req.onerror = () => {
        const fallback = localStorage.getItem('arena_gd_sessions');
        resolve(fallback ? JSON.parse(fallback) : []);
      };
    });
  } catch {
    const fallback = localStorage.getItem('arena_gd_sessions');
    return fallback ? JSON.parse(fallback) : [];
  }
}

// ── Settings ──

export async function saveSetting(key: string, value: any): Promise<void> {
  try {
    const store = await getStore('settings', 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.put({ key, value });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    localStorage.setItem(`arena_setting_${key}`, JSON.stringify(value));
  }
}

export async function loadSetting(key: string): Promise<any | null> {
  try {
    const store = await getStore('settings');
    return new Promise((resolve) => {
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result?.value ?? null);
      req.onerror = () => {
        const fallback = localStorage.getItem(`arena_setting_${key}`);
        resolve(fallback ? JSON.parse(fallback) : null);
      };
    });
  } catch {
    const fallback = localStorage.getItem(`arena_setting_${key}`);
    return fallback ? JSON.parse(fallback) : null;
  }
}
