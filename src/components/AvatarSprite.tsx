import type { Avatar } from "@/lib/types";

/**
 * Vector version of the in-game avatar. The Phaser game draws the same
 * character from the same Avatar record so the two academies stay in sync.
 */
export function AvatarSprite({ avatar, size = 96 }: { avatar: Avatar; size?: number }) {
  const hairPath =
    avatar.hairStyle === "spiky"
      ? "M16 26 L22 10 L30 20 L38 8 L46 20 L54 10 L60 26 Z"
      : avatar.hairStyle === "long"
        ? "M14 30 Q14 8 38 8 Q62 8 62 30 L62 52 L54 52 L54 30 L22 30 L22 52 L14 52 Z"
        : avatar.hairStyle === "bun"
          ? "M16 28 Q16 10 38 10 Q60 10 60 28 L52 28 Q38 18 24 28 Z M30 10 Q38 -2 46 10 Z"
          : "M16 28 Q16 10 38 10 Q60 10 60 28 L52 26 Q38 18 24 26 Z";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 76 88"
      role="img"
      aria-label="Player avatar"
      className="select-none"
    >
      <rect x="20" y="52" width="36" height="34" rx="10" fill={avatar.outfit} />
      <rect x="28" y="52" width="20" height="8" fill={avatar.accent} />
      <rect x="14" y="56" width="8" height="22" rx="4" fill={avatar.outfit} />
      <rect x="54" y="56" width="8" height="22" rx="4" fill={avatar.outfit} />
      <rect x="22" y="18" width="32" height="36" rx="12" fill={avatar.skin} />
      <path d={hairPath} fill={avatar.hair} />
      <rect x="29" y="32" width="5" height="6" rx="2" fill="#1c1c28" />
      <rect x="42" y="32" width="5" height="6" rx="2" fill="#1c1c28" />
      <rect x="33" y="44" width="10" height="3" rx="1.5" fill="#7a3b34" />
      {avatar.accessory === "glasses" && (
        <g stroke="#1c1c28" strokeWidth="2" fill="none">
          <rect x="25" y="29" width="13" height="11" rx="3" />
          <rect x="38" y="29" width="13" height="11" rx="3" />
          <line x1="38" y1="34" x2="38" y2="34" />
        </g>
      )}
      {avatar.accessory === "headset" && (
        <g>
          <path d="M18 34 Q18 6 38 6 Q58 6 58 34" stroke={avatar.accent} strokeWidth="4" fill="none" />
          <rect x="14" y="30" width="7" height="14" rx="3" fill={avatar.accent} />
          <rect x="55" y="30" width="7" height="14" rx="3" fill={avatar.accent} />
        </g>
      )}
      {avatar.accessory === "cap" && (
        <g>
          <path d="M16 26 Q18 8 38 8 Q58 8 60 26 Z" fill={avatar.accent} />
          <rect x="14" y="24" width="52" height="5" rx="2" fill={avatar.accent} />
        </g>
      )}
    </svg>
  );
}

export const SKIN_TONES = ["#f6d3b8", "#e8b796", "#c98d62", "#9b6a45", "#6b4630"];
export const HAIR_COLOURS = ["#2f2a3a", "#5a3a22", "#b8742a", "#d9c27a", "#8a8f98", "#b23a48", "#3b6fb5"];
export const OUTFIT_COLOURS = ["#2f7d5b", "#2f5fa8", "#8a4fb3", "#b3541e", "#374151", "#b03a5b"];
export const ACCENT_COLOURS = ["#f2c14e", "#5ee6b0", "#6cc5ff", "#ff8a7a", "#c3a6ff", "#ffffff"];
export const HAIR_STYLES: Avatar["hairStyle"][] = ["short", "spiky", "long", "bun"];
export const ACCESSORIES: Avatar["accessory"][] = ["none", "glasses", "headset", "cap"];
