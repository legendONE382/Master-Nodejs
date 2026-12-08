"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Pause, Play, Volume2, VolumeX, Sparkles, Calendar, ArrowLeft } from "lucide-react";
import { AvatarSprite } from "@/components/AvatarSprite";
import { CodePlayground } from "@/components/CodePlayground";
import { MissionPanel } from "./MissionPanel";
import { GameBridge, type GameEvent, type GameState } from "@/game/bridge";
import { playBlip } from "@/game/sound";
import { apiFetch } from "@/lib/client";
import { levelForXp, xpForLevel } from "@/lib/grading";
import type { UserSettings } from "@/lib/types";

interface GameClientProps {
  initialState: GameState;
  user: { name: string; role: string };
  initialSettings: UserSettings;
  initialQuestSlug?: string | null;
  initialRegionSlug?: string | null;
}

interface Dialogue {
  name: string;
  role: string;
  lines: string[];
  index: number;
}

export function GameClient({
  initialState,
  user,
  initialSettings,
  initialQuestSlug,
  initialRegionSlug,
}: GameClientProps) {
  const container = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<Awaited<ReturnType<typeof import("@/game/createGame").createGame>> | null>(null);
  const bridgeRef = useRef<GameBridge | null>(null);
  const [state, setState] = useState<GameState>(initialState);
  const [settings, setSettings] = useState<UserSettings>(initialSettings);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [dialogue, setDialogue] = useState<Dialogue | null>(null);
  const [mission, setMission] = useState<{ questSlug: string; lessonSlug: string } | null>(null);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [touch, setTouch] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const joystick = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const saveTimer = useRef<number | null>(null);
  const initialQuestOpened = useRef(false);

  const refreshState = useCallback(async () => {
    try {
      const next = await apiFetch<GameState>("/api/game/state");
      setState(next);
      handleRef.current?.refresh(next);
    } catch {
      /* keep the current state if offline */
    }
  }, []);

  const openQuest = useCallback(
    (questSlug: string) => {
      const quest = state.regions.flatMap((r) => r.quests).find((q) => q.slug === questSlug);
      if (!quest) return;
      setMission({ questSlug, lessonSlug: quest.lessonSlug });
      handleRef.current?.setPaused(true);
    },
    [state.regions]
  );

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const updateTouch = () => setTouch(media.matches);
    const frame = window.requestAnimationFrame(updateTouch);
    media.addEventListener("change", updateTouch);
    return () => {
      window.cancelAnimationFrame(frame);
      media.removeEventListener("change", updateTouch);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let bridge: GameBridge | null = null;
    (async () => {
      try {
        const { createGame } = await import("@/game/createGame");
        if (cancelled || !container.current) return;
        bridge = new GameBridge(initialState, initialSettings);
        bridgeRef.current = bridge;
        const handle = await createGame(container.current, bridge);
        handleRef.current = handle;
        bridge.on((event: GameEvent) => {
          switch (event.type) {
            case "ready":
              setReady(true);
              if (initialRegionSlug) {
                const region = initialState.regions.find(
                  (r) => r.region.slug === initialRegionSlug || r.moduleSlug === initialRegionSlug
                );
                if (region?.unlocked) handle.enterRegion(region.moduleSlug);
              }
              break;
            case "prompt":
              setPrompt(event.text);
              break;
            case "sound":
              if (bridgeRef.current?.settings.sound) playBlip(event.kind);
              break;
            case "npc":
              setDialogue({ name: event.name, role: event.role, lines: event.lines, index: 0 });
              handle.setPaused(true);
              break;
            case "quest":
              {
                const quest = initialState.regions.flatMap((region) => region.quests)
                  .find((item) => item.slug === event.questSlug);
                setMission({ questSlug: event.questSlug, lessonSlug: quest?.lessonSlug ?? "" });
              }
              break;
            case "enter-region":
              handle.enterRegion(event.moduleSlug);
              break;
            case "exit-region":
              handle.exitRegion();
              break;
            case "position":
              if (saveTimer.current) window.clearTimeout(saveTimer.current);
              saveTimer.current = window.setTimeout(() => {
                apiFetch("/api/game/state", { method: "PATCH", body: JSON.stringify({ position: event.position }) }).catch(
                  () => undefined
                );
              }, 1500);
              break;
            default:
              break;
          }
        });
      } catch (error) {
        setFailed((error as Error).message);
      }
    })();
    return () => {
      cancelled = true;
      handleRef.current?.destroy();
      handleRef.current = null;
    };
    // The game is created once; later state changes are pushed with refresh().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A mission opened from the Professional Academy arrives as a quest slug.
  useEffect(() => {
    if (!initialQuestSlug || !ready || initialQuestOpened.current) return;
    const frame = window.requestAnimationFrame(() => {
      initialQuestOpened.current = true;
      openQuest(initialQuestSlug);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [initialQuestSlug, openQuest, ready]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPaused((value) => {
          const next = !value;
          handleRef.current?.setPaused(next);
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function updateSettings(next: UserSettings) {
    setSettings(next);
    bridgeRef.current?.setSettings(next);
    await apiFetch("/api/game/state", { method: "PATCH", body: JSON.stringify({ settings: next }) }).catch(() => undefined);
  }

  const profile = state.profile;
  const xp = profile?.xp ?? 0;
  const level = levelForXp(xp);
  const levelProgress = (() => {
    const current = xpForLevel(level);
    const next = xpForLevel(level + 1);
    return next > current ? Math.round(((xp - current) / (next - current)) * 100) : 0;
  })();

  const regionName = useMemo(() => {
    const quest = mission ? state.regions.flatMap((r) => r.quests).find((q) => q.slug === mission.questSlug) : null;
    return quest ? state.regions.find((r) => r.moduleSlug === quest.moduleSlug)?.region.name : null;
  }, [mission, state.regions]);

  return (
    <div className="theme-game relative h-[100dvh] w-full overflow-hidden bg-[var(--bg)] text-[var(--ink)] select-none">
      <div ref={container} className="absolute inset-0" />

      {!ready && !failed && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg)]">
          <p className="font-display text-xl">Loading the Runtime Academy…</p>
        </div>
      )}
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg)] p-6 text-center">
          <div className="game-panel p-6 max-w-md space-y-3">
            <h1 className="font-display text-2xl">The game could not start</h1>
            <p className="text-sm text-[var(--muted)]">{failed}</p>
            <Link href="/academy" className="btn btn-primary">
              Continue in the Professional Academy
            </Link>
          </div>
        </div>
      )}

      {/* HUD */}
      <div className="absolute top-3 left-3 right-3 flex items-start gap-3 pointer-events-none">
        <div className="game-panel px-3 py-2 flex items-center gap-3 pointer-events-auto">
          <AvatarSprite avatar={profile?.avatar ?? { skin: "#e8b796", hair: "#2f2a3a", hairStyle: "short", outfit: "#2f7d5b", accent: "#f2c14e", accessory: "none" }} size={44} />
          <div className="min-w-[130px]">
            <p className="text-xs font-semibold leading-tight">
              {user.name.split(" ")[0]} · Lv {level}
            </p>
            <p className="text-[11px] text-[var(--muted)] leading-tight">{profile?.equippedTitle}</p>
            <div className="h-1.5 rounded-full bg-[var(--surface-2)] mt-1 overflow-hidden">
              <div className="h-full bg-[var(--accent)]" style={{ width: `${levelProgress}%` }} />
            </div>
          </div>
          <div className="text-xs text-right">
            <p className="font-semibold">{profile?.coins ?? 0} coins</p>
            <p className="text-[var(--muted)]">{profile?.streakDays ?? 0} day streak</p>
          </div>
        </div>
        <div className="ml-auto flex gap-2 pointer-events-auto">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDailyOpen(true)}>
            <Calendar className="w-4 h-4" />
            <span className="hidden sm:inline">Daily challenge</span>
          </button>
          <Link href="/academy" className="btn btn-secondary btn-sm">
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Academy</span>
          </Link>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setPaused(true); handleRef.current?.setPaused(true); }} aria-label="Pause">
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {prompt && !mission && !dialogue && !paused && (
        <div className="absolute bottom-28 sm:bottom-10 left-1/2 -translate-x-1/2 game-panel px-4 py-2 text-sm">
          <span className="font-semibold">{prompt}</span>
          <span className="text-[var(--muted)] ml-2">{touch ? "Tap ACT" : "Press E"}</span>
        </div>
      )}

      {/* Touch controls */}
      {touch && !mission && !dialogue && !paused && (
        <>
          <div
            className="absolute bottom-6 left-6 w-32 h-32 rounded-full border-2 border-[var(--border)] bg-[var(--surface)]/60 touch-none"
            onPointerDown={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              joystick.current = { id: event.pointerId, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!joystick.current || joystick.current.id !== event.pointerId) return;
              const dx = event.clientX - joystick.current.cx;
              const dy = event.clientY - joystick.current.cy;
              const max = 48;
              const length = Math.hypot(dx, dy) || 1;
              const clamped = Math.min(length, max);
              setKnob({ x: (dx / length) * clamped, y: (dy / length) * clamped });
              bridgeRef.current?.setInput((dx / length) * (clamped / max), (dy / length) * (clamped / max));
            }}
            onPointerUp={() => {
              joystick.current = null;
              setKnob({ x: 0, y: 0 });
              bridgeRef.current?.setInput(0, 0);
            }}
            onPointerCancel={() => {
              joystick.current = null;
              setKnob({ x: 0, y: 0 });
              bridgeRef.current?.setInput(0, 0);
            }}
            role="application"
            aria-label="Movement joystick"
          >
            <div
              className="absolute left-1/2 top-1/2 w-12 h-12 -ml-6 -mt-6 rounded-full bg-[var(--accent)]"
              style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
            />
          </div>
          <button
            type="button"
            className="absolute bottom-10 right-6 w-24 h-24 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] font-display text-lg border-2 border-[var(--border)]"
            onPointerDown={() => bridgeRef.current?.pressInteract()}
          >
            ACT
          </button>
        </>
      )}

      {/* NPC dialogue */}
      {dialogue && (
        <div className="absolute inset-x-0 bottom-0 p-4 flex justify-center">
          <div className="game-panel w-full max-w-2xl p-4 space-y-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--accent)]">{dialogue.role}</p>
              <p className="font-display text-lg">{dialogue.name}</p>
            </div>
            <p className="text-base">{dialogue.lines[dialogue.index]}</p>
            <div className="flex justify-end gap-2">
              {dialogue.index < dialogue.lines.length - 1 ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setDialogue({ ...dialogue, index: dialogue.index + 1 })}>
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setDialogue(null);
                    handleRef.current?.setPaused(false);
                  }}
                >
                  Done
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mission */}
      {mission && mission.lessonSlug && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-3 sm:p-6">
          <MissionPanel
            questSlug={mission.questSlug}
            lessonSlug={mission.lessonSlug}
            allowTimed={settings.timeChallenges}
            onClose={() => {
              setMission(null);
              handleRef.current?.setPaused(false);
              void refreshState();
            }}
            onCompleted={() => {
              playBlip("unlock");
            }}
          />
          {regionName && <span className="sr-only">{regionName}</span>}
        </div>
      )}

      {/* Daily challenge */}
      {dailyOpen && state.daily && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-2xl max-h-[86vh] overflow-y-auto scroll-thin">
            <div className="game-panel p-4 mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-[var(--accent)]">Daily challenge</p>
                <p className="font-display text-lg">{state.daily.exercise.title}</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDailyOpen(false)}>
                Close
              </button>
            </div>
            <CodePlayground
              exercise={{
                slug: state.daily.exercise.slug,
                title: state.daily.exercise.title,
                kind: state.daily.exercise.kind as "js" | "node" | "sql",
                mode: state.daily.exercise.mode,
                instructions: state.daily.exercise.instructions,
                explanation: state.daily.exercise.explanation,
                starterCode: state.daily.exercise.starterCode,
                solutionCode: state.daily.exercise.solutionCode,
                hints: state.daily.exercise.hints,
                points: state.daily.exercise.points,
              }}
              compact
              onPassed={() => void refreshState()}
            />
          </div>
        </div>
      )}

      {/* Pause menu */}
      {paused && !mission && !dialogue && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-4">
          <div className="game-panel p-6 w-full max-w-sm space-y-4">
            <h2 className="font-display text-2xl">Paused</h2>
            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={() => {
                setPaused(false);
                handleRef.current?.setPaused(false);
              }}
            >
              <Play className="w-4 h-4" />
              Resume
            </button>
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-[var(--muted)]">Settings</p>
              <label className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  {settings.sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />} Sound
                </span>
                <input type="checkbox" checked={settings.sound} onChange={(e) => void updateSettings({ ...settings, sound: e.target.checked })} />
              </label>
              <label className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> Animations
                </span>
                <input type="checkbox" checked={settings.animations} onChange={(e) => void updateSettings({ ...settings, animations: e.target.checked })} />
              </label>
              <label className="flex items-center justify-between text-sm">
                <span>Timed challenges</span>
                <input type="checkbox" checked={settings.timeChallenges} onChange={(e) => void updateSettings({ ...settings, timeChallenges: e.target.checked })} />
              </label>
            </div>
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-[var(--muted)]">Controls</p>
              <p className="text-sm text-[var(--muted)]">
                Move with WASD or the arrow keys. Press E or space to interact. On a phone, use the joystick and the
                ACT button.
              </p>
            </div>
            <Link href="/academy" className="btn btn-secondary w-full">
              Switch to the Professional Academy
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
