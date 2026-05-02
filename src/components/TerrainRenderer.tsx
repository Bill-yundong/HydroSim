import { createEffect, onCleanup } from 'solid-js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TerrainPoint } from '../types';

interface TerrainRendererProps {
  waterLevel: number;
  onStressUpdate: (stress: number) => void;
}

export default function TerrainRenderer(props: TerrainRendererProps) {
  let containerRef: HTMLDivElement | undefined;
  let scene: THREE.Scene;
  let camera: THREE.PerspectiveCamera;
  let renderer: THREE.WebGLRenderer;
  let controls: OrbitControls;
  let terrain: THREE.Mesh;
  let water: THREE.Mesh;
  let dam: THREE.Mesh;
  let waterLevelIndicator: THREE.Mesh;
  let animationId: number;
  let currentWaterLevel = 60;

  const generateTerrain = (width: number, height: number, segments: number): THREE.PlaneGeometry => {
    const geometry = new THREE.PlaneGeometry(width, height, segments, segments);
    const positions = geometry.attributes.position;
    
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      
      let z = 0;
      z += Math.sin(x * 0.3) * 10 + Math.cos(y * 0.3) * 10;
      z += Math.sin(x * 0.1) * 20 + Math.cos(y * 0.1) * 20;
      z += (Math.random() - 0.5) * 2;
      
      z = Math.max(z, -10);
      
      positions.setZ(i, z);
    }
    
    geometry.computeVertexNormals();
    return geometry;
  };

  const getStressColor = (stress: number) => {
    if (stress < 30) return 0x22c55e;
    if (stress < 60) return 0xeab308;
    if (stress < 80) return 0xf97316;
    return 0xef4444;
  };

  const init = () => {
    if (!containerRef) return;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 50, 150);

    const aspect = containerRef.clientWidth / containerRef.clientHeight;
    camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
    camera.position.set(50, 40, 50);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.clientWidth, containerRef.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.appendChild(renderer.domElement);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.1;

    const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(50, 100, 50);
    scene.add(directionalLight);

    const pointLight = new THREE.PointLight(0x38bdf8, 0.5, 100);
    pointLight.position.set(0, 50, 0);
    scene.add(pointLight);

    const terrainGeometry = generateTerrain(100, 100, 100);
    const terrainMaterial = new THREE.MeshStandardMaterial({
      color: 0x2d5016,
      flatShading: false,
      roughness: 0.8,
      metalness: 0.2,
      vertexColors: true
    });

    const colors = [];
    const positions = terrainGeometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const z = positions.getZ(i);
      let color;
      if (z < -5) {
        color = new THREE.Color(0x1e3a5f);
      } else if (z < 5) {
        color = new THREE.Color(0x2d5016);
      } else if (z < 15) {
        color = new THREE.Color(0x4a7c23);
      } else {
        color = new THREE.Color(0x8b7355);
      }
      colors.push(color.r, color.g, color.b);
    }
    terrainGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
    terrain.rotation.x = -Math.PI / 2;
    scene.add(terrain);

    const waterGeometry = new THREE.PlaneGeometry(100, 100, 100, 100);
    const waterMaterial = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.8,
      roughness: 0.05,
      metalness: 0.4,
      side: THREE.DoubleSide
    });
    water = new THREE.Mesh(waterGeometry, waterMaterial);
    water.rotation.x = -Math.PI / 2;
    water.position.y = props.waterLevel;
    scene.add(water);

    const damGeometry = new THREE.BoxGeometry(30, 25, 8);
    const damMaterial = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.7,
      metalness: 0.1
    });
    dam = new THREE.Mesh(damGeometry, damMaterial);
    dam.position.set(0, 12.5, -40);
    scene.add(dam);

    const indicatorGeometry = new THREE.BoxGeometry(4, 2, 2);
    const indicatorMaterial = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.3
    });
    waterLevelIndicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
    waterLevelIndicator.position.set(-40, props.waterLevel + 1, 0);
    scene.add(waterLevelIndicator);

    const gridHelper = new THREE.GridHelper(100, 20, 0x334155, 0x1e293b);
    scene.add(gridHelper);

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      controls.update();

      currentWaterLevel += (props.waterLevel - currentWaterLevel) * 0.1;
      water.position.y = currentWaterLevel;
      waterLevelIndicator.position.y = currentWaterLevel + 1;

      const time = Date.now() * 0.001;
      const waterPositions = water.geometry.attributes.position;
      for (let i = 0; i < waterPositions.count; i++) {
        const x = waterPositions.getX(i);
        const y = waterPositions.getY(i);
        const z = Math.sin(x * 0.1 + time) * 0.5 + Math.cos(y * 0.1 + time) * 0.5;
        waterPositions.setZ(i, z);
      }
      waterPositions.needsUpdate = true;

      const stress = Math.min(currentWaterLevel * 0.8, 100);
      props.onStressUpdate(stress);

      const stressColor = getStressColor(stress);
      (dam.material as THREE.MeshStandardMaterial).color.setHex(stressColor);
      (waterLevelIndicator.material as THREE.MeshStandardMaterial).color.setHex(stressColor);
      (waterLevelIndicator.material as THREE.MeshStandardMaterial).emissive.setHex(stressColor);

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef) return;
      const aspect = containerRef.clientWidth / containerRef.clientHeight;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(containerRef.clientWidth, containerRef.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    onCleanup(() => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
      renderer.dispose();
    });
  };

  createEffect(() => {
    if (!scene) {
      init();
    }
  });

  return <div ref={containerRef} class="canvas-container" />;
}
