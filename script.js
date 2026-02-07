import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// Global variables
let scene, camera, renderer, composer;
let character, ground;
let scrollProgress = 0;
let targetScroll = 0;
let currentZone = 0;
let config = null;
let isDragging = false;
let previousMouseX = 0;
let cameraAngle = 0;
let targetCameraAngle = 0;

// Constants
const PATH_LENGTH = 300;
const CAMERA_DISTANCE = 15;
const CAMERA_HEIGHT = 6;
const CAMERA_SMOOTHNESS = 0.05;
const LOOK_AHEAD = 8;

// Zone boundaries
const ZONES = [
    { name: 'INTRO', subtitle: 'Welcome', start: 0, end: -25 },
    { name: 'ABOUT', subtitle: 'Who I Am', start: -25, end: -65 },
    { name: 'EXPERIENCE', subtitle: 'My Journey', start: -65, end: -115 },
    { name: 'PROJECTS', subtitle: 'What I Built', start: -115, end: -175 },
    { name: 'SKILLS', subtitle: 'My Arsenal', start: -175, end: -225 },
    { name: 'EDUCATION', subtitle: 'Learning Path', start: -225, end: -265 },
    { name: 'CONTACT', subtitle: 'Get In Touch', start: -265, end: -300 }
];

// Path function
function getPathX(z) {
    return Math.sin(z * 0.05) * 12 + Math.sin(z * 0.02) * 5;
}

// Create anime-style material
function createAnimeMaterial(color, shading = 3) {
    const gradientMap = generateGradientMap(shading);
    return new THREE.MeshToonMaterial({
        color: color,
        gradientMap: gradientMap
    });
}

// Generate gradient map for toon shading
function generateGradientMap(steps) {
    const canvas = document.createElement('canvas');
    canvas.width = steps;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    
    for (let i = 0; i < steps; i++) {
        const gray = Math.floor((i / steps) * 255);
        ctx.fillStyle = `rgb(${gray}, ${gray}, ${gray})`;
        ctx.fillRect(i, 0, 1, 1);
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.NearestFilter;
    texture.magFilter = THREE.NearestFilter;
    return texture;
}

// Add black outline to mesh
function addOutline(mesh, thickness = 0.02) {
    const outlineMaterial = new THREE.MeshBasicMaterial({
        color: 0x000000,
        side: THREE.BackSide
    });
    
    const outlineMesh = mesh.clone();
    outlineMesh.material = outlineMaterial;
    outlineMesh.scale.multiplyScalar(1 + thickness);
    
    mesh.add(outlineMesh);
}

// Initialize Three.js scene
function initScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f0c29);
    scene.fog = new THREE.FogExp2(0x1a1a2e, 0.008);
    
    // Camera
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, CAMERA_HEIGHT, CAMERA_DISTANCE);
    
    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    document.getElementById('canvas-container').appendChild(renderer.domElement);
    
    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    scene.add(directionalLight);
    
    const backLight = new THREE.DirectionalLight(0x00cec9, 0.3);
    backLight.position.set(-10, 10, -10);
    scene.add(backLight);
    
    // Post-processing
    composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    
    const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        1.2, // strength
        0.5, // radius
        0.2  // threshold
    );
    composer.addPass(bloomPass);
}

