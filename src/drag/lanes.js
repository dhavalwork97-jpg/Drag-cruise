/**
 * 3-Lane Snap Steering System for NFSU2 Drag Mode
 */

export const LANE_OFFSETS = [-3.5, 0, 3.5];

export function createLaneController() {
  return {
    currentLane: 1, // 0: Left, 1: Center, 2: Right
    targetX: 0,
    xOffset: 0,
    prevX: 0,
    roll: 0,
    yaw: 0,
    justShifted: false,

    moveLeft() {
      if (this.currentLane > 0) {
        this.currentLane--;
        this.targetX = LANE_OFFSETS[this.currentLane];
        this.justShifted = true;
      }
    },

    moveRight() {
      if (this.currentLane < 2) {
        this.currentLane++;
        this.targetX = LANE_OFFSETS[this.currentLane];
        this.justShifted = true;
      }
    },

    reset() {
      this.currentLane = 1;
      this.targetX = 0;
      this.xOffset = 0;
      this.prevX = 0;
      this.roll = 0;
      this.yaw = 0;
      this.justShifted = false;
    },

    update(dt) {
      const safeDt = Math.max(dt || 0.016, 0.001);
      this.prevX = this.xOffset;
      // Frame-rate independent exponential interpolation
      const factor = 1 - Math.exp(-safeDt * 8.0);
      this.xOffset += (this.targetX - this.xOffset) * factor;

      // Calculate instantaneous lateral velocity
      const lateralVel = (this.xOffset - this.prevX) / safeDt;

      // Subtle, realistic suspension body roll (clamped to ~3.1 deg / 0.055 rad)
      const targetRoll = Math.max(-0.055, Math.min(0.055, -lateralVel * 0.004));
      const tiltFactor = 1 - Math.exp(-safeDt * 12.0);
      this.roll += (targetRoll - this.roll) * tiltFactor;

      // Subtle nose yaw into the lane change (clamped to ~8 deg / 0.14 rad)
      const targetYaw = Math.max(-0.14, Math.min(0.14, -lateralVel * 0.009));
      this.yaw += (targetYaw - this.yaw) * tiltFactor;
    }
  };
}
