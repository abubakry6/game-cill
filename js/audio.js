(function (global) {
  'use strict';

  var audioCtx = null;
  var enabled = true;

  function getContext() {
    if (!enabled) {
      return null;
    }
    if (!audioCtx) {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) {
        return null;
      }
      try {
        audioCtx = new Ctx();
      } catch (err) {
        return null;
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type, volume, delay) {
    var ctx = getContext();
    if (!ctx) {
      return;
    }
    try {
      var startAt = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      var peak = typeof volume === 'number' ? volume : 0.08;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + duration + 0.02);
    } catch (err) {
      // Abaikan jika konteks audio gagal
    }
  }

  function unlock() {
    getContext();
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
  }

  function isEnabled() {
    return enabled;
  }

  function playSelect() {
    playTone(520, 0.055, 'sine', 0.045, 0);
  }

  function playPlace() {
    playTone(280, 0.08, 'triangle', 0.075, 0);
    playTone(420, 0.07, 'sine', 0.05, 0.025);
  }

  function playClear(lineCount, streak) {
    var base = 523.25 + Math.min(6, streak) * 40;
    playTone(base, 0.14, 'sine', 0.085, 0);
    playTone(base * 1.25, 0.16, 'sine', 0.085, 0.06);
    if (lineCount >= 2) {
      playTone(base * 1.5, 0.2, 'triangle', 0.09, 0.12);
    }
  }

  function playRotate() {
    playTone(460, 0.06, 'sine', 0.05, 0);
    playTone(620, 0.07, 'sine', 0.05, 0.04);
  }

  function playUndo() {
    playTone(480, 0.06, 'sine', 0.05, 0);
    playTone(340, 0.08, 'sine', 0.055, 0.04);
  }

  function playInvalid() {
    playTone(170, 0.1, 'sawtooth', 0.04, 0);
  }

  function playVictory() {
    playTone(523.25, 0.12, 'sine', 0.08, 0);
    playTone(659.25, 0.12, 'sine', 0.08, 0.09);
    playTone(783.99, 0.22, 'triangle', 0.09, 0.18);
  }

  function playGameOver() {
    playTone(392, 0.14, 'triangle', 0.07, 0);
    playTone(329.63, 0.16, 'triangle', 0.07, 0.11);
    playTone(261.63, 0.26, 'sine', 0.07, 0.22);
  }

  global.SlateGridAudio = {
    unlock: unlock,
    setEnabled: setEnabled,
    isEnabled: isEnabled,
    playSelect: playSelect,
    playPlace: playPlace,
    playClear: playClear,
    playRotate: playRotate,
    playUndo: playUndo,
    playInvalid: playInvalid,
    playVictory: playVictory,
    playGameOver: playGameOver
  };
})(window);
