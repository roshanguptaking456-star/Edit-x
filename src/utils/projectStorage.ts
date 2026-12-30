import {
  AspectRatio,
  AudioTrackItem,
  MediaClip,
  ProjectItem,
  StickerLayer,
  TextLayer,
} from "@/types/editor";

const DB_NAME = "editx_studio_db";
const DB_VERSION = 1;
const STORE_PROJECTS = "projects";
const STORE_BLOBS = "blobs";

export interface SavedProjectData {
  id: string;
  name: string;
  aspectRatio: AspectRatio;
  updatedAt: string;
  gradient: string;
  templateId?: string;
  clips: MediaClip[];
  texts: TextLayer[];
  stickers: StickerLayer[];
  audioTracks: AudioTrackItem[];
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB not supported"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveBlobFromUrl(key: string, url: string): Promise<void> {
  if (!url || !url.startsWith("blob:")) return;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, "readwrite");
      tx.objectStore(STORE_BLOBS).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore blob fetch errors
  }
}

async function loadBlobUrl(key: string): Promise<string | null> {
  try {
    const db = await openDB();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, "readonly");
      const req = tx.objectStore(STORE_BLOBS).get(key);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!blob) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function saveProjectToDB(project: SavedProjectData): Promise<void> {
  // Persist any blob: URLs for clips and audio tracks
  const clipsToSave = await Promise.all(
    project.clips.map(async (c) => {
      if (c.url && c.url.startsWith("blob:")) {
        const blobKey = `clip-${project.id}-${c.id}`;
        await saveBlobFromUrl(blobKey, c.url);
        return { ...c, url: `idb://${blobKey}` };
      }
      return c;
    })
  );

  const audioToSave = await Promise.all(
    project.audioTracks.map(async (a) => {
      if (a.url && a.url.startsWith("blob:")) {
        const blobKey = `audio-${project.id}-${a.id}`;
        await saveBlobFromUrl(blobKey, a.url);
        return { ...a, url: `idb://${blobKey}` };
      }
      return a;
    })
  );

  const db = await openDB();
  const payload: SavedProjectData = {
    ...project,
    clips: clipsToSave,
    audioTracks: audioToSave,
    updatedAt: new Date().toLocaleString(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, "readwrite");
    tx.objectStore(STORE_PROJECTS).put(payload);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadProjectFromDB(
  id: string
): Promise<SavedProjectData | null> {
  try {
    const db = await openDB();
    const data = await new Promise<SavedProjectData | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_PROJECTS, "readonly");
        const req = tx.objectStore(STORE_PROJECTS).get(id);
        req.onsuccess = () => resolve(req.result as SavedProjectData | undefined);
        req.onerror = () => reject(req.error);
      }
    );
    if (!data) return null;

    // Rehydrate idb:// URLs back into live blob: URLs
    const clips = await Promise.all(
      data.clips.map(async (c) => {
        if (c.url.startsWith("idb://")) {
          const restored = await loadBlobUrl(c.url.replace("idb://", ""));
          return { ...c, url: restored || "" };
        }
        return c;
      })
    );

    const audioTracks = await Promise.all(
      data.audioTracks.map(async (a) => {
        if (a.url.startsWith("idb://")) {
          const restored = await loadBlobUrl(a.url.replace("idb://", ""));
          return { ...a, url: restored || "" };
        }
        return a;
      })
    );

    return { ...data, clips, audioTracks };
  } catch {
    return null;
  }
}

export async function listProjectsFromDB(): Promise<ProjectItem[]> {
  try {
    const db = await openDB();
    const all = await new Promise<SavedProjectData[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, "readonly");
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => resolve((req.result as SavedProjectData[]) || []);
      req.onerror = () => reject(req.error);
    });
    return all.map((p) => ({
      id: p.id,
      name: p.name,
      aspectRatio: p.aspectRatio,
      updatedAt: p.updatedAt,
      gradient: p.gradient,
      templateId: p.templateId,
    }));
  } catch {
    return [];
  }
}

export async function deleteProjectFromDB(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, "readwrite");
      tx.objectStore(STORE_PROJECTS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore delete errors
  }
}
