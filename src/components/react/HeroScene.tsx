import { useEffect, useRef } from 'react';

import { HeroStarScene } from '../../three/HeroStarScene';

interface HeroSceneProps {
  className?: string;
}

/** React island wrapper: mounts the Three.js hero star field and disposes it. */
export default function HeroScene({ className }: HeroSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const scene = new HeroStarScene({ canvas, container });
    return () => scene.dispose();
  }, []);

  return (
    <div
      ref={containerRef}
      className={['h-full w-full', className].filter(Boolean).join(' ')}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
