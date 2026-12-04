import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function softbox(width, height, color, intensity, position) {
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(intensity),
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.copy(position);
  mesh.lookAt(0, 0, 0);
  return mesh;
}

function disposeScene(scene) {
  scene.traverse((object) => {
    object.geometry?.dispose?.();
    if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
    else object.material?.dispose?.();
  });
}

// Dark gallery studio: a few crisp softboxes so brushed metal picks up real highlights.
export function createDarkStudioEnvironment(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#141b22');

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(42, 32, 16),
    new THREE.MeshBasicMaterial({ color: '#0b1219', side: THREE.BackSide }),
  );
  scene.add(dome);
  scene.add(softbox(16, 10, '#e6f4ff', 7.5, new THREE.Vector3(13, 17, 11)));
  scene.add(softbox(9, 14, '#5aa2ff', 2.6, new THREE.Vector3(-19, 7, 5)));
  scene.add(softbox(18, 6, '#ffc27a', 3.4, new THREE.Vector3(-5, 9, -19)));
  scene.add(softbox(26, 3, '#ffffff', 4.2, new THREE.Vector3(0, 24, -2)));

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(34, 48),
    new THREE.MeshBasicMaterial({ color: '#1d2730' }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -5;
  scene.add(floor);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(scene, 0.03).texture;
  pmrem.dispose();
  disposeScene(scene);
  return texture;
}

export function createLightStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const texture = pmrem.fromScene(room, 0.04).texture;
  pmrem.dispose();
  disposeScene(room);
  return texture;
}
