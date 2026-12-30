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
      this.justShifted = false;
    },

    update(dt) {
      this.prevX = this.xOffset;
      // Frame-rate independent exponential interpolation
      const factor = 1 - Math.exp(-dt * 10.0);
      this.xOffset += (this.targetX - this.xOffset) * factor;

      // Calculate instantaneous lateral velocity and dynamic chassis roll
      const lateralVel = (this.xOffset - this.prevX) / (dt || 0.016);
      this.roll = -lateralVel * 0.045; // Lean into lane changes
    }
  };
}
