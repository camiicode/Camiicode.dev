import { ExtrudeGeometry, Shape } from 'three';

/**
 * Control-point ratios traced from the Camiicode isotipo (`brand/logo.svg`).
 * The tips sit on the axes and the sides bow inwards, so each arm reads as a
 * soft rhombus rather than a straight spike.
 */
const TIP_CONTROL_LONG = 0.462;
const TIP_CONTROL_SHORT = 0.07;

/** A single four-pointed star (sparkle) centred on the origin, facing +Z. */
export function createStarShape(outerRadius: number): Shape {
  const r = outerRadius;
  const short = r * TIP_CONTROL_SHORT;
  const long = r * TIP_CONTROL_LONG;

  const shape = new Shape();
  shape.moveTo(0, r);
  shape.bezierCurveTo(short, long, long, short, r, 0);
  shape.bezierCurveTo(long, -short, short, -long, 0, -r);
  shape.bezierCurveTo(-short, -long, -long, -short, -r, 0);
  shape.bezierCurveTo(-long, short, -short, long, 0, r);

  return shape;
}

export interface StarGeometryQuality {
  curveSegments: number;
  bevelSegments: number;
}

/** Extruded, bevelled star mesh geometry with its mass centred on the origin. */
export function createStarGeometry(
  outerRadius: number,
  depth: number,
  quality: StarGeometryQuality,
): ExtrudeGeometry {
  const bevel = outerRadius * 0.04;

  const geometry = new ExtrudeGeometry(createStarShape(outerRadius), {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.75,
    bevelOffset: 0,
    bevelSegments: quality.bevelSegments,
    curveSegments: quality.curveSegments,
    steps: 1,
  });

  geometry.center();
  return geometry;
}
