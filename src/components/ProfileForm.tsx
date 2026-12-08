"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client";
import { AvatarSprite, SKIN_TONES, HAIR_COLOURS, OUTFIT_COLOURS, ACCENT_COLOURS, HAIR_STYLES, ACCESSORIES } from "./AvatarSprite";
import type { Avatar, GameInventoryItem, UserSettings } from "@/lib/types";

interface ProfileFormProps {
  name: string;
  email: string;
  avatar: Avatar;
  settings: UserSettings;
  titles: GameInventoryItem[];
  equippedTitle: string;
}

export function ProfileForm({ name, email, avatar, settings, titles, equippedTitle }: ProfileFormProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<Avatar>(avatar);
  const [prefs, setPrefs] = useState<UserSettings>(settings);
  const [title, setTitle] = useState(equippedTitle);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(next: Partial<{ avatar: Avatar; settings: UserSettings; equippedTitle: string }>) {
    setBusy(true);
    setMessage(null);
    try {
      await apiFetch("/api/game/state", { method: "PATCH", body: JSON.stringify(next) });
      setMessage("Saved.");
      router.refresh();
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const swatch = (colors: string[], current: string, onPick: (value: string) => void, label: string) => (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={current === color}
          aria-label={`${label} ${color}`}
          className={`w-8 h-8 rounded-full border-2 ${current === color ? "border-[var(--ink)] scale-110" : "border-[var(--border)]"}`}
          style={{ background: color }}
          onClick={() => onPick(color)}
        />
      ))}
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr] items-start">
      <aside className="card p-5 flex flex-col items-center gap-3">
        <AvatarSprite avatar={draft} size={140} />
        <div className="text-center">
          <p className="font-display text-xl">{name}</p>
          <p className="text-sm text-[var(--muted)]">{email}</p>
        </div>
        <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={() => void save({ avatar: draft })}>
          Save avatar
        </button>
        {message && <p className="text-sm text-[var(--accent)]">{message}</p>}
      </aside>

      <div className="space-y-6">
        <section className="card p-5 space-y-4">
          <h2 className="font-display text-xl">Customise your character</h2>
          <div>
            <p className="label">Skin</p>
            {swatch(SKIN_TONES, draft.skin, (value) => setDraft({ ...draft, skin: value }), "Skin")}
          </div>
          <div>
            <p className="label">Hair colour</p>
            {swatch(HAIR_COLOURS, draft.hair, (value) => setDraft({ ...draft, hair: value }), "Hair")}
          </div>
          <div>
            <p className="label">Outfit</p>
            {swatch(OUTFIT_COLOURS, draft.outfit, (value) => setDraft({ ...draft, outfit: value }), "Outfit")}
          </div>
          <div>
            <p className="label">Accent</p>
            {swatch(ACCENT_COLOURS, draft.accent, (value) => setDraft({ ...draft, accent: value }), "Accent")}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="hair-style">
                Hair style
              </label>
              <select id="hair-style" className="select" value={draft.hairStyle} onChange={(e) => setDraft({ ...draft, hairStyle: e.target.value as Avatar["hairStyle"] })}>
                {HAIR_STYLES.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="accessory">
                Accessory
              </label>
              <select id="accessory" className="select" value={draft.accessory} onChange={(e) => setDraft({ ...draft, accessory: e.target.value as Avatar["accessory"] })}>
                {ACCESSORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="card p-5 space-y-3">
          <h2 className="font-display text-xl">Learning preferences</h2>
          <label className="flex items-center justify-between text-sm">
            <span>Sound effects in the game</span>
            <input type="checkbox" checked={prefs.sound} onChange={(e) => { const next = { ...prefs, sound: e.target.checked }; setPrefs(next); void save({ settings: next }); }} />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>Animations</span>
            <input type="checkbox" checked={prefs.animations} onChange={(e) => { const next = { ...prefs, animations: e.target.checked }; setPrefs(next); void save({ settings: next }); }} />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>Timed challenges (optional speed runs)</span>
            <input type="checkbox" checked={prefs.timeChallenges} onChange={(e) => { const next = { ...prefs, timeChallenges: e.target.checked }; setPrefs(next); void save({ settings: next }); }} />
          </label>
          <p className="text-xs text-[var(--muted)]">
            Essential learning never depends on speed. Turning timed challenges off hides the speed-run option.
          </p>
        </section>

        <section className="card p-5 space-y-3">
          <h2 className="font-display text-xl">Title</h2>
          <select className="select" value={title} onChange={(e) => { setTitle(e.target.value); void save({ equippedTitle: e.target.value }); }}>
            <option value="Novice Coder">Novice Coder</option>
            {titles.filter((t) => t.kind === "title").map((t) => (
              <option key={t.id} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-[var(--muted)]">Titles are earned through achievements.</p>
        </section>
      </div>
    </div>
  );
}
