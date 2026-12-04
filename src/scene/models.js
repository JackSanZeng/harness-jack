import * as THREE from 'three';
import { addPacket, darkMetal, glassMaterial, glowMaterial, makeAnnotation, makeBeam, makeCore, makeNode, makePylon, makeRing, makeTrack } from './primitives.js';

function augmented(color) {
  const group = new THREE.Group();
  const updates = [];
  const core = makeCore(color, 0.32);
  core.position.y = 0.85;
  group.add(core);
  const positions = [new THREE.Vector3(-1.05, 0.62, 0.3), new THREE.Vector3(0, 0.62, -1.05), new THREE.Vector3(1.05, 0.62, 0.3)];
  const shapes = ['box', 'octa', 'cylinder'];
  positions.forEach((position, index) => {
    const node = makeNode(color, shapes[index], 0.2);
    node.position.copy(position);
    group.add(node);
    const track = makeBeam(position, core.position, color, 0.012, 0.3);
    group.add(track.mesh);
    updates.push(addPacket(group, track, color, { speed: 0.18, offset: index * 0.29 }));
  });
  const output = makeNode('#eafcff', 'box', 0.18);
  output.position.set(0, 1.65, 0);
  group.add(output);
  const outputTrack = makeBeam(core.position, output.position, color, 0.018, 0.5);
  group.add(outputTrack.mesh);
  updates.push(addPacket(group, outputTrack, '#eafcff', { speed: 0.22 }));
  updates.push((time) => {
    core.rotation.y = time * 0.35;
    output.rotation.y = time * 0.6;
    output.scale.setScalar(0.9 + Math.max(0, Math.sin(time * 1.4)) * 0.22);
  });
  return { group, update: (time) => updates.forEach((update) => update(time)) };
}

function workflow(color) {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector3(-1.25, 0.58, 0.55),
    new THREE.Vector3(-0.43, 0.58, -0.42),
    new THREE.Vector3(0.42, 0.58, 0.42),
    new THREE.Vector3(1.25, 0.58, -0.5),
  ];
  const track = makeTrack(points, color, { radius: 0.025, opacity: 0.55 });
  group.add(track.mesh);
  const nodes = points.map((point, index) => {
    const pylon = makePylon(color, 0.38 + index * 0.055);
    pylon.position.set(point.x, 0.05, point.z);
    group.add(pylon);
    return pylon;
  });
  const packetUpdate = addPacket(group, track, '#f3fbff', { speed: 0.15, size: 0.075 });
  const gate = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 8, 32, Math.PI), glowMaterial(color, 0.8));
  gate.position.copy(points[2]).add(new THREE.Vector3(0, 0.18, 0));
  group.add(gate);
  return {
    group,
    update(time) {
      const packet = packetUpdate(time);
      nodes.forEach((node, index) => {
        const distance = packet.position.distanceTo(points[index]);
        node.userData.cap.scale.setScalar(1 + Math.max(0, 0.35 - distance) * 1.8);
      });
      gate.rotation.y = time * 0.35;
    },
  };
}

function agentLoop(color) {
  const group = new THREE.Group();
  const updates = [];
  const core = makeCore(color, 0.34);
  core.position.y = 0.82;
  group.add(core);
  const ring = makeRing(1.1, color, 0.022, 0.44);
  ring.position.y = 0.68;
  group.add(ring);
  const nodes = [];
  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * Math.PI * 2 - Math.PI / 2;
    const position = new THREE.Vector3(Math.cos(angle) * 1.1, 0.68, Math.sin(angle) * 1.1);
    const node = makeNode(color, ['box', 'octa', 'cylinder'][i], 0.19);
    node.position.copy(position);
    group.add(node);
    nodes.push(node);
    const track = makeTrack([core.position, position, core.position], color, { radius: 0.012, opacity: 0.23 });
    group.add(track.mesh);
    updates.push(addPacket(group, track, color, { speed: 0.2, offset: i * 0.32 }));
  }
  const loopPoints = nodes.map((node) => node.position.clone());
  const loopTrack = makeTrack(loopPoints, color, { closed: true, radius: 0.012, opacity: 0.34 });
  group.add(loopTrack.mesh);
  updates.push(addPacket(group, loopTrack, '#ecfeff', { speed: 0.14, size: 0.065 }));
  updates.push((time) => {
    core.rotation.y = -time * 0.55;
    core.userData.heart.scale.setScalar(0.9 + Math.sin(time * 3) * 0.1);
    const active = Math.floor(time * 0.65) % 3;
    nodes.forEach((node, index) => node.scale.setScalar(index === active ? 1.22 : 0.92));
  });
  return { group, update: (time) => updates.forEach((update) => update(time)) };
}

