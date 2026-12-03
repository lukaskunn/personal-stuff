import React from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import { Box3, BufferAttribute, Color, DoubleSide, DynamicDrawUsage, InstancedMesh, PlaneGeometry, BufferGeometry, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, Object3D, Plane, Raycaster, RingGeometry, Vector2, Vector3 } from "three";
import { type BasketballProps } from "./BasketballPageClient";

const MODEL_URL = "/assets/medias/Basket_player.glb";
const BALL_RADIUS = 0.225;
const PREVIEW_STEPS = 120;
const PREVIEW_DT = 1 / 30;
const BOUNCE = 0.55; // vertical energy kept per bounce
const FRICTION = 0.8; // horizontal speed kept per bounce
const BACKSPIN = 0.5; // launch spin as a fraction of the rolling rate
const RIM_RING_RADIUS = 0.4875; // centre line of the rim tube
const RIM_TUBE_RADIUS = 0.0375;
const RIM_SEGMENTS = 32;
const SOLID_BOUNCE = 0.6; // backboard / pole restitution
const RIM_BOUNCE = 0.5;
const NET_DRAG = 3; // 1/s: how strongly the net slows a ball passing through it
const NET_STIFFNESS = 400; // spring pulling displaced net vertices back
const NET_DAMPING = 8;
const CONFETTI_COUNT = 140;
const CONFETTI_COLORS = ["#ff4d4d", "#ffd93d", "#4dd0e1", "#7bd957", "#b86bff", "#ff8a1c"];
const MAX_STEP = 0.08; // max travel per physics substep, so thin rim can't be tunnelled
const LAUNCH_ANGLE = 75; // degrees, fixed
const LIFT = 0.8; // how high the ball floats while being dragged
const REST_SPEED = 1.2; // below this vertical speed on impact the ball stops

