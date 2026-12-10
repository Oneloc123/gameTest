// Giao tiếp lỏng giữa các module (game <-> UI <-> hệ thống).
export class EventBus {
  constructor() { this.h = {}; }
  on(e, fn) { (this.h[e] ||= []).push(fn); }
  emit(e, data) { (this.h[e] || []).forEach(fn => fn(data)); }
}
