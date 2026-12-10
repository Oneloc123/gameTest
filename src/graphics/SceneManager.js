import * as THREE from 'three';
import { createCellMarker } from './Models.js';

// Renderer, camera, ánh sáng, nền đất, chọn ô bằng chuột.
export class SceneManager {
  constructor(container, grid) {
    this.grid = grid;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b2430);
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    const s = Math.max(grid.cols, grid.rows) * grid.tile / 2; // camera tự lùi theo cỡ bản đồ
    this.camera.position.set(0, s * 2.2, s * 1.45);
    this.camera.lookAt(0, 0, s * 0.08);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.1);
    sun.position.set(s * 0.7, s * 1.7, s * 0.5); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -s * 1.7, right: s * 1.7, top: s * 1.7, bottom: -s * 1.7 });
    sun.shadow.camera.updateProjectionMatrix();
    this.scene.add(sun);

    this.buildGround();
    this.marker = createCellMarker();
    this.scene.add(this.marker);
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    addEventListener('resize', () => this.resize());
    this.resize();
  }

  buildGround() {
    const { cols, rows, tile } = this.grid;
    const geo = new THREE.BoxGeometry(tile * 0.96, 0.4, tile * 0.96);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const onPath = this.grid.pathCells.has(this.grid.key(c, r));
      const color = onPath ? 0xb89b6a : ((c + r) % 2 ? 0x4c8c4a : 0x538f50);
      const t = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color }));
      t.position.copy(this.grid.toWorld(c, r)); t.position.y = -0.2;
      t.receiveShadow = true;
      this.scene.add(t);
    }
  }

  // Trả về [cột, hàng] của ô dưới con trỏ, hoặc null
  pickCell(x, y) {
    const ndc = new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const p = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.plane, p)) return null;
    const [c, r] = this.grid.toCell(p);
    return this.grid.inBounds(c, r) ? [c, r] : null;
  }

  add(o) { this.scene.add(o); }
  remove(o) { this.scene.remove(o); }
  resize() {
    this.renderer.setSize(innerWidth, innerHeight);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }
  render() { this.renderer.render(this.scene, this.camera); }
}
