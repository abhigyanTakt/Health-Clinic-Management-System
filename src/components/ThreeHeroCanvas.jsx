import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const ThreeHeroCanvas = () => {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.z = 8;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Group for all floating objects to respond to mouse tilt
    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    // 1. Central 3D Medical Cross / Core
    const crossMaterial = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9, // Electric Cyan
      roughness: 0.2,
      metalness: 0.8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.3,
    });

    const vBarGeom = new THREE.BoxGeometry(0.7, 2.2, 0.5);
    const hBarGeom = new THREE.BoxGeometry(2.2, 0.7, 0.5);
    const vBar = new THREE.Mesh(vBarGeom, crossMaterial);
    const hBar = new THREE.Mesh(hBarGeom, crossMaterial);
    
    const crossGroup = new THREE.Group();
    crossGroup.add(vBar);
    crossGroup.add(hBar);
    mainGroup.add(crossGroup);

    // 2. Floating Medical Capsules (Pills)
    const capsuleGeom = new THREE.CapsuleGeometry(0.28, 0.7, 16, 32);
    
    const capsuleMat1 = new THREE.MeshStandardMaterial({
      color: 0x10b981, // Emerald Green
      roughness: 0.15,
      metalness: 0.6,
      emissive: 0x059669,
      emissiveIntensity: 0.25,
    });

    const capsuleMat2 = new THREE.MeshStandardMaterial({
      color: 0x6366f1, // Indigo
      roughness: 0.2,
      metalness: 0.7,
      emissive: 0x4f46e5,
      emissiveIntensity: 0.2,
    });

    const capsules = [];
    const capsuleCoords = [
      { pos: [-2.5, 1.2, 0.5], rot: [0.4, 0.6, 0.2], mat: capsuleMat1, speed: 0.015 },
      { pos: [2.7, -1.0, -0.4], rot: [-0.5, 0.3, -0.4], mat: capsuleMat2, speed: -0.012 },
      { pos: [-1.8, -1.6, 1.0], rot: [0.2, -0.5, 0.8], mat: capsuleMat2, speed: 0.018 },
      { pos: [2.1, 1.8, -0.8], rot: [-0.3, 0.8, -0.2], mat: capsuleMat1, speed: -0.014 },
    ];

    capsuleCoords.forEach((c) => {
      const mesh = new THREE.Mesh(capsuleGeom, c.mat);
      mesh.position.set(...c.pos);
      mesh.rotation.set(...c.rot);
      mesh.userData = { initialY: c.pos[1], speed: c.speed, angle: Math.random() * Math.PI * 2 };
      mainGroup.add(mesh);
      capsules.push(mesh);
    });

    // 3. Floating DNA / Particle Field
    const particleCount = 70;
    const particleGeom = new THREE.SphereGeometry(0.045, 12, 12);
    const particleMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.7,
    });

    const particles = [];
    for (let i = 0; i < particleCount; i++) {
      const p = new THREE.Mesh(particleGeom, particleMat);
      const radius = 3.5 + Math.random() * 2.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;

      p.position.x = radius * Math.cos(theta) * Math.cos(phi);
      p.position.y = radius * Math.sin(phi);
      p.position.z = radius * Math.sin(theta) * Math.cos(phi);

      p.userData = {
        speed: (Math.random() - 0.5) * 0.01,
        orbitRadius: radius,
        theta,
        phi,
      };
      mainGroup.add(p);
      particles.push(p);
    }

    // 4. Subtle Ambient Rings (Orbital Rings)
    const ringGeom = new THREE.TorusGeometry(2.3, 0.02, 16, 100);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.35,
    });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.rotation.x = Math.PI / 3;
    mainGroup.add(ring);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0x38bdf8, 3, 20);
    pointLight1.position.set(5, 5, 5);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x10b981, 2, 20);
    pointLight2.position.set(-5, -4, 3);
    scene.add(pointLight2);

    // Mouse Move Interaction
    let mouseX = 0;
    let mouseY = 0;
    let targetRotationX = 0;
    let targetRotationY = 0;

    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouseX = x;
      mouseY = y;
    };

    container.addEventListener('mousemove', handleMouseMove);

    // Animation Loop
    let animationFrameId;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Smooth mouse follow
      targetRotationY += (mouseX * 0.35 - targetRotationY) * 0.05;
      targetRotationX += (-mouseY * 0.25 - targetRotationX) * 0.05;

      mainGroup.rotation.y = targetRotationY + elapsedTime * 0.12;
      mainGroup.rotation.x = targetRotationX;

      // Pulse central medical cross
      crossGroup.rotation.y = Math.sin(elapsedTime * 0.5) * 0.15;
      crossGroup.position.y = Math.sin(elapsedTime * 1.5) * 0.12;

      // Orbit and float capsules
      capsules.forEach((cap) => {
        cap.rotation.x += 0.01;
        cap.rotation.y += 0.015;
        cap.position.y = cap.userData.initialY + Math.sin(elapsedTime * 2 + cap.userData.angle) * 0.25;
      });

      // Orbit particles
      particles.forEach((p) => {
        p.userData.theta += 0.003;
        p.position.x = p.userData.orbitRadius * Math.cos(p.userData.theta) * Math.cos(p.userData.phi);
        p.position.z = p.userData.orbitRadius * Math.sin(p.userData.theta) * Math.cos(p.userData.phi);
      });

      ring.rotation.z += 0.005;

      renderer.render(scene, camera);
    };

    animate();

    // Resize Handler
    const handleResize = () => {
      if (!container) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('mousemove', handleMouseMove);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-[320px] md:h-[400px] flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900/90 via-sky-950/40 to-slate-900/90 border border-sky-500/20 shadow-2xl backdrop-blur-xl">
      {/* Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* Floating Badges */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-sky-500/30 text-xs text-sky-300 shadow-lg">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span className="font-semibold tracking-wide">3D Interactive Engine Active</span>
      </div>

      <div className="absolute bottom-4 right-4 z-10 hidden sm:flex items-center gap-2 text-[11px] text-slate-400 bg-slate-900/70 backdrop-blur-md px-3 py-1 rounded-full border border-slate-700/50">
        <span>Real-Time Clinical Telemetry</span>
      </div>
    </div>
  );
};
