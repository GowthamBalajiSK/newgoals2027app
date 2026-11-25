// Versioned, device-local goal data. Nothing leaves the device.
import { storage } from "@/src/utils/storage";
import { DEFAULT_GOAL_COLORS } from "@/src/theme";

export type Milestone = { id: string; text: string; done: boolean; date: string | null }; // date: yyyy-MM-dd
export type Goal = { id: string; text: string; color: string; milestones: Milestone[] };
export type AppData = { version: 1; goals: Goal[] };

const DATA_KEY = "otg.data";
export const DATA_VERSION = 1;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function emptyData(): AppData {
  return {
    version: 1,
    goals: DEFAULT_GOAL_COLORS.map((color, i) => ({ id: `goal-${i + 1}`, text: "", color, milestones: [] })),
  };
}

// Accepts any stored shape and returns exactly three goals, keeping every saved value.
function normalize(raw: any): AppData {
  const base = emptyData();
  const saved: any[] = Array.isArray(raw?.goals) ? raw.goals : [];
  return {
    version: 1,
    goals: base.goals.map((g, i) => {
      const s = saved[i] ?? {};
      return {
        id: typeof s.id === "string" ? s.id : g.id,
        text: typeof s.text === "string" ? s.text : "",
        color: typeof s.color === "string" ? s.color : g.color,
        milestones: Array.isArray(s.milestones)
          ? s.milestones.map((m: any) => ({
              id: typeof m?.id === "string" ? m.id : uid(),
              text: typeof m?.text === "string" ? m.text : "",
              done: !!m?.done,
              date: typeof m?.date === "string" ? m.date : null,
            }))
          : [],
      };
    }),
  };
}

export async function loadData(): Promise<AppData> {
  const raw = await storage.getItem<string | null>(DATA_KEY, null);
  if (raw == null) return emptyData();
  try {
    return normalize(JSON.parse(raw));
  } catch {
    // Keep unreadable data aside instead of overwriting it.
    await storage.setItem(`${DATA_KEY}.unreadable.${Date.now()}`, raw);
    return emptyData();
  }
}

let writeChain: Promise<unknown> = Promise.resolve();
export function saveData(data: AppData) {
  const serialized = JSON.stringify(data);
  writeChain = writeChain.catch(() => {}).then(() => storage.setItem(DATA_KEY, serialized));
  return writeChain;
}
