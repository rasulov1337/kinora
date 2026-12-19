import type { FamilyTree } from "../domain/people/person.mts";
let db: Promise<IDBDatabase>;
function historyStore<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("bloodline-history", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("versions", { autoIncrement: true });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return db.then(
    (database) =>
      new Promise<T>((resolve, reject) => {
        const tx = database.transaction("versions", mode);
        const request = action(tx.objectStore("versions"));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      }),
  );
}
export function snapshot(tree: FamilyTree) {
  return historyStore("readwrite", (store) => {
    const added = store.add({ time: Date.now(), tree });
    const keys = store.getAllKeys();
    keys.onsuccess = () =>
      keys.result.slice(0, -20).forEach((key) => store.delete(key));
    return added;
  });
}
export const versions = (): Promise<{ time: number; tree: FamilyTree }[]> =>
  historyStore("readonly", (store) => store.getAll()).then((rows) =>
    rows.reverse(),
  );
export const eraseHistory = () =>
  historyStore("readwrite", (store) => store.clear());
