import * as THREE from 'three';

// Mọi hình dạng 3D nằm ở đây. Sau này thay bằng GLTF/animation chỉ cần sửa file này.
const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });

export function createTowerMesh(def) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1, 12), mat(0x8a8f98));
  base.position.y = 0.5;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 1.1), mat(def.color));
  head.position.y = 1.25;
  g.add(base, head);
  g.userData.head = head; // để tháp xoay về phía mục tiêu
  g.traverse(o => { o.castShadow = true; });
  return g;
}

export function createEnemyMesh(def) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(def.size, 14, 12), mat(def.color));
  m.castShadow = true;
  return m;
}

export function createProjectileMesh(def) {
  return new THREE.Mesh(new THREE.SphereGeometry(def.splash ? 0.3 : 0.15, 8, 8), mat(def.color));
}

export function createHpBar() {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.12), new THREE.MeshBasicMaterial({ color: 0x300000 }));
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.12), new THREE.MeshBasicMaterial({ color: 0x40ff60 }));
  fg.position.z = 0.01;
  g.add(bg, fg); g.userData.fg = fg;
  return g;
}

export function createCellMarker() {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 1.9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }));
  m.position.y = 0.06; m.visible = false;
  return m;
}
