import * as T from 'three';

export function createFlightCameras(camera) {
  const target = new T.Vector3(), desired = new T.Vector3(), ahead = new T.Vector3(), q = new T.Quaternion();
  let mode = 'chase', initialized = false;
  return { get mode() { return mode; }, setMode(value) { mode = value; initialized = false; }, cycle() { this.setMode(mode === 'chase' ? 'cockpit' : mode === 'cockpit' ? 'orbit' : 'chase'); return mode; },
    update(state, orbit, dt, snap = false) {
      q.setFromEuler(new T.Euler(state.pitch, state.yaw, state.roll, 'YXZ'));
      if (mode === 'cockpit') {
        desired.set(0, 1.06, .25).applyQuaternion(q).add(state.pos); camera.position.copy(desired);
        q.setFromEuler(new T.Euler(state.pitch - .115, state.yaw, state.roll, 'YXZ')); camera.quaternion.copy(q); camera.fov = 78;
      } else {
        const yaw = state.yaw + (mode === 'orbit' ? orbit.yaw : 0), distance = mode === 'orbit' ? orbit.distance : 23;
        const shoulder = mode === 'chase' ? 6.5 : 0;
        desired.set(Math.sin(yaw) * distance + Math.cos(yaw) * shoulder, mode === 'orbit' ? 3 + Math.sin(orbit.pitch) * distance : 6.3, Math.cos(yaw) * distance - Math.sin(yaw) * shoulder).add(state.pos);
        const blend = !initialized || snap ? 1 : 1 - Math.exp(-dt * 4.5); camera.position.lerp(desired, blend);
        ahead.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)); target.copy(state.pos).addScaledVector(ahead, mode === 'orbit' ? 0 : 43); target.y += 1;
        camera.up.set(0, 1, 0); camera.lookAt(target); camera.fov = mode === 'orbit' ? 57 : 57;
      }
      camera.updateProjectionMatrix(); initialized = true;
    }
  };
}