// Create character
function createCharacter() {
    const charGroup = new THREE.Group();
    charGroup.scale.set(1.5, 1.5, 1.5);
    
    // Body (coral suit)
    const bodyGeometry = new THREE.BoxGeometry(0.8, 1.2, 0.5);
    const bodyMaterial = createAnimeMaterial(0xff7675);
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.6;
    addOutline(body, 0.02);
    charGroup.add(body);
    
    // Head (light skin)
    const headGeometry = new THREE.SphereGeometry(0.4, 16, 16);
    const headMaterial = createAnimeMaterial(0xffdcb6);
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.5;
    addOutline(head, 0.02);
    charGroup.add(head);
    
    // Legs (dark pants)
    const legGeometry = new THREE.BoxGeometry(0.3, 0.8, 0.3);
    const legMaterial = createAnimeMaterial(0x2d3436);
    
    const leftLeg = new THREE.Mesh(legGeometry, legMaterial);
    leftLeg.position.set(-0.2, -0.4, 0);
    addOutline(leftLeg, 0.02);
    charGroup.add(leftLeg);
    
    const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
    rightLeg.position.set(0.2, -0.4, 0);
    addOutline(rightLeg, 0.02);
    charGroup.add(rightLeg);
    
    // Backpack (yellow)
    const backpackGeometry = new THREE.BoxGeometry(0.6, 0.7, 0.3);
    const backpackMaterial = createAnimeMaterial(0xfdcb6e);
    const backpack = new THREE.Mesh(backpackGeometry, backpackMaterial);
    backpack.position.set(0, 0.7, -0.4);
    addOutline(backpack, 0.02);
    charGroup.add(backpack);
    
    // Arms
    const armGeometry = new THREE.BoxGeometry(0.2, 0.8, 0.2);
    const armMaterial = createAnimeMaterial(0xff7675);
    
    const leftArm = new THREE.Mesh(armGeometry, armMaterial);
    leftArm.position.set(-0.5, 0.6, 0);
    addOutline(leftArm, 0.02);
    charGroup.add(leftArm);
    
    const rightArm = new THREE.Mesh(armGeometry, armMaterial);
    rightArm.position.set(0.5, 0.6, 0);
    addOutline(rightArm, 0.02);
    charGroup.add(rightArm);
    
    // Store limbs for animation
    charGroup.userData.leftLeg = leftLeg;
    charGroup.userData.rightLeg = rightLeg;
    charGroup.userData.leftArm = leftArm;
    charGroup.userData.rightArm = rightArm;
    
    // Start position with spin descent
    charGroup.position.set(0, 50, 0);
    charGroup.userData.spinning = true;
    charGroup.userData.spinSpeed = 0.2;
    
    scene.add(charGroup);
    return charGroup;
}

// Create ground with curve
function createGround() {
    const groundGroup = new THREE.Group();
    
    for (let z = 0; z >= -PATH_LENGTH; z -= 5) {
        const x = getPathX(z);
        const geometry = new THREE.PlaneGeometry(30, 5);
        const material = createAnimeMaterial(0x2d3436);
        const segment = new THREE.Mesh(geometry, material);
        
        segment.rotation.x = -Math.PI / 2;
        segment.position.set(x, 0, z);
        addOutline(segment, 0.03);
        groundGroup.add(segment);
    }
    
    scene.add(groundGroup);
    return groundGroup;
}

// Create zone 1: Intro platform
function createZone1() {
    const group = new THREE.Group();
    
    // Platform
    const platformGeometry = new THREE.CylinderGeometry(8, 8, 0.5, 32);
    const platformMaterial = createAnimeMaterial(0x6c5ce7);
    const platform = new THREE.Mesh(platformGeometry, platformMaterial);
    platform.position.set(0, -0.25, -10);
    addOutline(platform, 0.03);
    group.add(platform);
    
    // Cyan ring
    const ringGeometry = new THREE.TorusGeometry(5, 0.3, 16, 100);
    const ringMaterial = createAnimeMaterial(0x00cec9);
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.position.set(0, 2, -10);
    ring.rotation.x = Math.PI / 2;
    addOutline(ring, 0.02);
    ring.userData.animate = true;
    group.add(ring);
    
    scene.add(group);
    return group;
}

// Create zone 2: About - Trees and orbs
function createZone2() {
    const group = new THREE.Group();
    
    // Trees
    for (let i = 0; i < 12; i++) {
        const z = -25 - Math.random() * 40;
        const x = getPathX(z) + (Math.random() - 0.5) * 20;
        
        // Trunk
        const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.4, 3, 8);
        const trunkMaterial = createAnimeMaterial(0x6d4c41);
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.set(x, 1.5, z);
        addOutline(trunk, 0.02);
        group.add(trunk);
        
        // Foliage
        const foliageGeometry = new THREE.ConeGeometry(1.5, 3, 8);
        const foliageMaterial = createAnimeMaterial(0x00b894);
        const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
        foliage.position.set(x, 4.5, z);
        addOutline(foliage, 0.02);
        group.add(foliage);
    }
    
    // Green orbs
    for (let i = 0; i < 25; i++) {
        const z = -25 - Math.random() * 40;
        const x = getPathX(z) + (Math.random() - 0.5) * 25;
        const y = 0.5 + Math.random() * 3;
        
        const orbGeometry = new THREE.SphereGeometry(0.3, 16, 16);
        const orbMaterial = createAnimeMaterial(0x55efc4);
        const orb = new THREE.Mesh(orbGeometry, orbMaterial);
        orb.position.set(x, y, z);
        addOutline(orb, 0.02);
        orb.userData.floatOffset = Math.random() * Math.PI * 2;
        orb.userData.floatSpeed = 0.5 + Math.random() * 0.5;
        group.add(orb);
    }
    
    scene.add(group);
    return group;
}