function planExecute(color) {
  const group = new THREE.Group();
  const grid = new THREE.GridHelper(3.1, 10, '#62717e', '#29343d');
  grid.position.y = 0.09;
  grid.material.transparent = true;
  grid.material.opacity = 0.2;
  group.add(grid);

  const start = new THREE.Vector3(-1.25, 0.65, 0.65);
  const finish = new THREE.Vector3(1.25, 0.55, -0.55);
  const planCore = makeCore(color, 0.24);
  planCore.position.copy(start);
  const anchor = makeBeam(new THREE.Vector3(start.x, 0.1, start.z), start, color, 0.018, 0.5);
  const planningRing = makeRing(0.35, color, 0.014, 0.72);
  planningRing.position.copy(start);
  group.add(planCore, anchor.mesh, planningRing);

  const mainPoints = [
    start,
    new THREE.Vector3(-0.45, 0.55, 0.25),
    new THREE.Vector3(0.35, 0.55, 0),
    finish,
  ];
  const alternatePoints = [start, new THREE.Vector3(-0.3, 0.78, -0.68), new THREE.Vector3(0.55, 0.78, -0.76), finish];
  const mainTrack = makeTrack(mainPoints, '#77838c', { opacity: 0.22, radius: 0.017 });
  const alternateTrack = makeTrack(alternatePoints, color, { opacity: 0.12, radius: 0.02 });
  group.add(mainTrack.mesh, alternateTrack.mesh);

  const obstacle = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), darkMetal('#58363d'));
  obstacle.position.copy(mainPoints[2]);
  const obstacleEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(obstacle.geometry),
    new THREE.LineBasicMaterial({ color: '#c97985', transparent: true, opacity: 0.75 }),
  );
  obstacle.add(obstacleEdges);
  const scanRing = makeRing(0.28, '#c97985', 0.012, 0.7);
  scanRing.position.copy(obstacle.position);
  group.add(obstacle, scanRing);

  const destination = makePylon('#c9a66b', 0.48);
  destination.position.set(finish.x, 0.03, finish.z);
  group.add(destination);
  const routePacket = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 8), glowMaterial('#e7ecec', 2.2));
  group.add(routePacket);

  const planLabel = makeAnnotation('规划球 · 航线起点', '01 / GENERATE PLAN', '', 'planStart');
  planLabel.position.copy(start).add(new THREE.Vector3(-0.1, 0.62, 0));
  const replanLabel = makeAnnotation('遇到约束 · 重新规划', '02 / REPLAN & DETOUR', '', 'planDetour');
  replanLabel.position.set(0.35, 1.32, -0.75);
  group.add(planLabel, replanLabel);

  return {
    group,
    update(time) {
      const phase = (time * 0.085) % 1;
      const executingMain = phase >= 0.14 && phase < 0.44;
      const blocked = phase >= 0.44 && phase < 0.56;
      const replanning = phase >= 0.56 && phase < 0.68;
      const executingAlternate = phase >= 0.68;
      const isLight = Boolean(routePacket.material.userData.isLight);
      routePacket.visible = executingMain || blocked || executingAlternate;
      routePacket.material.color.set(blocked ? (isLight ? '#c84b5d' : '#e7929d') : (isLight ? '#0e7c90' : '#e7ecec'));
      routePacket.material.emissive.set(blocked ? '#c97985' : (isLight ? '#0e7c90' : '#e7ecec'));

      if (executingMain) {
        const progress = ((phase - 0.14) / 0.3) * 0.62;
        routePacket.position.copy(mainTrack.curve.getPointAt(progress));
      } else if (blocked) {
        routePacket.position.copy(obstacle.position);
        routePacket.scale.setScalar(0.85 + Math.sin(time * 9) * 0.15);
      } else if (executingAlternate) {
        const progress = Math.min((phase - 0.68) / 0.27, 1);
        routePacket.position.copy(alternateTrack.curve.getPointAt(progress));
        routePacket.scale.setScalar(1);
      }

      const alternateActive = replanning || executingAlternate;
      alternateTrack.material.opacity = alternateActive ? 0.62 + Math.sin(time * 2) * 0.12 : 0.1;
      mainTrack.material.opacity = blocked ? 0.12 : 0.24;
      obstacle.rotation.y = time * 0.7;
      scanRing.scale.setScalar(blocked || replanning ? 1 + ((time * 0.8) % 1) * 1.8 : 0.8);
      scanRing.material.opacity = blocked || replanning ? 0.65 : 0.12;
      planningRing.rotation.z = time * (replanning ? 2.2 : 0.45);
      planCore.rotation.y = time * 0.6;
      planCore.userData.heart.scale.setScalar(replanning || phase < 0.14 ? 1.1 + Math.sin(time * 5) * 0.18 : 0.9);
      destination.userData.cap.scale.setScalar(phase > 0.95 ? 1.25 : 0.95);
    },
  };
}

