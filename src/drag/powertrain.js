/**
 * Drag Race Manual Transmission and Powertrain Simulation
 */

export const GEAR_LIMITS_MS = [
  0,      // 0 (unused)
  18.0,   // Gear 1: ~65 km/h
  30.5,   // Gear 2: ~110 km/h
  44.5,   // Gear 3: ~160 km/h
  59.7,   // Gear 4: ~215 km/h
  75.0,   // Gear 5: ~270 km/h
  92.0    // Gear 6: ~331 km/h
];

export const GEAR_ACCELS = [
  0,
  20.0,   // Gear 1
  15.0,   // Gear 2
  11.0,   // Gear 3
  7.5,    // Gear 4
  5.0,    // Gear 5
  3.2     // Gear 6
];

export function createPowertrain({acceleration=1,topSpeed=1,nosEfficiency=1,clutchScale=1}={}) {
  return {
    gear: 1,
    rpm: 1000,
    speed: 0,
    clutchTimer: 0,
    redlineTimer: 0,
    isBlown: false,
    shiftRating: null,
    ratingTimer: 0,
    torqueModifier: 1.0,
    torqueModTimer: 0,
    nosRemaining: 100, // 100 units (~3.5 seconds burn)

    evaluateShift(currentRpm) {
      if (currentRpm < 6000) return 'EARLY';
      if (currentRpm <= 7100) return 'GOOD';
      if (currentRpm <= 7700) return 'PERFECT';
      return 'LATE';
    },

    shiftUp() {
      if (this.isBlown || this.gear >= 6) return null;
      const rating = this.evaluateShift(this.rpm);
      this.shiftRating = rating;
      this.ratingTimer = 1.6; // show for 1.6s

      // Apply torque/boost modifiers based on shift quality
      if (rating === 'EARLY') {
        this.torqueModifier = 0.7; // bog down
        this.torqueModTimer = 0.8;
      } else if (rating === 'PERFECT') {
        this.speed += 1.8; // instant +6.5 km/h bite surge
        this.torqueModifier = 1.15;
        this.torqueModTimer = 1.0;
      } else {
        this.torqueModifier = 1.0;
        this.torqueModTimer = 0;
      }

      this.gear++;
      this.clutchTimer = 0.12 * clutchScale; // clutch disengage scaled by gearbox upgrade
      return rating;
    },

    shiftDown() {
      if (this.isBlown || this.gear <= 1) return;
      this.gear--;
      this.clutchTimer = 0.12 * clutchScale;
      this.torqueModifier = 1.0;
      this.torqueModTimer = 0;
    },

    setModifiers(mods = {}) {
      if (mods.acceleration !== undefined) acceleration = mods.acceleration;
      if (mods.topSpeed !== undefined) topSpeed = mods.topSpeed;
      if (mods.nosEfficiency !== undefined) nosEfficiency = mods.nosEfficiency;
      if (mods.clutchScale !== undefined) clutchScale = mods.clutchScale;
    },

    reset() {
      this.gear = 1;
      this.rpm = 1000;
      this.speed = 0;
      this.clutchTimer = 0;
      this.redlineTimer = 0;
      this.isBlown = false;
      this.shiftRating = null;
      this.ratingTimer = 0;
      this.torqueModifier = 1.0;
      this.torqueModTimer = 0;
      this.nosRemaining = 100;
    },

    update(dt, isWOT, isStaging, nosActive, braking=false) {
      if (this.ratingTimer > 0) this.ratingTimer -= dt;
      if (this.torqueModTimer > 0) {
        this.torqueModTimer -= dt;
        if (this.torqueModTimer <= 0) this.torqueModifier = 1.0;
      }

      // If engine is blown, coast to a dead stop
      if (this.isBlown) {
        this.speed = Math.max(0, this.speed - 12 * dt);
        this.rpm = Math.max(0, this.rpm - 2500 * dt);
        return;
      }

      // Pre-race launch staging (car stationary at start line)
      if (isStaging) {
        this.speed = 0;
        if (isWOT) {
          // Player holds throttle: rev climbs up to 8200
          this.rpm = Math.min(8200, this.rpm + 7000 * dt);
        } else {
          // Decays back toward idle
          this.rpm = Math.max(1000, this.rpm - 4500 * dt);
        }
        return;
      }

      // Race in progress:
      if (this.clutchTimer > 0) {
        this.clutchTimer -= dt;
        if (braking) {
          this.speed = Math.max(0, this.speed - 35 * dt);
        }
        // Realistic rev-matched RPM dip during upshift instead of dropping to idle
        const nextMax = GEAR_LIMITS_MS[this.gear] * (this.gear === 6 ? topSpeed : 1);
        const targetRpm = Math.max(1800, Math.min(7800, (this.speed / Math.max(1, nextMax)) * 8000));
        this.rpm += (targetRpm - this.rpm) * Math.min(1, dt * 16);
        return;
      }

      const maxSpeed = GEAR_LIMITS_MS[this.gear]*(this.gear===6?topSpeed:1);
      // Bell-like torque curve peaking through 4,200–7,400 RPM for punchy, mechanical gear pull
      const rpmNorm = Math.max(0, Math.min(1, (this.rpm - 1000) / 7000));
      const torqueCurve = 0.94 + 0.12 * Math.sin(rpmNorm * Math.PI * 0.92);
      let accel = GEAR_ACCELS[this.gear] * torqueCurve * this.torqueModifier * acceleration;

      if (isWOT && !braking && nosActive && this.nosRemaining > 0) {
        accel += 32.0; // intense NOS surge
        this.nosRemaining = Math.max(0, this.nosRemaining - (28 / Math.max(0.5, nosEfficiency)) * dt);
      }

      // Quadratic aerodynamic drag + rolling resistance for weighty top-end feel
      const aeroDrag = 0.00012 * this.speed * this.speed;

      if (braking) {
        this.speed = Math.max(0, this.speed - (35 + aeroDrag * 1.6) * dt);
      } else if (isWOT) {
        this.speed = Math.min(maxSpeed, Math.max(0, this.speed + (accel - aeroDrag) * dt));
      } else {
        this.speed = Math.max(0, this.speed - (6.5 + aeroDrag * 2.2) * dt);
      }

      // Calculate engine RPM directly linked to wheel speed
      const speedRatio = Math.min(1.02, this.speed / maxSpeed);
      this.rpm = Math.max(1000, speedRatio * 8000);

      // Check redline bounce and engine blowout
      if (this.rpm >= 7950) {
        this.rpm = 8000 + (Math.sin(performance.now() * 0.05) * 180);
        // Sixth gear has no higher ratio. The limiter protects the engine.
        this.redlineTimer = this.gear===6 ? 0 : this.redlineTimer + dt;
        if (this.redlineTimer > 2.8) {
          this.isBlown = true;
          this.shiftRating = 'BLOWN';
          this.ratingTimer = 5.0;
        }
      } else {
        this.redlineTimer = Math.max(0, this.redlineTimer - dt * 2.5);
      }
    }
  };
}
