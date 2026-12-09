import { EventEmitter } from 'node:events'

// Tiny pub/sub: anything that changes dashboard state calls bus.changed();
// the SSE stream controller listens and pushes a fresh snapshot to clients.
const emitter = new EventEmitter()
export const bus = {
  changed: () => emitter.emit('changed'),
  onChanged: (fn) => emitter.on('changed', fn),
}