function evaluator(color) {
  const group = new THREE.Group();
  const left = makeCore('#a5f3fc', 0.29);
  const right = makeCore(color, 0.29);
  left.position.set(-1.03, 0.83, 0);
  right.position.set(1.03, 0.83, 0);
  group.add(left, right);
  const forward = makeTrack([
    left.position,
    new THREE.Vector3(-0.45, 1.35, 0),
    new THREE.Vector3(0.45, 1.35, 0),
    right.position,
  ], '#a5f3fc', { opacity: 0.46 });
  const backward = makeTrack([
    right.position,
    new THREE.Vector3(0.45, 0.35, 0),
    new THREE.Vector3(-0.45, 0.35, 0),
    left.position,
  ], color, { opacity: 0.46 });
  group.add(forward.mesh, backward.mesh);
  const updateForward = addPacket(group, forward, '#e0f2fe', { speed: 0.18, size: 0.065 });
  const updateBackward = addPacket(group, backward, color, { speed: 0.18, size: 0.065 });
  const qualityRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 64), glowMaterial(color, 1.4));
  qualityRing.position.set(0, 0.86, 0.3);
  group.add(qualityRing);
  const scanner = makeRing(0.43, color, 0.012, 0.5);
  scanner.position.copy(right.position);
  scanner.rotation.x = 0;
  group.add(scanner);
  return {
    group,
    update(time) {
      updateForward(time);
      updateBackward(time);
      left.rotation.y = time * 0.55;
      right.rotation.y = -time * 0.7;
      scanner.rotation.z = time * 1.3;
      const quality = 0.72 + ((time * 0.08) % 1) * 0.38;
      qualityRing.scale.setScalar(quality);
      const glowScale = qualityRing.material.userData.isLight ? 0.22 : 1;
      qualityRing.material.emissiveIntensity = (0.8 + quality) * glowScale;
    },
  };
}

function orchestrator(color) {
  const group = new THREE.Group();
  const updates = [];
  const core = makeCore(color, 0.34);
  core.position.y = 1.02;
  const commandDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.54, 0.24, 12), darkMetal('#20242a'));
  commandDeck.position.y = 0.77;
  const commandRim = makeRing(0.48, '#c9a66b', 0.018, 0.72);
  commandRim.position.y = 0.9;
  const scheduler = new THREE.Mesh(
    new THREE.RingGeometry(0.39, 0.54, 48, 1, 0, Math.PI * 0.42),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
  );
  scheduler.rotation.x = -Math.PI / 2;
  scheduler.position.y = 1.38;
  group.add(commandDeck, core, commandRim, scheduler);

  const queue = [];
  for (let i = 0; i < 3; i += 1) {
    const task = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.22), darkMetal('#394049'));
    task.position.set(-0.68, 1.05 + i * 0.13, 0);
    const status = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.012, 0.232), glowMaterial(color, 0.8));
    status.position.y = 0.034;
    task.add(status);
    group.add(task);
    queue.push(task);
  }

  const workers = [];
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const position = new THREE.Vector3(Math.cos(angle) * 1.18, 0.53, Math.sin(angle) * 1.18);
    const worker = new THREE.Group();
    worker.position.copy(position);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.09, 0.43), darkMetal('#171d23'));
    foot.position.y = -0.19;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.3), darkMetal('#293139'));
    const cap = makeNode(color, 'box', 0.13);
    cap.position.y = 0.23;
    const activity = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.025, 0.012), glowMaterial(color, 1.1));
    activity.position.set(0, 0.04, 0.157);
    worker.add(foot, housing, cap, activity);
    group.add(worker);
    workers.push({ group: worker, cap, activity });

    const tangent = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle)).multiplyScalar(0.055);
    const outbound = makeTrack([
      core.position.clone().add(tangent),
      core.position.clone().lerp(position, 0.52).add(new THREE.Vector3(0, 0.12, 0)).add(tangent),
      position.clone().add(tangent),
    ], color, { radius: 0.014, opacity: 0.5 });
    const inbound = makeTrack([
      position.clone().sub(tangent),
      core.position.clone().lerp(position, 0.52).add(new THREE.Vector3(0, -0.08, 0)).sub(tangent),
      core.position.clone().sub(tangent),
    ], '#aab7bd', { radius: 0.009, opacity: 0.3 });
    group.add(outbound.mesh, inbound.mesh);
    updates.push(addPacket(group, outbound, color, { speed: 0.19, offset: i * 0.13, size: 0.052 }));
    updates.push(addPacket(group, inbound, '#e7ecec', { speed: 0.19, offset: i * 0.13 + 0.5, size: 0.043 }));
  }

  const commandLabel = makeAnnotation('主控 · 动态分派', 'ORCHESTRATOR / TASK QUEUE', '', 'orchLead');
  commandLabel.position.set(0, 1.83, 0);
  const workerLabel = makeAnnotation('并行执行 · 结果回收', '5 WORKERS / BIDIRECTIONAL FLOW', '', 'orchWorkers');
  workerLabel.position.set(0, 0.15, 1.62);
  group.add(commandLabel, workerLabel);

  updates.push((time) => {
    core.rotation.y = time * 0.55;
    scheduler.rotation.z = -time * 0.9;
    queue.forEach((task, index) => {
      task.position.y = 1.05 + index * 0.13 + Math.sin(time * 1.4 + index * 0.7) * 0.025;
    });
    workers.forEach((worker, index) => {
      const active = 0.5 + Math.sin(time * 2.2 + index * 1.3) * 0.5;
      worker.cap.rotation.y = time * (0.35 + index * 0.04);
      worker.activity.scale.x = 0.35 + active * 0.65;
      const glowScale = worker.activity.material.userData.isLight ? 0.25 : 1;
      worker.activity.material.emissiveIntensity = (0.55 + active * 1.1) * glowScale;
    });
    commandRim.rotation.z = time * 0.08;
  });
  return { group, update: (time) => updates.forEach((update) => update(time)) };
}

