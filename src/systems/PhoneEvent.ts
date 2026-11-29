export class PhoneEvent {
  private elapsed = 0;
  private starts = [16000 + Math.random() * 8000];
  private deadline = 0;

  constructor(readonly vibrate: boolean) {
    if (Math.random() < 0.5) this.starts.push(this.starts[0] + 18000 + Math.random() * 12000);
  }

  get buzzing() { return this.deadline > 0; }
  silence() { this.deadline = 0; }

  update(delta: number): 'buzz' | 'ring' | undefined {
    this.elapsed += delta;
    if (this.buzzing && this.elapsed >= this.deadline) {
      this.silence();
      if (!this.vibrate) return 'ring';
    }
    if (this.starts.length && this.elapsed >= this.starts[0]) {
      this.starts.shift();
      this.deadline = this.elapsed + 1500;
      return 'buzz';
    }
  }
}
