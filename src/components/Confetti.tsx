"use client";

import { useEffect, useRef, useReducer } from "react";

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  rotation: number;
  color: string;
  size: number;
  delay: number;
  duration: number;
}

interface ConfettiProps {
  /** Whether to trigger the confetti animation. */
  active: boolean;
  /** Duration in ms before confetti auto-removes. Defaults to 4000. */
  duration?: number;
  /** Callback fired when the animation completes. */
  onComplete?: () => void;
}

const CONFETTI_COLORS = [
  "#EF6F2E", // accent orange
  "#EE6018", // accent secondary
  "#D15010", // deep accent
  "#22C55E", // green
  "#3B82F6", // blue
  "#F59E0B", // amber
  "#EEEEEE", // light
];

const PIECE_COUNT = 60;

function generatePieces(): ConfettiPiece[] {
  return Array.from({ length: PIECE_COUNT }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: -(Math.random() * 20 + 10),
    rotation: Math.random() * 360,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    size: Math.random() * 8 + 4,
    delay: Math.random() * 1000,
    duration: Math.random() * 2000 + 2000,
  }));
}

type ConfettiState = {
  visible: boolean;
  pieces: ConfettiPiece[];
};

type ConfettiAction =
  | { type: "activate"; pieces: ConfettiPiece[] }
  | { type: "deactivate" };

function confettiReducer(
  _state: ConfettiState,
  action: ConfettiAction,
): ConfettiState {
  switch (action.type) {
    case "activate":
      return { visible: true, pieces: action.pieces };
    case "deactivate":
      return { visible: false, pieces: [] };
  }
}

/**
 * Confetti — celebratory confetti animation for the Droid Whisperer badge.
 *
 * Renders a fixed overlay of falling, rotating confetti pieces.
 * Auto-clears after `duration` ms.
 */
export function Confetti({
  active,
  duration = 4000,
  onComplete,
}: ConfettiProps) {
  const [state, dispatch] = useReducer(confettiReducer, {
    visible: false,
    pieces: [],
  });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (active) {
      const pieces = generatePieces();
      dispatch({ type: "activate", pieces });
      timerRef.current = setTimeout(() => {
        dispatch({ type: "deactivate" });
        onCompleteRef.current?.();
      }, duration);
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [active, duration]);

  if (!state.visible || state.pieces.length === 0) return null;

  return (
    <div
      data-testid="confetti-container"
      className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
      aria-hidden="true"
    >
      {state.pieces.map((piece) => (
        <div
          key={piece.id}
          className="absolute animate-confetti-fall"
          style={{
            left: `${piece.x}%`,
            top: `${piece.y}%`,
            width: `${piece.size}px`,
            height: `${piece.size * 0.6}px`,
            backgroundColor: piece.color,
            borderRadius: "2px",
            transform: `rotate(${piece.rotation}deg)`,
            animationDelay: `${piece.delay}ms`,
            animationDuration: `${piece.duration}ms`,
          }}
        />
      ))}
    </div>
  );
}
