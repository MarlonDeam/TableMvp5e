import type { CSSProperties } from 'react';

interface Dice3DProps {
  naturalValue: number;
  rollingKey: number;
  isCritSuccess?: boolean;
  isCritFail?: boolean;
}

const FACE_TARGETS: Record<number, { x: number; y: number; z: number }> = {
  1: { x: 0, y: 0, z: 0 },
  20: { x: 0, y: 180, z: 0 },
  12: { x: 0, y: -90, z: 0 },
  8: { x: 0, y: 90, z: 0 },
  6: { x: -90, y: 0, z: 0 },
  4: { x: 90, y: 0, z: 0 },
};

export function Dice3D({
  naturalValue,
  rollingKey,
  isCritSuccess = false,
  isCritFail = false,
}: Dice3DProps) {
  const critClass = isCritFail
    ? 'is-crit-fail'
    : isCritSuccess
      ? 'is-crit-success'
      : '';

  const target = FACE_TARGETS[naturalValue] ?? { x: 0, y: 0, z: 0 };
  const hasMappedFace = naturalValue in FACE_TARGETS;

  const styleVars = {
    '--end-x': `${target.x + 720}deg`,
    '--end-y': `${target.y + 720}deg`,
    '--end-z': `${target.z + 360}deg`,
  } as CSSProperties;

  return (
    <div
      key={rollingKey}
      className="dice-scene h-12 w-12 shrink-0 select-none"
      aria-label={`Dado natural: ${naturalValue}`}
    >
      <div className="dice-cube is-rolling" style={styleVars}>
        <div className={`dice-face face-front ${critClass}`}>
          {hasMappedFace ? 1 : naturalValue}
        </div>
        <div className={`dice-face face-back ${critClass}`}>20</div>
        <div className={`dice-face face-right ${critClass}`}>12</div>
        <div className={`dice-face face-left ${critClass}`}>8</div>
        <div className={`dice-face face-top ${critClass}`}>6</div>
        <div className={`dice-face face-bottom ${critClass}`}>4</div>
      </div>
    </div>
  );
}
