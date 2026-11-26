export function animateAircraft(plane, cockpit, state, cameraMode, time, snap = false) {
  plane.root.position.copy(state.pos); plane.root.rotation.set(state.pitch, state.yaw, state.roll, 'YXZ');
  plane.exterior.visible = cameraMode !== 'cockpit'; cockpit.group.visible = cameraMode === 'cockpit';
  plane.left.aileron.rotation.x = state.controls.roll * .3; plane.right.aileron.rotation.x = -state.controls.roll * .3;
  plane.left.flap.rotation.x = plane.right.flap.rotation.x = state.flaps * .24;
  plane.elevator.rotation.x = -state.controls.pitch * .3; plane.rudder.rotation.y = -state.controls.rudder * .3;
  const gearPosition = state.gear ? 1 : .06;
  plane.gear.scale.y = snap ? gearPosition : plane.gear.scale.y + (gearPosition - plane.gear.scale.y) * .13;
  plane.prop.rotation.z = time * (28 + state.throttle * 170); plane.disc.material.opacity = .08 + state.throttle * .13;
  if (state.crashed) { plane.root.rotation.z += .35; plane.root.rotation.x = -.2; }
  plane.trim.color.set(state.aircraft === 'courier' ? '#398c83' : '#d7743e');
  cockpit.update(state);
}
