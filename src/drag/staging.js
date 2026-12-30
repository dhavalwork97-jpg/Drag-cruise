/**
 * Countdown and Launch Staging Manager for NFSU2 Drag Mode
 */

export function createCountdownManager() {
  return {
    timeLeft: 3.0,
    isGo: false,
    prevInt: 3,
    onBeep: null, // Callback for audio cue

    reset() {
      this.timeLeft = 3.0;
      this.isGo = false;
      this.prevInt = 3;
    },

    update(dt) {
      if (this.isGo) return;
      this.timeLeft = Math.max(0, this.timeLeft - dt);

      const currentInt = Math.ceil(this.timeLeft);
      if (currentInt !== this.prevInt && currentInt > 0) {
        if (this.onBeep) this.onBeep(440); // 440Hz countdown beep
        this.prevInt = currentInt;
      }

      if (this.timeLeft <= 0 && !this.isGo) {
        this.isGo = true;
        if (this.onBeep) this.onBeep(880); // 880Hz GO tone!
      }
    },

    getCountDisplay() {
      if (this.timeLeft <= 0) return 'GO!';
      return String(Math.ceil(this.timeLeft));
    },

    evaluateLaunch(rpm) {
      if (rpm >= 5500 && rpm <= 6600) return 'PERFECT';
      if (rpm > 7400) return 'BURNOUT';
      if (rpm < 4000) return 'BOG';
      return 'GOOD';
    }
  };
}
