/**
 * 3-Lane Snap Steering System for NFSU2 Drag Mode
 */

export const LANE_OFFSETS = [-3.5, 0, 3.5];

export function createLaneController(offsets=LANE_OFFSETS,start=Math.floor(offsets.length/2)) {
  return {
    currentLane: start,
    targetX: offsets[start],
    xOffset: offsets[start],
    prevX: offsets[start],
    roll: 0,
    yaw: 0,
    justShifted: false,

    moveLeft() {
      if (this.currentLane > 0) {
        this.currentLane--;
        this.targetX = offsets[this.currentLane];
        this.justShifted = true;
      }
    },

    moveRight() {
      if (this.currentLane < offsets.length-1) {
        this.currentLane++;
        this.targetX = offsets[this.currentLane];
        this.justShifted = true;
      }
    },

    reset(lane=start) {
      lane=Math.max(0,Math.min(offsets.length-1,lane));
      this.currentLane = lane;
      this.targetX = offsets[lane];
      this.xOffset = offsets[lane];
      this.prevX = offsets[lane];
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
