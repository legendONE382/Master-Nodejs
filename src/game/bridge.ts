import type { Avatar, GameInventoryItem, GamePosition, QuestStep, QuestStory, RegionSpec, UserSettings } from "@/lib/types";

export interface GameQuestState {
  id: number;
  slug: string;
  lessonSlug: string;
  lessonTitle: string;
  moduleSlug: string;
  order: number;
  boss: boolean;
  title: string;
  story: QuestStory;
  steps: QuestStep[];
  status: "locked" | "available" | "active" | "completed";
  stepsDone: string[];
}

export interface GameRegionState {
  moduleSlug: string;
  moduleTitle: string;
  region: RegionSpec;
  unlocked: boolean;
  percent: number;
  completed: number;
  total: number;
  bossPassed: boolean;
  quests: GameQuestState[];
}

export interface GameProfileState {
  xp: number;
  level: number;
  coins: number;
  avatar: Avatar;
  position: GamePosition;
  inventory: GameInventoryItem[];
  equippedTitle: string;
  streakDays: number;
}

export interface GameState {
  regions: GameRegionState[];
  profile: GameProfileState | null;
  daily: { date: string; completed: boolean; exercise: { slug: string; title: string; kind: string; mode: string; instructions: string; explanation: string; starterCode: string; solutionCode: string; hints: string[]; points: number } } | null;
}

export type GameEvent =
  | { type: "ready" }
  | { type: "quest"; questSlug: string }
  | { type: "npc"; name: string; role: string; lines: string[] }
  | { type: "enter-region"; moduleSlug: string }
  | { type: "exit-region" }
  | { type: "position"; position: GamePosition }
  | { type: "prompt"; text: string | null }
  | { type: "sound"; kind: "step" | "interact" | "unlock" }
  | { type: "scene"; scene: "world" | "region"; region: string };

export interface Interactable {
  x: number;
  y: number;
  radius: number;
  label: string;
  action: () => void;
}

/** Shared channel between the Phaser scenes and the React interface. */
export class GameBridge {
  state: GameState;
  settings: UserSettings;
  input = { x: 0, y: 0, interact: false };
  private listeners = new Set<(event: GameEvent) => void>();
  private interactQueued = false;

  constructor(state: GameState, settings: UserSettings) {
    this.state = state;
    this.settings = settings;
  }

  on(listener: (event: GameEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(event: GameEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  setState(state: GameState): void {
    this.state = state;
  }

  setSettings(settings: UserSettings): void {
    this.settings = settings;
  }

  setInput(x: number, y: number): void {
    this.input.x = x;
    this.input.y = y;
  }

  pressInteract(): void {
    this.interactQueued = true;
  }

  consumeInteract(): boolean {
    const queued = this.interactQueued;
    this.interactQueued = false;
    return queued;
  }
}

export const DEFAULT_AVATAR: Avatar = {
  skin: "#e8b796",
  hair: "#2f2a3a",
  hairStyle: "short",
  outfit: "#2f7d5b",
  accent: "#f2c14e",
  accessory: "none",
};