function persistent(color) {
  const group = new THREE.Group();
  const tower = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27, 1.3, 16), darkMetal('#23332f'));
  stem.position.y = 0.73;
  const light = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.05, 12), glowMaterial(color, 2.2));
  light.position.y = 0.82;
  const crown = makeCore(color, 0.23);
  crown.position.y = 1.55;
  tower.add(stem, light, crown);
  group.add(tower);
  const track = makeRing(1.13, color, 0.018, 0.4);
  track.position.y = 0.58;
  group.add(track);
  const curvePoints = [];
  const blocks = [];
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2;
    const position = new THREE.Vector3(Math.cos(angle) * 1.13, 0.58, Math.sin(angle) * 1.13);
    curvePoints.push(position);
    const block = makeNode(color, 'box', 0.18);
    block.position.copy(position);
    group.add(block);
    blocks.push(block);
  }
  const eventTrack = makeTrack(curvePoints, color, { closed: true, opacity: 0.22 });
  const updatePacket = addPacket(group, eventTrack, '#f0fdf4', { speed: 0.1, size: 0.065 });
  const budgetRing = makeRing(0.65, '#d4a95c', 0.022, 0.65);
  budgetRing.position.y = 0.12;
  group.add(budgetRing);
  const gateLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.28), glassMaterial(color));
  const gateRight = gateLeft.clone();
  gateLeft.position.set(-0.14, 0.65, 1.08);
  gateRight.position.set(0.14, 0.65, 1.08);
  group.add(gateLeft, gateRight);
  return {
    group,
    update(time) {
      updatePacket(time);
      crown.rotation.y = time * 0.5;
      const glowScale = light.material.userData.isLight ? 0.24 : 1;
      light.material.emissiveIntensity = (1.7 + Math.sin(time * 2) * 0.45) * glowScale;
      blocks.forEach((block, index) => {
        block.position.y = 0.58 + Math.sin(time * 1.2 + index * 0.8) * 0.06;
        block.rotation.y = time * 0.25 + index;
      });
      const gateOpen = (Math.sin(time * 0.7) + 1) * 0.12;
      gateLeft.position.x = -0.12 - gateOpen;
      gateRight.position.x = 0.12 + gateOpen;
      budgetRing.rotation.z = -time * 0.16;
    },
  };
}

const builders = {
  augmented,
  workflow,
  'agent-loop': agentLoop,
  'plan-execute': planExecute,
  evaluator,
  orchestrator,
  persistent,
};

export function buildParadigmModel(id, color) {
  return builders[id](color);
}
