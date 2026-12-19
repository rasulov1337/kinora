import { validateBirth, earliestBirth } from "../domain/people/dates.mjs";
export const fields = {
  tukhum: "Tukhum (clan)",
  residence: "Residence",
  birthplace: "Birthplace",
  maidenName: "Maiden name",
  otherNames: "Other names",
  heritage: "Ancestry and places lived",
  occupation: "Occupation",
  contact: "Contact details",
  biography: "Biography and memories",
  sources: "Sources and notes",
  death: "Date of death",
  deathPlace: "Place of death",
};
export function profile(p) {
  validateBirth(p.date);
  const result = {};
  for (const key of Object.keys(fields)) {
    if (p[key] !== undefined && typeof p[key] !== "string")
      throw Error("Invalid " + fields[key]);
    if (p[key]) result[key] = p[key];
  }
  for (const key of ["birthplace", "residence", "deathPlace"]) {
    const point = p.pins?.[key];
    if (!point || !p[key]) continue;
    if (
      !Array.isArray(point) ||
      point.length !== 2 ||
      !point.every(Number.isFinite) ||
      Math.abs(point[0]) > 90 ||
      Math.abs(point[1]) > 180
    )
      throw Error("Invalid location pin.");
    (result.pins ??= {})[key] = point;
  }
  if (p.deceased === true) result.deceased = true;
  if (
    result.death &&
    (!result.deceased ||
      !/^\d{4}-\d\d-\d\d$/.test(result.death) ||
      isNaN(Date.parse(result.death)) ||
      !new Date(result.death).toISOString().startsWith(result.death) ||
      result.death < earliestBirth(p.date))
  )
    throw Error("Check the date of death. It cannot precede birth.");
  return result;
}

export function connection(people, from, to) {
  const index = new Map(people.map((p) => [p.id, p]));
  if (!index.has(from) || !index.has(to) || from === to) return null;
  function walk(root, neighbors) {
    const paths = new Map([[root, [root]]]);
    for (const [id, path] of paths) {
      for (const next of neighbors(id))
        if (!paths.has(next)) paths.set(next, [...path, next]);
    }
    return paths;
  }
  const parents = (id) => index.get(id).parents;
  const a = walk(from, parents),
    b = walk(to, parents);
  const common = [...a.keys()]
    .filter((id) => b.has(id))
    .sort(
      (x, y) =>
        a.get(x).length + b.get(x).length - a.get(y).length - b.get(y).length,
    )[0];
  if (!common) {
    const graph = new Map(people.map((p) => [p.id, [...p.parents]]));
    for (const p of people)
      for (const parent of p.parents) graph.get(parent).push(p.id);
    const path = walk(from, (id) => graph.get(id)).get(to);
    if (!path) return null;
    return {
      path,
      label:
        parents(path[1]).includes(from) &&
        path.length === 3 &&
        parents(path[1]).includes(to)
          ? "Co-parent"
          : "Connected through family",
    };
  }
  const path = a.get(common).concat(b.get(common).slice(0, -1).reverse());
  const up = a.get(common).length - 1,
    down = b.get(common).length - 1;
  return {
    path,
    label: relationshipLabel(index.get(from), index.get(to), up, down),
  };
}

