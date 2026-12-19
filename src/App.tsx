import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { HudOverlay } from "./components/HudOverlay";
import { AnimariaScene, type TimeOfDay } from "./scene/animariaScene";
import type { LandmarkDef } from "./scene/landmarks";

function AnimariaViewport() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<AnimariaScene | null>(null);

  const [hasInteracted, setHasInteracted] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("golden");
  const [autoRotate, setAutoRotate] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [showBeacons, setShowBeacons] = useState(true);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);
  const [activeLandmark, setActiveLandmark] = useState<LandmarkDef | null>(null);
  const [hoveredLandmark, setHoveredLandmark] = useState<LandmarkDef | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const scene = new AnimariaScene(el, {
      onInteract: () => {
        setHasInteracted(true);
      },
      onSelectLandmark: (landmark) => {
        setHasInteracted(true);
        setActiveLandmark(landmark);
        setDiscoveredIds((prev) => (prev.includes(landmark.id) ? prev : [...prev, landmark.id]));
      },
      onHoverLandmark: (landmark) => {
        setHoveredLandmark(landmark);
      },
    });
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleChangeTime = useCallback((mode: TimeOfDay) => {
    setTimeOfDay(mode);
    sceneRef.current?.setTimeOfDay(mode);
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => {
      const next = !prev;
      sceneRef.current?.setAutoRotate(next);
      return next;
    });
  }, []);

  const handleToggleAudio = useCallback(() => {
    if (!sceneRef.current) return;
    const enabled = sceneRef.current.toggleAudio();
    setAudioEnabled(enabled);
  }, []);

  const handleToggleBeacons = useCallback(() => {
    setShowBeacons((prev) => {
      const next = !prev;
      sceneRef.current?.setShowBeacons(next);
      return next;
    });
  }, []);

  const handleResetCamera = useCallback(() => {
    setActiveLandmark(null);
    sceneRef.current?.resetCamera();
  }, []);

  const handleVisitLandmark = useCallback((id: string) => {
    sceneRef.current?.visitLandmark(id);
  }, []);

  const handleDismissLandmark = useCallback(() => {
    setActiveLandmark(null);
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1b2b42]">
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D floating island named Animaria"
      />
      <HudOverlay
        hasInteracted={hasInteracted}
        timeOfDay={timeOfDay}
        autoRotate={autoRotate}
        audioEnabled={audioEnabled}
        showBeacons={showBeacons}
        discoveredIds={discoveredIds}
        activeLandmark={activeLandmark}
        hoveredLandmark={hoveredLandmark}
        onChangeTime={handleChangeTime}
        onToggleAutoRotate={handleToggleAutoRotate}
        onToggleAudio={handleToggleAudio}
        onToggleBeacons={handleToggleBeacons}
        onResetCamera={handleResetCamera}
        onVisitLandmark={handleVisitLandmark}
        onDismissLandmark={handleDismissLandmark}
      />
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AnimariaViewport />
    </ErrorBoundary>
  );
}

export default App;