// Create zone 3: Experience - Buildings
function createZone3() {
    const group = new THREE.Group();
    
    for (let i = 0; i < 20; i++) {
        const z = -65 - Math.random() * 50;
        const pathX = getPathX(z);
        const side = Math.random() > 0.5 ? 1 : -1;
        const x = pathX + side * (8 + Math.random() * 7);
        
        const height = 3 + Math.random() * 8;
        const buildingGeometry = new THREE.BoxGeometry(2, height, 2);
        const buildingMaterial = createAnimeMaterial(0x7f8c8d);
        const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
        building.position.set(x, height / 2, z);
        building.scale.set(1.5, 1.5, 1.5);
        addOutline(building, 0.03);
        group.add(building);
        
        // Windows
        for (let j = 0; j < 4; j++) {
            const windowGeometry = new THREE.BoxGeometry(0.3, 0.3, 0.1);
            const windowMaterial = new THREE.MeshBasicMaterial({ color: 0xfdcb6e });
            const window1 = new THREE.Mesh(windowGeometry, windowMaterial);
            window1.position.set(0.5, 1 + j * 1.5, 1.05);
            building.add(window1);
            
            const window2 = new THREE.Mesh(windowGeometry, windowMaterial);
            window2.position.set(-0.5, 1 + j * 1.5, 1.05);
            building.add(window2);
        }
    }
    
    scene.add(group);
    return group;
}