function relationshipLabel(from, to, up, down) {
  const gender = (m, f, n) =>
    to.sex === "Male" ? m : to.sex === "Female" ? f : n;
  const great = (n) =>
    n > 4 ? n + "× great-" : "great-".repeat(Math.max(n, 0));
  let label;
  if (!up || !down)
    label =
      great(up + down - 2) +
      (up + down > 1 ? "grand" : "") +
      (up
        ? gender("father", "mother", "parent")
        : gender("son", "daughter", "child"));
  else if (up === 1 && down === 1)
    label =
      (from.parents.length === 2 &&
      to.parents.length === 2 &&
      to.parents.some((id) => !from.parents.includes(id))
        ? "half-"
        : "") + gender("brother", "sister", "sibling");
  else if (up === 1 || down === 1)
    label =
      great(Math.max(up, down) - 2) +
      (up > down
        ? gender("uncle", "aunt", "parent’s sibling")
        : gender("nephew", "niece", "sibling’s child"));
  else {
    const degree = Math.min(up, down) - 1,
      d = Math.abs(up - down);
    const ordinal =
      ["", "first", "second", "third", "fourth", "fifth"][degree] ||
      degree +
        ([11, 12, 13].includes(degree % 100)
          ? "th"
          : ["th", "st", "nd", "rd"][degree % 10] || "th");
    label =
      ordinal +
      " cousin" +
      (d
        ? " " +
          (d === 1 ? "once" : d === 2 ? "twice" : d + " times") +
          " removed"
        : "");
  }
  return label[0].toUpperCase() + label.slice(1);
}

export function familyScope(people, root, mode) {
  const index = new Map(people.map((p) => [p.id, p]));
  const children = new Map(people.map((p) => [p.id, []]));
  for (const p of people)
    for (const id of p.parents) children.get(id).push(p.id);

  // First walk up to every ancestor. From there we can only walk down.
  // Going back up through a child would include unrelated co-parents.
  const ancestors = new Map([[root.id, 0]]);
  if (mode !== "Descendants") {
    for (const [id, depth] of ancestors)
      for (const parent of index.get(id).parents)
        if (!ancestors.has(parent)) ancestors.set(parent, depth + 1);
  }
  const labels = new Map([[root.id, "Focus"]]);
  for (const [id, up] of ancestors)
    if (up) labels.set(id, relationshipLabel(root, index.get(id), up, 0));

  if (mode !== "Ancestors") {
    const queue = Array.from(ancestors, ([id, up]) => ({ id, up, down: 0 }));
    const distance = new Map(ancestors);
    for (const { id, up, down } of queue) {
      for (const child of children.get(id)) {
        const length = up + down + 1;
        if (ancestors.has(child) || distance.get(child) <= length) continue;
        distance.set(child, length);
        labels.set(
          child,
          relationshipLabel(root, index.get(child), up, down + 1),
        );
        queue.push({ id: child, up, down: down + 1 });
      }
    }
  }
  const visible = people
    .filter((p) => labels.has(p.id))
    .map((p) => ({
      ...p,
      parents: p.parents.filter((id) => labels.has(id)),
      ...(p.husbandId && !labels.has(p.husbandId) ? { husbandId: null } : {}),
    }));
  return { visible, labels };
}

let db;
function historyStore(mode, action) {
  db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("bloodline-history", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("versions", { autoIncrement: true });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return db.then(
    (database) =>
      new Promise((resolve, reject) => {
        const tx = database.transaction("versions", mode);
        const request = action(tx.objectStore("versions"));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      }),
  );
}
export function snapshot(tree) {
  return historyStore("readwrite", (store) => {
    const added = store.add({ time: Date.now(), tree });
    const keys = store.getAllKeys();
    keys.onsuccess = () =>
      keys.result.slice(0, -20).forEach((key) => store.delete(key));
    return added;
  });
}
export const versions = () =>
  historyStore("readonly", (store) => store.getAll()).then((rows) =>
    rows.reverse(),
  );
export const eraseHistory = () =>
  historyStore("readwrite", (store) => store.clear());

const encode = new TextEncoder();
async function key(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    encode.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function lock(text, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key(password, salt),
    encode.encode(text),
  );
  return new Blob(["BL01", salt, iv, data]);
}
export async function unlock(file, password) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 4)) !== "BL01")
    throw Error("Invalid backup format.");
  try {
    return new TextDecoder().decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: bytes.slice(20, 32) },
        await key(password, bytes.slice(4, 20)),
        bytes.slice(32),
      ),
    );
  } catch {
    throw Error("Incorrect password or damaged backup.");
  }
}
