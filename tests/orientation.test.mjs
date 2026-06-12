// Orientation contract test — REAL functions, REAL three.js math, no stubs.
// Exists because the headless DOM-stub harness repeatedly passed while cars
// drove nose-backward in the browser: it exercised a reimplementation of the
// import math, never the actual normalization. This file extracts the actual
// r3dGlbVehicleMetrics / glbRoofOffsetZ / headingToYaw / chaseCameraPose from
// index.html and runs them against synthetic cars deliberately authored
// nose-backward and nose-sideways.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// The repo has no package.json (the .js tests are CJS), so node refuses to
// import lib/three.module.min.js as ESM by extension. Stage an .mjs copy.
const threeSrc = path.join(__dirname, '..', 'lib', 'three.module.min.js');
const threeTmp = path.join(os.tmpdir(), 'neon-rift-three-' + process.pid + '.mjs');
fs.copyFileSync(threeSrc, threeTmp);
const THREE = await import(pathToFileURL(threeTmp).href);
fs.unlinkSync(threeTmp);
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/\/\* ==== PURE BEGIN ==== \*\/([\s\S]*?)\/\* ==== PURE END ==== \*\//);
if (!m) { console.error('FAIL: pure block markers not found'); process.exit(1); }

const lib = new Function('R3D', `${m[1]}
  return {r3dGlbVehicleMetrics, glbRoofOffsetZ, glbVehiclePlanAlign, glbVehicleForwardFlip,
          headingToYaw, headingForward, chaseCameraPose, chaseCameraBehindDot, chaseCameraFollowStep,
          levelCameraAngles};
`)({ T: THREE });

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('ok  ' + name); }
  catch (e) { fail++; console.error('FAIL ' + name + ' — ' + e.message); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

/* A synthetic car authored facing `dir` ('+z','-z','+x','-x'): long body,
   cabin over the TAIL half (like every real car), bumper marker at the nose. */
function makeCar(dir) {
  const wrap = new THREE.Group(); // stands in for the loader's tpl wrap
  const fwd = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] }[dir];
  const along = (len) => fwd[0] ? [len, 0] : [0, len];
  const bodyDims = fwd[0] ? [4.6, 0.9, 2.0] : [2.0, 0.9, 4.6];
  const body = new THREE.Mesh(new THREE.BoxGeometry(...bodyDims));
  body.position.y = 0.65;
  wrap.add(body);
  const cabinDims = fwd[0] ? [1.8, 0.7, 1.7] : [1.7, 0.7, 1.8];
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(...cabinDims));
  const [cx, cz] = along(-1.0); // cabin sits over the tail half
  cabin.position.set(cx, 1.4, cz);
  wrap.add(cabin);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.3));
  const [nx, nz] = along(2.25);
  nose.position.set(nx, 0.4, nz);
  nose.name = 'noseMarker';
  wrap.add(nose);
  const g = new THREE.Group(); // stands in for r3dBuildGlbCar's outer group
  g.add(wrap);
  return g;
}
function noseWorld(g) {
  g.updateMatrixWorld(true);
  const marker = g.getObjectByName('noseMarker');
  return marker.getWorldPosition(new THREE.Vector3());
}

for (const dir of ['+z', '-z', '+x', '-x']) {
  t(`normalization: car authored facing ${dir} ends nose at local +Z`, () => {
    const g = makeCar(dir);
    lib.r3dGlbVehicleMetrics(g, {}); // NO manifest flags — geometry decides
    const n = noseWorld(g);
    assert(n.z > 1.5, `nose marker should sit at +Z, got z=${n.z.toFixed(2)}`);
    assert(Math.abs(n.x) < 0.5, `nose marker should sit on the Z axis, got x=${n.x.toFixed(2)}`);
    assert(g.userData.glbAligned, 'metrics must mark the group aligned');
    assert(g.userData.vNoseZ > 0 && g.userData.vTailZ < 0, 'nose/tail metrics must straddle the origin');
  });
}

t('normalization survives the per-frame yaw write (the regression that ate every flag)', () => {
  const g = makeCar('-z');
  lib.r3dGlbVehicleMetrics(g, {});
  g.rotation.y = lib.headingToYaw(1.234); // render loop owns the OUTER rotation
  g.rotation.y = lib.headingToYaw(0);     // and overwrites it every frame
  const n = noseWorld(g);
  // heading 0 → forward (1,0): the nose must be at world +X now
  assert(n.x > 1.5 && Math.abs(n.z) < 0.5,
    `after yaw writes, nose must follow heading 0 → +X, got (${n.x.toFixed(2)}, ${n.z.toFixed(2)})`);
});