const Model = ({ gameProps, resetSignal }: { gameProps: BasketballProps; resetSignal: number }) => {
  const { scene } = useGLTF(MODEL_URL);
  const { gl, camera } = useThree();
  const { ball, outline, rim, pad, rimPoints, solids, net } = React.useMemo(() => {
    const ball = scene.getObjectByName("Toon_Ball") as Object3D;
    const outline = scene.getObjectByName("Toon_Ball_Outline") as Object3D | undefined;
    // Everything casts and receives shadows, except the inverted-hull outlines.
    scene.traverse((o) => {
      if ((o as Mesh).isMesh && !o.name.endsWith("_Outline")) o.castShadow = o.receiveShadow = true;
    });
    scene.updateMatrixWorld(true); // Box3 needs fresh world matrices (hoop parts are nested)
    // Rim centre from its bounding box (the node origin isn't necessarily the ring centre).
    const rim = new Box3().setFromObject(scene.getObjectByName("Toon_Rim")!).getCenter(new Vector3());
    const rimPoints = Array.from({ length: RIM_SEGMENTS }, (_, i) => {
      const t = (i / RIM_SEGMENTS) * Math.PI * 2;
      return new Vector3(rim.x + Math.cos(t) * RIM_RING_RADIUS, rim.y, rim.z + Math.sin(t) * RIM_RING_RADIUS);
    });
    const solids = ["Toon_Backboard", "Toon_Pole", "Toon_PoleBase", "Toon_Padding"]
      .map((n) => scene.getObjectByName(n))
      .filter((o): o is Object3D => !!o)
      .map((o) => new Box3().setFromObject(o));
    const pad = new Box3().setFromObject(scene.getObjectByName("Toon_Pad")!);
    // Detach so the ball (and its outline) can move independently of the hoop.
    scene.attach(ball);
    if (outline) scene.attach(outline);
    
    // Net: own geometry copy so its vertices can be pushed around by the ball.
    const netMesh = scene.getObjectByName("Toon_Net") as Mesh;
    netMesh.geometry = netMesh.geometry.clone();
    netMesh.frustumCulled = false;
    const netPos = netMesh.geometry.attributes.position as BufferAttribute;
    const netBase = Float32Array.from(netPos.array);
    const netOrigin = netMesh.getWorldPosition(new Vector3()); // net node has no rotation/scale
    let minY = Infinity, maxY = -Infinity;
    for (let i = 1; i < netBase.length; i += 3) { minY = Math.min(minY, netBase[i]); maxY = Math.max(maxY, netBase[i]); }
    let sum = 0, cnt = 0;
    for (let i = 0; i < netBase.length; i += 3) {
      if (netBase[i + 1] < minY + 0.05) { sum += Math.hypot(netBase[i], netBase[i + 2]); cnt++; }
    }
    const net = {
      pos: netPos, base: netBase, origin: netOrigin,
      topY: netOrigin.y + maxY, bottomY: netOrigin.y + minY,
      topR: RIM_RING_RADIUS, bottomR: sum / cnt,
      disp: new Float32Array(netBase.length), vel: new Float32Array(netBase.length),
    };
    return { ball, outline, rim, pad, rimPoints, solids, net };
  }, [scene]);

  const home = React.useRef(ball.position.clone()); // where the ball rests (x/z updates after each shot)
  const groundY = React.useRef(ball.position.y); // ball-center height when resting on the court
  const vel = React.useRef<Vector3 | null>(null);
  const charging = React.useRef(false);
  const aim = React.useRef(new Vector3()); // cursor point on the ground = landing target
  const spin = React.useRef(new Vector3()); // angular velocity (rad/s, world axes)
  const holding = React.useRef(false); // left button down: ball is lifted
  const confettiActive = React.useRef(false);
  const netActive = React.useRef(false);
  const frac = React.useRef(0); // launch speed as a fraction of max power
  const barRef = React.useRef<HTMLDivElement>(null);
  const power = React.useRef(gameProps);
  power.current = gameProps;
  // Angular velocity of a ball rolling without slipping at velocity v: w = up x v / r.
  const rolling = (v: Vector3, out: Vector3) => out.set(v.z, 0, -v.x).divideScalar(BALL_RADIUS);

  // Velocity that lands the ball on the aim point at the chosen angle (range formula
  // d = v² sin2a / g), capped at max power. Near cursor = weak shot, far = strong.
  const launchVel = React.useCallback(() => {
    const { power: maxP, gravity } = power.current;
    const a = (LAUNCH_ANGLE * Math.PI) / 180;
    const dir = aim.current.clone().sub(ball.position).setY(0);
    const d = dir.length();
    const speed = Math.min(maxP, Math.sqrt((d * gravity) / Math.max(Math.sin(2 * a), 0.05)));
    frac.current = speed / maxP;
    return dir.normalize().multiplyScalar(Math.cos(a) * speed).setY(Math.sin(a) * speed);
  }, [ball]);

  // Trajectory preview: a line plus a ring where the ball lands.
  const preview = React.useMemo(() => {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(PREVIEW_STEPS * 3), 3));
    const line = new Line(geo, new LineBasicMaterial({ color: "#ff8a1c" }));
    line.frustumCulled = false;
    line.visible = false;
    const mark = new Mesh(new RingGeometry(0.2, 0.3, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#ff8a1c" }));
    mark.visible = false;
    return { line, mark };
  }, []);

  // Confetti: one instanced mesh of tiny tumbling quads, simulated on the CPU.
  const confetti = React.useMemo(() => {
    const mesh = new InstancedMesh(new PlaneGeometry(0.14, 0.09), new MeshBasicMaterial({ side: DoubleSide }), CONFETTI_COUNT);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    const dead = new Object3D();
    dead.scale.setScalar(0);
    dead.updateMatrix();
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      mesh.setColorAt(i, new Color(CONFETTI_COLORS[i % CONFETTI_COLORS.length]));
      mesh.setMatrixAt(i, dead.matrix); // hidden until the first burst
    }
    const f = () => new Float32Array(CONFETTI_COUNT * 3);
    return { mesh, dummy: new Object3D(), p: f(), v: f(), r: f(), rv: f(), life: new Float32Array(CONFETTI_COUNT) };
  }, []);

  const burst = () => {
    const { p, v, r, rv, life } = confetti;
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const j = i * 3;
      p[j] = rim.x; p[j + 1] = rim.y + 0.2; p[j + 2] = rim.z;
      v[j] = (Math.random() - 0.5) * 7; v[j + 1] = 4 + Math.random() * 5; v[j + 2] = (Math.random() - 0.5) * 7;
      r[j] = Math.random() * 6; r[j + 1] = Math.random() * 6; r[j + 2] = Math.random() * 6;
      rv[j] = (Math.random() - 0.5) * 16; rv[j + 1] = (Math.random() - 0.5) * 16; rv[j + 2] = (Math.random() - 0.5) * 16;
      life[i] = 1.8 + Math.random() * 0.9;
    }
    confettiActive.current = true;
  };

  const [score, setScore] = React.useState(0);
  React.useEffect(() => setScore(0), [resetSignal]); // "Reset score" button

  React.useEffect(() => {
    const el = gl.domElement;
    const ray = new Raycaster();
    const plane = new Plane(new Vector3(0, 1, 0), -home.current.y);
    const hit = new Vector3();
    const move = (p: Vector3) => { // x/z only; height is handled by the lift
      ball.position.x = p.x;
      ball.position.z = p.z;
      outline?.position.copy(ball.position);
    };

    // Cursor -> point on the ground plane (false if the ray misses it).
    const ground = (e: PointerEvent, out: Vector3) => {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      return !!ray.ray.intersectPlane(plane, out);
    };
    // Slingshot aiming: the target is the cursor mirrored through the ball,
    // so pulling the cursor back/down sends the shot forward/up.
    const setAim = (e: PointerEvent) => {
      if (!ground(e, aim.current)) return false;
      aim.current.multiplyScalar(-1).addScaledVector(ball.position, 2).setY(home.current.y);
      return true;
    };
    const place = (e: PointerEvent) => {
      if (!ground(e, hit)) return;
      // Keep the ball inside the sand court square.
      hit.x = Math.min(Math.max(hit.x, pad.min.x + BALL_RADIUS), pad.max.x - BALL_RADIUS);
      hit.z = Math.min(Math.max(hit.z, pad.min.z + BALL_RADIUS), pad.max.z - BALL_RADIUS);
      home.current.copy(hit);
      move(hit);
    };
    const down = (e: PointerEvent) => {
      if (vel.current) return;
      if (e.button === 0) { holding.current = true; place(e); } // left: place the ball
      if (e.button === 2 && setAim(e)) charging.current = true; // right: hold and move the cursor to aim
    };
    const moveEv = (e: PointerEvent) => {
      if (holding.current && !vel.current) place(e);
      if (charging.current) setAim(e);
    };
    const up = (e: PointerEvent) => {
      if (e.button === 0 && holding.current) {
        holding.current = false;
        if (!vel.current) vel.current = new Vector3(); // let go: the ball drops and bounces
      }
      if (e.button === 2 && charging.current) {
        charging.current = false;
        vel.current = launchVel();
        spin.current.copy(rolling(vel.current, new Vector3())).multiplyScalar(-BACKSPIN); // backspin
        preview.line.visible = preview.mark.visible = false;
        if (barRef.current) barRef.current.style.width = "0%";
      }
    };
    const noMenu = (e: Event) => e.preventDefault();

    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", moveEv);
    window.addEventListener("pointerup", up);
    el.addEventListener("contextmenu", noMenu);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", moveEv);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("contextmenu", noMenu);
    };
  }, [gl, camera, ball, outline, rim, pad, launchVel, preview]);

  useFrame((_, dt) => {
    // Float the ball up while it's held, easing toward the lifted height.
    if (holding.current) {
      ball.position.y += (groundY.current + LIFT - ball.position.y) * Math.min(1, 12 * dt);
      outline?.position.copy(ball.position);
    }
    if (charging.current) {
      // Simulate the shot toward the cursor and draw it.
      const v = launchVel();
      if (barRef.current) barRef.current.style.width = `${frac.current * 100}%`;
      const p = ball.position.clone();
      const pos = preview.line.geometry.attributes.position as BufferAttribute;
      let n = 0;
      for (; n < PREVIEW_STEPS; n++) {
        pos.setXYZ(n, p.x, p.y, p.z);
        v.y -= power.current.gravity * PREVIEW_DT;
        p.addScaledVector(v, PREVIEW_DT);
        if (p.y < home.current.y && v.y < 0) break;
      }
      for (let i = n; i < PREVIEW_STEPS; i++) pos.setXYZ(i, p.x, home.current.y, p.z); // pad the tail with the landing point
      pos.needsUpdate = true;
      preview.mark.position.set(p.x, home.current.y + 0.02, p.z);
      preview.line.visible = preview.mark.visible = true;
    }
    // Confetti: gravity + air drag, shrink away over the last 0.3 s.
    if (confettiActive.current) {
      const { mesh, dummy, p, v, r, rv, life } = confetti;
      let alive = false;
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        const j = i * 3;
        if (life[i] > 0) {
          life[i] -= dt;
          v[j + 1] -= 9 * dt;
          const drag = Math.max(0, 1 - 1.5 * dt);
          v[j] *= drag; v[j + 1] *= drag; v[j + 2] *= drag;
          for (let k = 0; k < 3; k++) { p[j + k] += v[j + k] * dt; r[j + k] += rv[j + k] * dt; }
          alive = true;
        }
        dummy.position.set(p[j], p[j + 1], p[j + 2]);
        dummy.rotation.set(r[j], r[j + 1], r[j + 2]);
        dummy.scale.setScalar(Math.min(1, Math.max(0, life[i] / 0.3)));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      confettiActive.current = alive;
    }

    // Net cloth: vertices near the ball get pushed away, then spring back and wobble.
    if (vel.current || netActive.current) {
      const c = ball.position;
      const reach = BALL_RADIUS + 0.06;
      let energy = 0;
      for (let i = 0; i < net.base.length; i += 3) {
        const wx = net.origin.x + net.base[i] + net.disp[i];
        const wy = net.origin.y + net.base[i + 1] + net.disp[i + 1];
        const wz = net.origin.z + net.base[i + 2] + net.disp[i + 2];
        const dx = wx - c.x, dy = wy - c.y, dz = wz - c.z;
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        const push = d < reach ? (reach - d) / d : 0;
        for (let k = 0; k < 3; k++) {
          const target = push * (k === 0 ? dx : k === 1 ? dy : dz);
          const j = i + k;
          net.vel[j] += (NET_STIFFNESS * (target - net.disp[j]) - NET_DAMPING * net.vel[j]) * dt;
          net.disp[j] += net.vel[j] * dt;
          energy += Math.abs(net.disp[j]) + Math.abs(net.vel[j]);
        }
        net.pos.setXYZ(i / 3, net.base[i] + net.disp[i], net.base[i + 1] + net.disp[i + 1], net.base[i + 2] + net.disp[i + 2]);
      }
      net.pos.needsUpdate = true;
      netActive.current = energy > 0.05;
    }

    const v = vel.current;
    if (!v) return;
    const g = power.current.gravity;
    const steps = Math.max(1, Math.ceil((v.length() * dt) / MAX_STEP));
    const h = dt / steps;
    const c = ball.position;
    const n = new Vector3();
    const q = new Vector3();

    // Push the ball out of a contact point q (combined radius R) and bounce off it.
    const bounceOff = (R: number, e: number) => {
      const d = n.copy(c).sub(q);
      const len = d.length();
      if (len >= R) return;
      d.divideScalar(len || 1);
      if (!len) d.set(0, 1, 0);
      c.addScaledVector(d, R - len);
      const vn = v.dot(d);
      if (vn < 0) v.addScaledVector(d, -(1 + e) * vn);
    };

    for (let i = 0; i < steps && vel.current; i++) {
      const prevY = c.y;
      v.y -= g * h;
      c.addScaledVector(v, h);

      // Score: ball centre crosses the rim plane downward inside the inner radius.
      if (prevY > rim.y && c.y <= rim.y && Math.hypot(c.x - rim.x, c.z - rim.z) < RIM_RING_RADIUS - RIM_TUBE_RADIUS) {
        setScore((s) => s + 1);
        burst();
      }

      for (const b of solids) {
        q.copy(c).clamp(b.min, b.max);
        bounceOff(BALL_RADIUS, SOLID_BOUNCE);
      }
      for (const p of rimPoints) {
        q.copy(p);
        bounceOff(BALL_RADIUS + RIM_TUBE_RADIUS, RIM_BOUNCE);
      }

      // Net: a soft tapered wall below the rim that slows the ball and keeps it inside.
      if (c.y < net.topY && c.y > net.bottomY) {
        const wall = net.bottomR + ((net.topR - net.bottomR) * (c.y - net.bottomY)) / (net.topY - net.bottomY);
        const dx = c.x - rim.x, dz = c.z - rim.z;
        const dist = Math.hypot(dx, dz) || 1e-6;
        if (Math.abs(dist - wall) < BALL_RADIUS) {
          const inside = dist < wall;
          const nx = (inside ? -dx : dx) / dist, nz = (inside ? -dz : dz) / dist; // pushes away from the wall
          const pen = BALL_RADIUS - Math.abs(dist - wall);
          c.x += nx * pen * 0.5;
          c.z += nz * pen * 0.5;
          const vn = v.x * nx + v.z * nz;
          if (vn < 0) { v.x -= 1.1 * vn * nx; v.z -= 1.1 * vn * nz; }
        }
        if (dist < wall + BALL_RADIUS) v.multiplyScalar(Math.max(0, 1 - NET_DRAG * h));
      }

      if (c.y < groundY.current && v.y < 0) {
        c.y = groundY.current;
        if (-v.y < REST_SPEED) {
          // Settled: stay where it stopped; the next shot starts from here.
          home.current.copy(c);
          vel.current = null;
        } else {
          v.y = -v.y * BOUNCE;
          v.x *= FRICTION;
          v.z *= FRICTION;
          rolling(v, spin.current); // contact grips: spin matches the new horizontal motion
        }
      }
    }

    // Spin the ball about its angular-velocity axis (the outline hull follows).
    const w = spin.current.length();
    if (w > 1e-3 && vel.current) ball.rotateOnWorldAxis(spin.current.clone().divideScalar(w), w * dt);
    if (!vel.current) spin.current.set(0, 0, 0);
    outline?.quaternion.copy(ball.quaternion);
    outline?.position.copy(ball.position);
  });

  return (
    <>
      <primitive object={scene} />
      <primitive object={confetti.mesh} />
      <primitive object={preview.line} />
      <primitive object={preview.mark} />
      <Html fullscreen zIndexRange={[0, 0]} style={{ pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: 8, left: "50%", transform: "translateX(-50%)", color: "#fff", font: "800 96px/1 system-ui, sans-serif", fontVariantNumeric: "tabular-nums", letterSpacing: 4, textShadow: "0 4px 0 rgba(0,0,0,.35)" }}>
          {String(score).padStart(2, "0")}
        </div>
        <div style={{ position: "absolute", left: "50%", bottom: 32, width: 200, height: 12, marginLeft: -100, background: "rgba(0,0,0,.35)", borderRadius: 6, overflow: "hidden" }}>
          <div ref={barRef} style={{ width: "0%", height: "100%", background: "#ff8a1c" }} />
        </div>
      </Html>
    </>
  );
};

useGLTF.preload(MODEL_URL);
export default Model;