// Create zone 4: Projects - Tech pillars
function createZone4() {
    const group = new THREE.Group();
    
    // Holographic floor
    const floorGeometry = new THREE.PlaneGeometry(40, 60);
    const floorMaterial = new THREE.MeshBasicMaterial({
        color: 0x00cec9,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(getPathX(-145), 0.1, -145);
    group.add(floor);
    
    // Tech pillars
    for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const radius = 8;
        const x = getPathX(-145) + Math.cos(angle) * radius;
        const z = -145 + Math.sin(angle) * radius;
        
        const pillarGeometry = new THREE.CylinderGeometry(0.5, 0.5, 6, 6);
        const pillarMaterial = createAnimeMaterial(0x00cec9);
        const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
        pillar.position.set(x, 3, z);
        addOutline(pillar, 0.02);
        pillar.userData.rotateSpeed = 0.02;
        group.add(pillar);
        
        // Top sphere
        const sphereGeometry = new THREE.SphereGeometry(0.8, 16, 16);
        const sphereMaterial = new THREE.MeshBasicMaterial({ color: 0xfdcb6e });
        const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        sphere.position.set(x, 6.5, z);
        group.add(sphere);
    }
    
    scene.add(group);
    return group;
}

// Create zone 5: Skills - Wireframe core with orbs
function createZone5() {
    const group = new THREE.Group();
    
    // Central wireframe core
    const coreGeometry = new THREE.IcosahedronGeometry(3, 0);
    const coreMaterial = new THREE.MeshBasicMaterial({
        color: 0xfd79a8,
        wireframe: true
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    core.position.set(getPathX(-200), 4, -200);
    core.userData.rotateSpeed = 0.01;
    group.add(core);
    
    // Orbiting orbs
    for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        const radius = 6;
        const x = getPathX(-200) + Math.cos(angle) * radius;
        const z = -200 + Math.sin(angle) * radius;
        
        const orbGeometry = new THREE.SphereGeometry(0.4, 16, 16);
        const orbMaterial = createAnimeMaterial(0xfd79a8);
        const orb = new THREE.Mesh(orbGeometry, orbMaterial);
        orb.position.set(x, 4, z);
        addOutline(orb, 0.02);
        orb.userData.orbitAngle = angle;
        orb.userData.orbitSpeed = 0.02;
        orb.userData.orbitRadius = radius;
        orb.userData.centerX = getPathX(-200);
        orb.userData.centerZ = -200;
        group.add(orb);
    }
    
    scene.add(group);
    return group;
}

// Create zone 6: Education - Gold monument
function createZone6() {
    const group = new THREE.Group();
    
    // Central monument
    const monumentGeometry = new THREE.BoxGeometry(4, 8, 4);
    const monumentMaterial = createAnimeMaterial(0xfdcb6e);
    const monument = new THREE.Mesh(monumentGeometry, monumentMaterial);
    monument.position.set(getPathX(-245), 4, -245);
    addOutline(monument, 0.03);
    group.add(monument);
    
    // Columns around
    const columnPositions = [
        { x: -6, z: -6 },
        { x: 6, z: -6 },
        { x: -6, z: 6 },
        { x: 6, z: 6 }
    ];
    
    columnPositions.forEach(pos => {
        const columnGeometry = new THREE.CylinderGeometry(0.5, 0.6, 5, 8);
        const columnMaterial = createAnimeMaterial(0xffeaa7);
        const column = new THREE.Mesh(columnGeometry, columnMaterial);
        column.position.set(getPathX(-245) + pos.x, 2.5, -245 + pos.z);
        addOutline(column, 0.02);
        group.add(column);
    });
    
    scene.add(group);
    return group;
}

// Create zone 7: Contact - Portal
function createZone7() {
    const group = new THREE.Group();
    
    // Portal ring
    const portalGeometry = new THREE.TorusGeometry(4, 0.5, 16, 100);
    const portalMaterial = new THREE.MeshBasicMaterial({
        color: 0x0984e3,
        transparent: true,
        opacity: 0.7
    });
    const portal = new THREE.Mesh(portalGeometry, portalMaterial);
    portal.position.set(getPathX(-282), 4, -282);
    portal.rotation.x = Math.PI / 2;
    portal.userData.rotateSpeed = 0.03;
    group.add(portal);
    
    // Portal particles
    for (let i = 0; i < 50; i++) {
        const particleGeometry = new THREE.SphereGeometry(0.1, 8, 8);
        const particleMaterial = new THREE.MeshBasicMaterial({ color: 0x74b9ff });
        const particle = new THREE.Mesh(particleGeometry, particleMaterial);
        
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 4;
        particle.position.set(
            getPathX(-282) + Math.cos(angle) * radius,
            4 + (Math.random() - 0.5) * 3,
            -282 + Math.sin(angle) * radius
        );
        particle.userData.spiralAngle = angle;
        particle.userData.spiralRadius = radius;
        particle.userData.spiralSpeed = 0.02 + Math.random() * 0.02;
        group.add(particle);
    }
    
    scene.add(group);
    return group;
}

// Create atmospheric particles
function createParticles() {
    const particleGroup = new THREE.Group();
    
    // Dust particles
    const dustGeometry = new THREE.BufferGeometry();
    const dustPositions = [];
    for (let i = 0; i < 1000; i++) {
        dustPositions.push(
            (Math.random() - 0.5) * 100,
            Math.random() * 50,
            -Math.random() * PATH_LENGTH
        );
    }
    dustGeometry.setAttribute('position', new THREE.Float32BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.1,
        transparent: true,
        opacity: 0.6
    });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    particleGroup.add(dust);
    
    // Cyan streamers
    for (let i = 0; i < 600; i++) {
        const geometry = new THREE.CylinderGeometry(0.05, 0.05, 2, 8);
        const material = new THREE.MeshBasicMaterial({
            color: 0x00cec9,
            transparent: true,
            opacity: 0.4
        });
        const streamer = new THREE.Mesh(geometry, material);
        streamer.position.set(
            (Math.random() - 0.5) * 80,
            Math.random() * 60 + 20,
            -Math.random() * PATH_LENGTH
        );
        streamer.userData.fallSpeed = 0.05 + Math.random() * 0.1;
        particleGroup.add(streamer);
    }
    
    // Stars
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = [];
    for (let i = 0; i < 2000; i++) {
        starPositions.push(
            (Math.random() - 0.5) * 200,
            Math.random() * 100 + 30,
            -Math.random() * PATH_LENGTH
        );
    }
    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    const starMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.2,
        transparent: true,
        opacity: 0.8
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    particleGroup.add(stars);
    
    scene.add(particleGroup);
    return particleGroup;
}

// Load configuration
async function loadConfig() {
    try {
        const response = await fetch('config.json');
        config = await response.json();
        populateUI();
    } catch (error) {
        console.error('Error loading config:', error);
    }
}

// Populate UI with config data
function populateUI() {
    if (!config) return;
    
    // Intro name
    document.getElementById('intro-name').textContent = config.personal.name;
    
    // About panel
    const aboutContent = document.getElementById('about-content');
    let aboutHTML = '';
    config.personal.bio.forEach(text => {
        aboutHTML += `<p class="bio-text">${text}</p>`;
    });
    aboutHTML += '<div class="stats-grid">';
    config.personal.stats.forEach(stat => {
        aboutHTML += `
            <div class="stat-card">
                <div class="stat-value">${stat.value}</div>
                <div class="stat-label">${stat.label}</div>
            </div>
        `;
    });
    aboutHTML += '</div>';
    aboutContent.innerHTML = aboutHTML;
    
    // Experience panel
    const expContent = document.getElementById('experience-content');
    let expHTML = '';
    config.experience.forEach(exp => {
        expHTML += `
            <div class="experience-item">
                <div class="exp-title">${exp.title}</div>
                <div class="exp-company">${exp.company}</div>
                <div class="exp-period">${exp.period}</div>
                <div class="exp-description">${exp.description}</div>
            </div>
        `;
    });
    expContent.innerHTML = expHTML;
    
    // Projects panel
    const projContent = document.getElementById('projects-content');
    let projHTML = '<div class="projects-grid">';
    config.projects.forEach(proj => {
        projHTML += `
            <div class="project-card">
                <div class="project-header">
                    <div class="project-emoji">${proj.emoji}</div>
                    <div class="project-name">${proj.name}</div>
                </div>
                <div class="project-description">${proj.description}</div>
                <div class="project-tags">
                    ${proj.tags.map(tag => `<span class="project-tag">${tag}</span>`).join('')}
                </div>
            </div>
        `;
    });
    projHTML += '</div>';
    projContent.innerHTML = projHTML;
    
    // Skills panel
    const skillsContent = document.getElementById('skills-content');
    let skillsHTML = '';
    config.skills.forEach(category => {
        skillsHTML += `
            <div class="skill-category">
                <div class="category-title">${category.category}</div>
                ${category.items.map(skill => `
                    <div class="skill-item">
                        <div class="skill-header">
                            <span class="skill-name">${skill.name}</span>
                            <span class="skill-level">${skill.level}%</span>
                        </div>
                        <div class="skill-bar">
                            <div class="skill-fill" style="width: ${skill.level}%"></div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    });
    skillsContent.innerHTML = skillsHTML;
    
    // Education panel
    const eduContent = document.getElementById('education-content');
    let eduHTML = '';
    config.education.forEach(edu => {
        eduHTML += `
            <div class="education-item">
                <div class="edu-icon">${edu.icon}</div>
                <div class="edu-degree">${edu.degree}</div>
                <div class="edu-institution">${edu.institution}</div>
                <div class="edu-period">${edu.period}</div>
                <div class="edu-description">${edu.description}</div>
            </div>
        `;
    });
    
    if (config.certifications && config.certifications.length > 0) {
        eduHTML += '<div class="certifications"><div class="cert-title">Certifications</div>';
        config.certifications.forEach(cert => {
            eduHTML += `<div class="cert-item">${cert}</div>`;
        });
        eduHTML += '</div>';
    }
    eduContent.innerHTML = eduHTML;
    
    // Contact panel
    const contactContent = document.getElementById('contact-content');
    let contactHTML = `
        <div class="contact-greeting">${config.contact.greeting}</div>
        <div class="contact-message">${config.contact.message}</div>
        <div class="contact-links">
    `;
    config.contact.links.forEach(link => {
        contactHTML += `
            <a href="${link.url}" class="contact-link" target="_blank">
                <span class="contact-icon">${link.icon}</span>
                <span class="contact-text">${link.text}</span>
            </a>
        `;
    });
    contactHTML += '</div>';
    contactContent.innerHTML = contactHTML;
}

// Update zone indicator
function updateZoneIndicator(zoneIndex) {
    const indicator = document.getElementById('zone-indicator');
    const zone = ZONES[zoneIndex];
    indicator.querySelector('.zone-name').textContent = zone.name;
    indicator.querySelector('.zone-subtitle').textContent = zone.subtitle;
    
    // Update progress dots
    document.querySelectorAll('.progress-dot').forEach((dot, index) => {
        dot.classList.toggle('active', index === zoneIndex);
    });
    
    // Show/hide panels
    const panels = ['about', 'experience', 'projects', 'skills', 'education', 'contact'];
    panels.forEach((panel, index) => {
        const panelElement = document.getElementById(`${panel}-panel`);
        if (index + 1 === zoneIndex) {
            panelElement.classList.add('active');
        }
    });
}

// Animate character walking
function animateCharacter(time) {
    if (!character) return;
    
    const walkSpeed = 5;
    const walkCycle = Math.sin(time * walkSpeed) * 0.3;
    
    if (character.userData.leftLeg) {
        character.userData.leftLeg.rotation.x = walkCycle;
        character.userData.rightLeg.rotation.x = -walkCycle;
        character.userData.leftArm.rotation.x = -walkCycle * 0.5;
        character.userData.rightArm.rotation.x = walkCycle * 0.5;
    }
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    
    const time = Date.now() * 0.001;
    
    // Smooth scroll progress
    scrollProgress += (targetScroll - scrollProgress) * 0.1;
    
    // Character position and rotation
    if (character) {
        // Spin descent at start
        if (character.userData.spinning) {
            character.position.y -= 0.3;
            character.rotation.y += character.userData.spinSpeed;
            
            if (character.position.y <= 1.5) {
                character.position.y = 1.5;
                character.userData.spinning = false;
            }
        } else {
            const charZ = -scrollProgress;
            const charX = getPathX(charZ);
            
            // Calculate rotation based on path direction
            const lookAheadZ = charZ - LOOK_AHEAD;
            const nextX = getPathX(lookAheadZ);
            const angle = Math.PI + Math.atan2(nextX - charX, -LOOK_AHEAD);
            
            character.position.x = charX;
            character.position.z = charZ;
            character.rotation.y = angle;
            
            // Walking animation
            animateCharacter(time);
        }
    }
    
    // Camera follow with mouse drag rotation
    if (character && !character.userData.spinning) {
        cameraAngle += (targetCameraAngle - cameraAngle) * CAMERA_SMOOTHNESS;
        
        const cameraX = character.position.x + Math.sin(cameraAngle) * CAMERA_DISTANCE;
        const cameraZ = character.position.z + Math.cos(cameraAngle) * CAMERA_DISTANCE;
        
        camera.position.x += (cameraX - camera.position.x) * CAMERA_SMOOTHNESS;
        camera.position.y += (CAMERA_HEIGHT - camera.position.y) * CAMERA_SMOOTHNESS;
        camera.position.z += (cameraZ - camera.position.z) * CAMERA_SMOOTHNESS;
        
        camera.lookAt(character.position.x, character.position.y + 1, character.position.z);
    }
    
    // Update zone
    const currentZPosition = -scrollProgress;
    for (let i = 0; i < ZONES.length; i++) {
        if (currentZPosition >= ZONES[i].end && currentZPosition <= ZONES[i].start) {
            if (currentZone !== i) {
                currentZone = i;
                updateZoneIndicator(i);
            }
            break;
        }
    }
    
    // Update progress fill
    const progressPercent = (scrollProgress / PATH_LENGTH) * 100;
    document.getElementById('progress-fill').style.width = `${progressPercent}%`;
    
    // Animate zone objects
    scene.traverse(obj => {
        if (obj.userData.animate) {
            obj.rotation.y += 0.01;
        }
        if (obj.userData.rotateSpeed) {
            obj.rotation.y += obj.userData.rotateSpeed;
        }
        if (obj.userData.floatOffset !== undefined) {
            obj.position.y = obj.userData.baseY || obj.position.y;
            obj.position.y += Math.sin(time * obj.userData.floatSpeed + obj.userData.floatOffset) * 0.5;
            if (!obj.userData.baseY) obj.userData.baseY = obj.position.y;
        }
        if (obj.userData.orbitAngle !== undefined) {
            obj.userData.orbitAngle += obj.userData.orbitSpeed;
            obj.position.x = obj.userData.centerX + Math.cos(obj.userData.orbitAngle) * obj.userData.orbitRadius;
            obj.position.z = obj.userData.centerZ + Math.sin(obj.userData.orbitAngle) * obj.userData.orbitRadius;
        }
        if (obj.userData.fallSpeed) {
            obj.position.y -= obj.userData.fallSpeed;
            if (obj.position.y < 0) obj.position.y = 60;
        }
        if (obj.userData.spiralAngle !== undefined) {
            obj.userData.spiralAngle += obj.userData.spiralSpeed;
            obj.userData.spiralRadius *= 0.995;
            if (obj.userData.spiralRadius < 0.5) obj.userData.spiralRadius = 4;
        }
    });
    
    composer.render();
}

// Event listeners
function setupEventListeners() {
    // Scroll
    window.addEventListener('wheel', (e) => {
        if (document.getElementById('intro-overlay').classList.contains('active')) return;
        
        targetScroll += e.deltaY * 0.05;
        targetScroll = Math.max(0, Math.min(PATH_LENGTH, targetScroll));
        
        // Hide scroll hint after first scroll
        document.getElementById('scroll-hint').style.opacity = '0';
    });
    
    // Mouse drag for camera rotation
    renderer.domElement.addEventListener('mousedown', (e) => {
        isDragging = true;
        previousMouseX = e.clientX;
    });
    
    window.addEventListener('mousemove', (e) => {
        if (isDragging) {
            const deltaX = e.clientX - previousMouseX;
            targetCameraAngle += deltaX * 0.01;
            previousMouseX = e.clientX;
        }
    });
    
    window.addEventListener('mouseup', () => {
        isDragging = false;
    });
    
    // Touch support
    let touchStartX = 0;
    renderer.domElement.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
    });
    
    renderer.domElement.addEventListener('touchmove', (e) => {
        const deltaX = e.touches[0].clientX - touchStartX;
        targetCameraAngle += deltaX * 0.01;
        touchStartX = e.touches[0].clientX;
    });
    
    // Start button
    document.getElementById('start-btn').addEventListener('click', () => {
        document.getElementById('intro-overlay').classList.remove('active');
    });
    
    // Panel close buttons
    document.querySelectorAll('.panel-close').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.content-panel').classList.remove('active');
        });
    });
    
    // Progress dot navigation
    document.querySelectorAll('.progress-dot').forEach(dot => {
        dot.addEventListener('click', () => {
            const zoneIndex = parseInt(dot.dataset.zone);
            const zone = ZONES[zoneIndex];
            targetScroll = Math.abs(zone.start + (zone.end - zone.start) / 2);
        });
    });
    
    // Window resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        composer.setSize(window.innerWidth, window.innerHeight);
    });
}

// Initialize everything
async function init() {
    // Show loading
    const loadingScreen = document.getElementById('loading-screen');
    const progressBar = document.getElementById('progress-bar');
    const loadingPercent = document.getElementById('loading-percent');
    
    let progress = 0;
    const loadingInterval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress > 100) progress = 100;
        
        progressBar.style.width = `${progress}%`;
        loadingPercent.textContent = `${Math.floor(progress)}%`;
        
        if (progress >= 100) {
            clearInterval(loadingInterval);
            
            setTimeout(() => {
                loadingScreen.style.opacity = '0';
                setTimeout(() => {
                    loadingScreen.style.display = 'none';
                    document.getElementById('intro-overlay').classList.add('active');
                }, 800);
            }, 500);
        }
    }, 100);
    
    // Load config
    await loadConfig();
    
    // Initialize scene
    initScene();
    
    // Create world
    ground = createGround();
    character = createCharacter();
    
    createZone1();
    createZone2();
    createZone3();
    createZone4();
    createZone5();
    createZone6();
    createZone7();
    createParticles();
    
    // Setup events
    setupEventListeners();
    
    // Start animation
    animate();
}

// Start when page loads
window.addEventListener('load', init);