t('mesh forward equals headingForward at N/E/S/W (incl. due-east and due-west)', () => {
  const g = makeCar('-z');
  lib.r3dGlbVehicleMetrics(g, {});
  for (const aim of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    g.rotation.y = lib.headingToYaw(aim);
    g.updateMatrixWorld(true);
    const a = g.localToWorld(new THREE.Vector3(0, 0, g.userData.vTailZ));
    const b = g.localToWorld(new THREE.Vector3(0, 0, g.userData.vNoseZ));
    const fx = b.x - a.x, fz = b.z - a.z, fl = Math.hypot(fx, fz);
    const want = lib.headingForward(aim);
    const dot = (fx * want.x + fz * want.z) / fl;
    assert(dot > 0.999, `mesh forward must match headingForward at aim=${aim}, dot=${dot.toFixed(3)}`);
  }
});

t('chase camera sits behind the rendered nose at N/E/S/W', () => {
  const g = makeCar('+x');
  lib.r3dGlbVehicleMetrics(g, {});
  const px = 120, pz = -40;
  for (const aim of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    g.rotation.y = lib.headingToYaw(aim);
    g.position.set(px, 0, pz);
    g.updateMatrixWorld(true);
    const pose = lib.chaseCameraPose(px, pz, aim, 0, 0, false, { back: 10, lookAhead: 12 });
    assert(lib.chaseCameraBehindDot(pose.camX, pose.camZ, px, pz, aim) < -5,
      `camera must be behind the hull at aim=${aim}`);
    // camera forward vs the mesh's REAL world nose direction — the two must agree
    const a = g.localToWorld(new THREE.Vector3(0, 0, g.userData.vTailZ));
    const b = g.localToWorld(new THREE.Vector3(0, 0, g.userData.vNoseZ));
    const fx = b.x - a.x, fz = b.z - a.z, fl = Math.hypot(fx, fz);
    const cx = pose.lookX - pose.camX, cz = pose.lookZ - pose.camZ, cl = Math.hypot(cx, cz);
    const dot = (fx * cx + fz * cz) / (fl * cl);
    assert(dot > 0.99, `camera and mesh forward must agree at aim=${aim}, dot=${dot.toFixed(3)}`);
    // and the look target sits ON the forward ray, not a turn-offset angle
    const want = lib.headingForward(aim);
    const offAxis = Math.abs((pose.lookX - px) * want.z - (pose.lookZ - pz) * want.x);
    assert(offAxis < 1e-9, `look target must lie on the forward ray at aim=${aim}`);
  }
});

t('levelCameraAngles yaw drives a REAL three.js camera toward the look target', () => {
  // The E/W camera bug lived here: yaw=atan2(dx,-dz) mirrored the view across
  // the Z axis, and the stub tests "verified" it against the same mirrored
  // formula. This uses an actual three.js camera, so the convention cannot lie.
  const cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 500);
  for (const aim of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2, Math.PI / 4, -Math.PI / 3]) {
    const pose = lib.chaseCameraPose(50, -30, aim, 0, 0, false, { back: 10, lookAhead: 12 });
    const ang = lib.levelCameraAngles(pose.camX, pose.camY, pose.camZ, pose.lookX, pose.lookY, pose.lookZ);
    cam.position.set(pose.camX, pose.camY, pose.camZ);
    cam.up.set(0, 1, 0);
    cam.rotation.order = 'YXZ';
    cam.rotation.set(ang.pitch, ang.yaw, 0);
    cam.updateMatrixWorld(true);
    const view = cam.getWorldDirection(new THREE.Vector3());
    const wx = pose.lookX - pose.camX, wz = pose.lookZ - pose.camZ;
    const wl = Math.hypot(wx, wz) || 1, vl = Math.hypot(view.x, view.z) || 1;
    const dot = (view.x * wx + view.z * wz) / (wl * vl);
    assert(dot > 0.999, `real camera must face the look target at aim=${aim}, dot=${dot.toFixed(3)}`);
  }
});

t('manifest escape hatches still steer the normalization when present', () => {
  const g = makeCar('+z');
  lib.r3dGlbVehicleMetrics(g, { forward: '-z' }); // explicit override flips a correct car
  const n = noseWorld(g);
  assert(n.z < -1.5, 'forward:-z override must flip even a +z car');
});

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
