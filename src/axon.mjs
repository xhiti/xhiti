// Axonometric (parallel) projection: the camera looks down at `pitch` and
// the scene is turned by `yaw` about the vertical axis. World X and Z span
// the ground, Y points up. Parallel projection keeps vertical lines vertical
// and maps any flat drawing on the ground to the screen with one affine
// matrix, which is what lets a whole plane be animated as a single element.

export const rad = (degrees) => (degrees * Math.PI) / 180;

export function axon({ yaw, pitch, scale = 1 }) {
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const sinPitch = Math.sin(pitch);
  const cosPitch = Math.cos(pitch);

  // Screen-space images of the three world unit vectors.
  const ux = [scale * cosYaw, scale * sinYaw * sinPitch];
  const uz = [-scale * sinYaw, scale * cosYaw * sinPitch];
  const uy = [0, -scale * cosPitch];

  return {
    ux,
    uy,
    uz,
    /** World point to screen offset. */
    project(x, y, z) {
      return [x * ux[0] + z * uz[0], x * ux[1] + z * uz[1] + y * uy[1]];
    },
    /** Larger means nearer the viewer; sort ascending to paint back to front. */
    depth(x, z) {
      return x * sinYaw + z * cosYaw;
    },
    /** `matrix(...)` arguments placing a ground-plane drawing at height `y`. */
    planeMatrix(originX, originY, y = 0) {
      return [ux[0], ux[1], uz[0], uz[1], originX, originY + y * uy[1]];
    },
  };
}
