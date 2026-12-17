import * as THREE from './three.module.js';

/**
 * Modelo procedural didático de um bacilo com envelope simplificado.
 * As proporções são ilustrativas; traços acessórios são variantes, não universais.
 */
export function createProkaryoticCell() {
  const root = new THREE.Group();
  root.name = 'bioverso_prokaryotic_cell';
  root.userData.modelProfile = 'bacilo-didatico-esquematico';
  root.userData.scaleNote = 'Modelo didático sem escala molecular; envelope simplificado.';

  const structures = {};
  const materials = {};
  const addStructure = (id, label, optional = false) => {
    const group = new THREE.Group();
    group.name = id;
    group.userData.bioversoId = id;
    group.userData.displayName = label;
    group.userData.optionalTrait = optional;
    group.userData.defaultPosition = [0, 0, 0];
    structures[id] = group;
    root.add(group);
    return group;
  };
  const material = (id, color, opacity = 1, extra = {}) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.48,
      metalness: 0.06,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity >= 0.98,
      side: THREE.DoubleSide,
      ...extra,
    });
    materials[id] = mat;
    return mat;
  };
  const addCapsule = (group, radius, length, mat, name) => {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 8, 24), mat);
    mesh.name = name;
    mesh.rotation.z = -Math.PI / 2;
    group.add(mesh);
    return mesh;
  };
  const addTube = (group, points, radius, mat, name, segments = 72) => {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 7, false), mat);
    mesh.name = name;
    group.add(mesh);
    return mesh;
  };
  const addCylinderBetween = (group, from, to, radius, mat, name) => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const axis = new THREE.Vector3().subVectors(b, a);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, axis.length(), 9), mat);
    mesh.name = name;
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
    group.add(mesh);
    return mesh;
  };

  const capsuleMat = material('capsule', '#7a9cff', 0.095, { roughness: 0.34, emissive: '#142c72', emissiveIntensity: 0.18 });
  const wallMat = material('wall', '#36c5cf', 0.27, { roughness: 0.58, emissive: '#0d4652', emissiveIntensity: 0.12 });
  const membraneMat = material('membrane', '#21d6a2', 0.24, { roughness: 0.32, emissive: '#064c3d', emissiveIntensity: 0.16 });
  const cytoplasmMat = material('cytoplasm', '#1a9d9a', 0.14, { roughness: 0.72, emissive: '#073e43', emissiveIntensity: 0.12 });
  const dnaMatA = material('dna_primary', '#ed70ca', 1, { roughness: 0.34, emissive: '#6c124c', emissiveIntensity: 0.18 });
  const dnaMatB = material('dna_secondary', '#a98cff', 0.96, { roughness: 0.34, emissive: '#32126c', emissiveIntensity: 0.12 });
  const ribosomeMat = material('ribosome', '#ffc26c', 1, { roughness: 0.42, emissive: '#6f3d09', emissiveIntensity: 0.14 });
  const plasmidMat = material('plasmid', '#f08385', 1, { roughness: 0.4, emissive: '#671d27', emissiveIntensity: 0.16 });
  const flagellumMat = material('flagellum', '#65c9ff', 0.92, { roughness: 0.35, emissive: '#0a4260', emissiveIntensity: 0.16 });
  const fimbriaMat = material('fimbriae', '#f1b76c', 0.94, { roughness: 0.4, emissive: '#60370d', emissiveIntensity: 0.12 });
  const pilusMat = material('pilus', '#ca9cff', 0.96, { roughness: 0.35, emissive: '#38126b', emissiveIntensity: 0.12 });

  // Envelope: cascas concêntricas ampliadas para distinguir as camadas.
  addCapsule(addStructure('cell_capsule', 'Cápsula', true), 1.16, 3.45, capsuleMat, 'capsule_shell');
  addCapsule(addStructure('cell_wall', 'Parede celular'), 1.055, 3.34, wallMat, 'peptidoglycan_wall');
  addCapsule(addStructure('plasma_membrane', 'Membrana plasmática'), 0.965, 3.22, membraneMat, 'plasma_membrane_bilayer');
  addCapsule(addStructure('cytoplasm', 'Citoplasma'), 0.885, 3.08, cytoplasmMat, 'cytoplasm_volume');

  // Nucleoide: região difusa, sem qualquer envoltório membranoso.
  const nucleoid = addStructure('nucleoid', 'Nucleoide');
  const cloudPositions = [];
  let seed = 20261214;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 150; i += 1) {
    const x = (random() * 2 - 1) * 1.18;
    const y = (random() * 2 - 1) * 0.48;
    const z = (random() * 2 - 1) * 0.39;
    if ((x / 1.25) ** 2 + (y / 0.54) ** 2 + (z / 0.46) ** 2 < 1) cloudPositions.push(x, y, z);
  }
  const cloudGeometry = new THREE.BufferGeometry();
  cloudGeometry.setAttribute('position', new THREE.Float32BufferAttribute(cloudPositions, 3));
  const cloudMaterial = new THREE.PointsMaterial({ color: '#c47bff', size: 0.045, transparent: true, opacity: 0.2, depthWrite: false, sizeAttenuation: true });
  materials.nucleoid_cloud = cloudMaterial;
  const cloud = new THREE.Points(cloudGeometry, cloudMaterial);
  cloud.name = 'nucleoid_region_particles';
  nucleoid.add(cloud);

  // DNA cromossômico: filamento superenovelado, representação esquemática, não em escala.
  const dna = addStructure('chromosomal_dna', 'DNA cromossômico');
  const strandOne = [];
  const strandTwo = [];
  for (let i = 0; i <= 240; i += 1) {
    const t = (i / 240) * Math.PI * 8;
    const x = 1.42 * Math.sin(t * 0.47);
    const y = 0.34 * Math.sin(t * 1.15) + 0.105 * Math.cos(t * 4.3);
    const z = 0.27 * Math.cos(t * 0.61) + 0.105 * Math.sin(t * 4.3);
    const y2 = 0.34 * Math.sin(t * 1.15) - 0.105 * Math.cos(t * 4.3);
    const z2 = 0.27 * Math.cos(t * 0.61) - 0.105 * Math.sin(t * 4.3);
    strandOne.push(new THREE.Vector3(x, y, z));
    strandTwo.push(new THREE.Vector3(x, y2, z2));
  }
  const dnaCurveA = new THREE.CatmullRomCurve3(strandOne);
  const dnaCurveB = new THREE.CatmullRomCurve3(strandTwo);
  const helixA = new THREE.Mesh(new THREE.TubeGeometry(dnaCurveA, 320, 0.026, 7, false), dnaMatA);
  helixA.name = 'chromosomal_dna_strand_a';
  const helixB = new THREE.Mesh(new THREE.TubeGeometry(dnaCurveB, 320, 0.026, 7, false), dnaMatB);
  helixB.name = 'chromosomal_dna_strand_b';
  dna.add(helixA, helixB);
  for (let i = 5; i < strandOne.length - 3; i += 12) {
    addCylinderBetween(dna, strandOne[i].toArray(), strandTwo[i].toArray(), 0.009, ribosomeMat, `dna_rung_${i}`);
  }

  // Ribossomos 70S: partículas instanciadas individualmente para seleção em grupo.
  const ribosomes = addStructure('ribosomes', 'Ribossomos');
  const ribosomeGeometry = new THREE.SphereGeometry(0.062, 8, 6);
  const ribosomeGeometrySmall = new THREE.SphereGeometry(0.043, 7, 5);
  for (let i = 0; i < 58; i += 1) {
    let x; let y; let z;
    do {
      x = (random() * 2 - 1) * 1.36;
      y = (random() * 2 - 1) * 0.67;
      z = (random() * 2 - 1) * 0.58;
    } while ((x / 1.55) ** 2 + (y / 0.75) ** 2 + (z / 0.67) ** 2 > 1 || ((x / 1.25) ** 2 + (y / 0.54) ** 2 + (z / 0.46) ** 2 < 1.05));
    const mesh = new THREE.Mesh(i % 3 === 0 ? ribosomeGeometry : ribosomeGeometrySmall, ribosomeMat);
    mesh.name = `ribosome_${String(i + 1).padStart(2, '0')}`;
    mesh.position.set(x, y, z);
    ribosomes.add(mesh);
  }

  // Plasmídeos: círculos de DNA extracromossômico, mostrados como traço variável.
  const plasmids = addStructure('plasmids', 'Plasmídeos', true);
  const plasmidGeometry = new THREE.TorusGeometry(0.235, 0.025, 7, 44);
  [[-0.92, -0.38, 0.26, 0.28], [0.96, 0.39, -0.22, -0.34]].forEach((p, i) => {
    const loop = new THREE.Mesh(plasmidGeometry, plasmidMat);
    loop.name = `plasmid_circular_dna_${i + 1}`;
    loop.position.set(p[0], p[1], p[2]);
    loop.rotation.set(p[3], i ? 0.42 : -0.3, i ? 0.2 : 0.6);
    plasmids.add(loop);
  });

  // Flagelo ilustrativo: corpo basal, gancho curto e filamento longo.
  const flagellum = addStructure('flagellum', 'Flagelo', true);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.24, 14), flagellumMat);
  base.name = 'flagellar_basal_body';
  base.position.set(2.11, 0, 0);
  base.rotation.z = Math.PI / 2;
  flagellum.add(base);
  addTube(flagellum, [[2.19, 0, 0], [2.39, 0.04, 0.02], [2.55, 0.18, 0.05], [2.73, 0.29, 0.08]], 0.045, flagellumMat, 'flagellar_hook', 32);
  const flagellarPath = [];
  for (let i = 0; i <= 80; i += 1) {
    const t = i / 80;
    flagellarPath.push([2.7 + t * 2.65, 0.29 + 0.22 * Math.sin(t * Math.PI * 3.1), 0.08 + 0.26 * Math.sin(t * Math.PI * 2.4)]);
  }
  addTube(flagellum, flagellarPath, 0.035, flagellumMat, 'flagellar_filament', 120);

  // Fímbrias: apêndices curtos e numerosos. Traço variável.
  const fimbriae = addStructure('fimbriae', 'Fímbrias', true);
  for (let i = 0; i < 24; i += 1) {
    const x = -1.62 + (i / 23) * 3.24;
    const angle = i * 2.399963229728653;
    const y = 0.83 * Math.cos(angle);
    const z = 0.72 * Math.sin(angle);
    const normal = new THREE.Vector3(0.12 * Math.sin(angle * 0.7), Math.cos(angle), Math.sin(angle)).normalize();
    const start = new THREE.Vector3(x, y, z);
    const mid = start.clone().addScaledVector(normal, 0.28);
    const end = start.clone().addScaledVector(normal, 0.49).add(new THREE.Vector3(0.08 * Math.sin(i), 0, 0));
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    const hair = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.018, 5, false), fimbriaMat);
    hair.name = `fimbria_${String(i + 1).padStart(2, '0')}`;
    fimbriae.add(hair);
  }

  // Pilus conjugativo: um apêndice distinto das fímbrias; apenas em certos contextos.
  const pili = addStructure('pili', 'Pilus conjugativo', true);
  addTube(pili, [[-0.5, -0.82, 0.48], [-0.62, -1.1, 0.66], [-0.92, -1.52, 0.82], [-1.32, -1.82, 0.92], [-1.84, -1.92, 1.05]], 0.026, pilusMat, 'conjugative_pilus_filament', 76);
  const pilusBase = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.16, 10), pilusMat);
  pilusBase.name = 'pilus_base';
  pilusBase.position.set(-0.5, -0.78, 0.45);
  pilusBase.rotation.x = -0.75;
  pili.add(pilusBase);

  // Desmontagem de ensino: deslocamentos de grupos, sem sugerir processo biológico natural.
  const explosionOffsets = {
    cell_capsule: [0, 0.88, 0],
    cell_wall: [0, 0.52, 0],
    plasma_membrane: [0, 0.17, 0],
    cytoplasm: [0, -0.12, 0],
    nucleoid: [0, 0.2, 0],
    chromosomal_dna: [0, 0.2, 0],
    ribosomes: [0, -0.12, 0],
    plasmids: [0, -0.12, 0],
    flagellum: [0.45, 0, 0],
    fimbriae: [0, 0, 0.28],
    pili: [0, -0.22, 0.25],
  };
  Object.entries(structures).forEach(([id, group]) => {
    group.userData.explosionOffset = explosionOffsets[id] || [0, 0, 0];
    group.userData.defaultPosition = group.position.toArray();
  });

  return { root, structures, materials };
}
