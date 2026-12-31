import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Dice3DRenderer, type RollOptions } from '../engine/dice3d';
import type { DiceSkinKey, DieType } from '../types/rpg';

export interface DiceCanvasHandle {
  rollTo: (value: number, durationMs?: number, onComplete?: () => void, options?: Omit<RollOptions, 'durationMs' | 'onComplete'>) => void;
  finishImmediate: (value: number) => void;
  cancelRoll: () => void;
  setValueImmediate: (value: number) => void;
  isRolling: () => boolean;
}

interface D20CanvasProps {
  size?: number;
  skin?: DiceSkinKey;
  dieType?: DieType;
  value?: number;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

export const D20Canvas = forwardRef<DiceCanvasHandle, D20CanvasProps>(function D20Canvas(
  {
    size = 180,
    skin = 'obsidian',
    dieType = 'd20',
    value = 20,
    onClick,
    className = '',
    ariaLabel = 'Dado D20 3D',
  },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<Dice3DRenderer | null>(null);
  const initialSkinRef = useRef(skin);
  const initialDieRef = useRef(dieType);
  const initialValueRef = useRef(value);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const renderer = new Dice3DRenderer(
      el,
      size,
      initialSkinRef.current,
      initialDieRef.current,
    );
    renderer.setValueImmediate(initialValueRef.current);
    rendererRef.current = renderer;
    return () => {
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [size]);

  useEffect(() => {
    rendererRef.current?.setSkin(skin);
  }, [skin]);

  useEffect(() => {
    rendererRef.current?.setDieType(dieType);
  }, [dieType]);

  useEffect(() => {
    if (rendererRef.current && !rendererRef.current.isRolling) {
      rendererRef.current.setValueImmediate(value);
    }
  }, [value]);

  useImperativeHandle(ref, () => ({
    rollTo: (val, durationMs, onComplete, options) => {
      rendererRef.current?.rollTo(val, durationMs, onComplete, options);
    },
    finishImmediate: (val) => rendererRef.current?.finishImmediate(val),
    cancelRoll: () => rendererRef.current?.cancelRoll(),
    setValueImmediate: (val) => rendererRef.current?.setValueImmediate(val),
    isRolling: () => Boolean(rendererRef.current?.isRolling),
  }));

  return (
    <canvas
      ref={canvasRef}
      onClick={onClick}
      aria-label={ariaLabel}
      style={{ width: `${size}px`, height: `${size}px` }}
      className={`block shrink-0 ${onClick ? 'cursor-pointer' : ''} ${className}`}
    />
  );
});

export const DiceCanvas = D20Canvas;
