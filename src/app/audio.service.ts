import { Injectable, OnDestroy } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AudioService implements OnDestroy {
  private audioContext: AudioContext | null = null;
  private enabled = true;

  get isEnabled(): boolean {
    return this.enabled;
  }

  ngOnDestroy(): void {
    this.audioContext?.close().catch(() => undefined);
  }

  unlock(): void {
    if (!this.enabled) {
      return;
    }

    if (!this.audioContext) {
      const AudioCtor =
        window.AudioContext ||
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      this.audioContext = AudioCtor ? new AudioCtor() : null;
    }

    if (this.audioContext?.state === 'suspended') {
      void this.audioContext.resume();
    }
  }

  playTone(
    frequency: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    if (!this.enabled) {
      return;
    }

    this.unlock();

    if (!this.audioContext) {
      this.enabled = false;
      return;
    }

    const startAt = this.audioContext.currentTime + delay;
    const stopAt = startAt + duration;
    const oscillator = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    oscillator.connect(gain);
    gain.connect(this.audioContext.destination);
    oscillator.start(startAt);
    oscillator.stop(stopAt);
  }
}
