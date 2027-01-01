/**
 * Lane Steering System for Drag Race Mode
 * Uses a critically-damped spring-damper for smooth weight transfer and natural settling.
 */

export const LANE_OFFSETS = [-3.5, 0, 3.5];

export function createLaneController(offsets=LANE_OFFSETS,start=Math.floor(offsets.length/2)) {
  return {
    currentLane: start,
    targetX: offsets[start],
    xOffset: offsets[start],
    prevX: offsets[start],
    lateralVel: 0,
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
      this.lateralVel = 0;
      this.roll = 0;
      this.yaw = 0;
      this.justShifted = false;
    },

    update(dt, speed=45) {
      const safeDt = Math.max(dt || 0.016, 0.001);
      this.prevX = this.xOffset;

      // Speed-sensitive critically-damped spring-damper for realistic lateral weight transfer
      const speedNorm = Math.max(0.65, Math.min(1.25, speed / 42));
      const stiffness = 62 * speedNorm;
      const damping = 2 * Math.sqrt(stiffness) * 1.02; // slightly overdamped: crisp, zero overshoot
      const subSteps = Math.max(1, Math.min(4, Math.ceil(safeDt / 0.02)));
      const h = safeDt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        const error = this.targetX - this.xOffset;
        const accel = error * stiffness - this.lateralVel * damping;
        this.lateralVel += accel * h;
        this.xOffset += this.lateralVel * h;
      }

      // Snap tiny residual drift cleanly to lane center
      if (Math.abs(this.targetX - this.xOffset) < 0.002 && Math.abs(this.lateralVel) < 0.01) {
        this.xOffset = this.targetX;
        this.lateralVel = 0;
      }

      // Subtle, realistic suspension body roll (clamped to ~3.1 deg / 0.055 rad)
      const targetRoll = Math.max(-0.055, Math.min(0.055, -this.lateralVel * 0.0048));
      const tiltFactor = 1 - Math.exp(-safeDt * 12.0);
      this.roll += (targetRoll - this.roll) * tiltFactor;

      // Subtle nose yaw into the lane change (clamped to ~8 deg / 0.14 rad)
      const targetYaw = Math.max(-0.14, Math.min(0.14, -this.lateralVel * 0.0105));
      this.yaw += (targetYaw - this.yaw) * tiltFactor;
    }
  };
}
