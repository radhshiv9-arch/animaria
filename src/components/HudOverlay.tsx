import { useEffect, useState } from "react";
import {
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { TimeOfDay } from "../scene/animariaScene";
import { LANDMARKS, type LandmarkDef } from "../scene/landmarks";

interface HudOverlayProps {
  hasInteracted: boolean;
  timeOfDay: TimeOfDay;
  autoRotate: boolean;
  audioEnabled: boolean;
  showBeacons: boolean;
  discoveredIds: string[];
  activeLandmark: LandmarkDef | null;
  hoveredLandmark: LandmarkDef | null;
  onChangeTime: (mode: TimeOfDay) => void;
  onToggleAutoRotate: () => void;
  onToggleAudio: () => void;
  onToggleBeacons: () => void;
  onResetCamera: () => void;
  onVisitLandmark: (id: string) => void;
  onDismissLandmark: () => void;
}

const TIME_OPTIONS: { id: TimeOfDay; label: string; icon: typeof Sun }[] = [
  { id: "dawn", label: "Dawn", icon: Sunrise },
  { id: "noon", label: "Noon", icon: Sun },
  { id: "golden", label: "Golden", icon: Sunset },
  { id: "night", label: "Starlight", icon: Moon },
];

export function HudOverlay({
  hasInteracted,
  timeOfDay,
  autoRotate,
  audioEnabled,
  showBeacons,
  discoveredIds,
  activeLandmark,
  hoveredLandmark,
  onChangeTime,
  onToggleAutoRotate,
  onToggleAudio,
  onToggleBeacons,
  onResetCamera,
  onVisitLandmark,
  onDismissLandmark,
}: HudOverlayProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const touchCapable =
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia("(pointer: coarse)").matches;
    setIsTouch(touchCapable);
  }, []);

  const allDiscovered = discoveredIds.length >= LANDMARKS.length;
  const isLightSky = timeOfDay === "noon";

  const panelClass = isLightSky
    ? "bg-slate-900/42 text-white border-white/25"
    : "bg-slate-950/38 text-[#faf5ea] border-white/18";

  const handleNextLandmark = () => {
    if (!activeLandmark) {
      onVisitLandmark(LANDMARKS[0].id);
      return;
    }
    const idx = LANDMARKS.findIndex((l) => l.id === activeLandmark.id);
    const next = LANDMARKS[(idx + 1) % LANDMARKS.length];
    onVisitLandmark(next.id);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3.5 sm:p-5">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Title + Discovery Counter */}
        <div className="pointer-events-auto flex flex-col gap-2">
          <div
            className={`glass-panel ${panelClass} flex items-center gap-3 rounded-2xl px-4 py-2.5`}
          >
            <div>
              <h1 className="font-display text-2xl font-semibold leading-none tracking-[0.04em] text-[#ffe9be] sm:text-[26px]">
                Animaria
              </h1>
              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-white/70">
                Floating Sky Sanctuary
              </p>
            </div>

            <div className="h-7 w-px bg-white/16" />

            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              className="group flex items-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-medium text-[#fff4dd] transition hover:bg-white/20 active:scale-95"
              title="Explore landmarks"
            >
              <Sparkles
                className={`h-3.5 w-3.5 transition ${
                  allDiscovered ? "text-[#7bf5e2]" : "text-[#ffd87d]"
                }`}
              />
              <span>
                {discoveredIds.length}/{LANDMARKS.length}
              </span>
            </button>
          </div>

          {/* Collapsible Landmarks Guide */}
          {drawerOpen && (
            <div
              className={`glass-panel ${panelClass} animate-card-enter thin-scroll max-h-[52vh] w-[264px] overflow-y-auto rounded-2xl p-2.5 sm:w-[280px]`}
            >
              <div className="mb-1.5 flex items-center justify-between px-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/65">
                  Sanctuary Guide
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg p-1 text-white/60 transition hover:bg-white/10 hover:text-white"
                  aria-label="Close guide"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-col gap-1">
                {LANDMARKS.map((lm) => {
                  const found = discoveredIds.includes(lm.id);
                  const active = activeLandmark?.id === lm.id;
                  return (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => {
                        onVisitLandmark(lm.id);
                        if (window.innerWidth < 640) setDrawerOpen(false);
                      }}
                      className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left transition ${
                        active
                          ? "bg-white/20 text-white"
                          : "hover:bg-white/10 text-white/85"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full transition"
                          style={{
                            backgroundColor: found ? lm.accentHex : "rgba(255,255,255,0.22)",
                            boxShadow: found ? `0 0 10px ${lm.accentHex}` : "none",
                          }}
                        />
                        <div>
                          <div className="text-xs font-medium leading-tight">{lm.title}</div>
                          <div className="text-[10px] text-white/55">{lm.subtitle}</div>
                        </div>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 text-white/40" />
                    </button>
                  );
                })}
              </div>
              {allDiscovered && (
                <div className="mt-2 rounded-xl bg-[#4ef0dc]/15 px-3 py-2 text-center text-[11px] font-medium text-[#b5fff5]">
                  All six wonders discovered
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right Compact Controls Pill */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div
            className={`glass-panel ${panelClass} flex items-center gap-1 rounded-2xl p-1.5`}
          >
            {TIME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = timeOfDay === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTime(opt.id)}
                  title={opt.label}
                  aria-label={opt.label}
                  className={`flex items-center justify-center rounded-xl p-2 transition active:scale-95 ${
                    selected
                      ? "bg-[#ffe5b0]/28 text-[#fff0cc] shadow-sm"
                      : "text-white/65 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>

          <div
            className={`glass-panel ${panelClass} flex items-center gap-1 rounded-2xl p-1.5`}
          >
            <button
              type="button"
              onClick={onToggleAutoRotate}
              title={autoRotate ? "Pause gentle orbit (Space)" : "Auto-orbit (Space)"}
              aria-label="Toggle auto-orbit"
              className={`rounded-xl p-2 transition active:scale-95 ${
                autoRotate
                  ? "bg-white/22 text-[#ffe5b0]"
                  : "text-white/65 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Compass className={`h-4 w-4 ${autoRotate ? "animate-spin" : ""}`} style={{ animationDuration: "8s" }} />
            </button>

            <button
              type="button"
              onClick={onToggleBeacons}
              title={showBeacons ? "Hide glowing markers" : "Show glowing markers"}
              aria-label="Toggle glowing markers"
              className={`rounded-xl p-2 transition active:scale-95 ${
                showBeacons
                  ? "text-white/85 hover:bg-white/10"
                  : "text-white/45 hover:bg-white/10 hover:text-white"
              }`}
            >
              {showBeacons ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              title={audioEnabled ? "Mute sky wind & chimes" : "Enable gentle sky chimes"}
              aria-label="Toggle audio"
              className={`rounded-xl p-2 transition active:scale-95 ${
                audioEnabled
                  ? "bg-[#70f0df]/20 text-[#9ffcf0]"
                  : "text-white/65 hover:bg-white/10 hover:text-white"
              }`}
            >
              {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onResetCamera}
              title="Reset view (R)"
              aria-label="Reset view"
              className="rounded-xl p-2 text-white/75 transition hover:bg-white/10 hover:text-white active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Hover Tooltip (Desktop) */}
      {hoveredLandmark && !activeLandmark && !isTouch && (
        <div className="pointer-events-none fixed left-1/2 top-20 -translate-x-1/2">
          <div className="glass-panel rounded-full px-3.5 py-1 text-xs font-medium tracking-wide text-[#fff2d6]">
            <span
              className="mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle"
              style={{ backgroundColor: hoveredLandmark.accentHex }}
            />
            {hoveredLandmark.title}
          </div>
        </div>
      )}

      {/* Bottom Area: Discovery Card + Subtle Controls Hint */}
      <div className="flex flex-col items-center gap-2.5">
        {activeLandmark && (
          <div
            key={activeLandmark.id}
            className={`glass-panel ${panelClass} animate-card-enter pointer-events-auto w-full max-w-md rounded-2xl p-4 sm:p-4.5`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: activeLandmark.accentHex,
                    boxShadow: `0 0 12px ${activeLandmark.accentHex}`,
                  }}
                />
                <div>
                  <h2 className="font-display text-xl font-semibold leading-tight text-[#ffefd0]">
                    {activeLandmark.title}
                  </h2>
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/60">
                    {activeLandmark.subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissLandmark}
                className="rounded-lg p-1 text-white/55 transition hover:bg-white/10 hover:text-white"
                aria-label="Close card"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-white/85 sm:text-[13px]">
              {activeLandmark.lore}
            </p>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-[0.14em] text-white/50">
                {discoveredIds.length} of {LANDMARKS.length} discovered
              </span>
              <button
                type="button"
                onClick={handleNextLandmark}
                className="flex items-center gap-1 rounded-xl bg-white/12 px-2.5 py-1.5 text-[11px] font-medium text-[#fff2d4] transition hover:bg-white/22 active:scale-95"
              >
                Next wonder
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Small On-Screen Controls Hint */}
        <div
          className={`glass-panel ${panelClass} rounded-full px-3.5 py-1.5 text-center text-[10px] tracking-[0.06em] transition-opacity duration-700 sm:text-[11px] ${
            hasInteracted ? "opacity-60 hover:opacity-100" : "opacity-95"
          }`}
        >
          {isTouch ? (
            <span>
              Drag to orbit · Pinch to zoom · Two-finger pan · Look underneath · Tap glowing gems
            </span>
          ) : (
            <span>
              Drag to orbit · Scroll to zoom · Right-drag to pan · Look underneath · Click glowing gems · <kbd className="font-sans text-[#ffe8b5]">R</kbd> reset
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
