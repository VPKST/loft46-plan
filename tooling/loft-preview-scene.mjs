import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const width = 300, height = 220;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(width * 2, height * 2);
renderer.setClearColor(0xf4f3ec);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
const interior = new RoomEnvironment();
const lighting = pmrem.fromScene(interior, .035);
scene.environment = lighting.texture;
scene.environmentIntensity = .75;
interior.dispose();
pmrem.dispose();
scene.add(new THREE.HemisphereLight(0xfffcf4, 0x918575, 1.28));
const sun = new THREE.DirectionalLight(0xfff3dc, 2.45);
sun.position.set(-2.2, 4.5, -3.1);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: .1, far: 12 });
sun.shadow.bias = -.0004;
sun.shadow.normalBias = .008;
scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: .14 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 30);
const loader = new GLTFLoader();
const canvas = document.createElement('canvas');
canvas.width = width;
canvas.height = height;
const context = canvas.getContext('2d');
const view = new THREE.Vector3(-1.12, .76, -1.72).normalize();

window.renderLoftPiece = async id => {
  const { scene: item } = await loader.loadAsync('/model/' + id);
  const bounds = new THREE.Box3().setFromObject(item);
  const dimensions = bounds.getSize(new THREE.Vector3());
  const scale = 1.6 / Math.max(dimensions.x, dimensions.y, dimensions.z);
  item.scale.multiplyScalar(scale);
  item.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(item);
  bounds.setFromObject(item);
  const centre = bounds.getCenter(new THREE.Vector3());
  const direction = view.clone();
  if (dimensions.y < Math.min(dimensions.x, dimensions.z) / 4) direction.set(-.7, 1.65, -1.82).normalize();
  camera.position.copy(centre).addScaledVector(direction, 5);
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  const projected = new THREE.Box3();
  for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) {
    for (const z of [bounds.min.z, bounds.max.z]) projected.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse));
  }
  const span = projected.getSize(new THREE.Vector3());
  const halfY = Math.max(span.y, span.x * height / width) * .548;
  camera.left = -halfY * width / height;
  camera.right = -camera.left;
  camera.top = halfY;
  camera.bottom = -halfY;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  context.drawImage(renderer.domElement, 0, 0, width, height);
  item.removeFromParent();
  item.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    for (const material of [].concat(o.material)) {
      material.map?.dispose();
      material.dispose();
    }
  });
  return canvas.toDataURL('image/webp', .88);
};
