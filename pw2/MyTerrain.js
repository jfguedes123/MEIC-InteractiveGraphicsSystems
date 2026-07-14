import * as THREE from "three";

class MyTerrain extends THREE.Object3D {
    constructor(app, aquariumBounds) {
        super();
        this.app = app;
        this.aquariumBounds = aquariumBounds;

        const textureLoader = new THREE.TextureLoader();
        const sandTexture = textureLoader.load("textures/sand.jpg");
        sandTexture.colorSpace = THREE.SRGBColorSpace;
        sandTexture.wrapS = THREE.RepeatWrapping;
        sandTexture.wrapT = THREE.RepeatWrapping;
        sandTexture.repeat.set(8, 8);

        // Create a procedural displacement (height) map for fine sand ripples
        const size = 256;
        const dispCanvas = document.createElement("canvas");
        dispCanvas.width = size;
        dispCanvas.height = size;
        const dctx = dispCanvas.getContext("2d");
        const dispData = dctx.createImageData(size, size);

        // Random phases for multi-octave sinusoidal noise (cheap smooth noise)
        const phases = Array.from({ length: 4 }, () => ({
            x: Math.random() * Math.PI * 2,
            y: Math.random() * Math.PI * 2,
        }));
        const freqs = [1.5, 3.0, 6.0, 12.0];
        const amps = [0.6, 0.25, 0.1, 0.05];

        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                let v = 0;
                const nx = (x / size) * Math.PI * 2;
                const ny = (y / size) * Math.PI * 2;
                for (let o = 0; o < freqs.length; o++) {
                    const fx = freqs[o] * nx + phases[o].x;
                    const fy = freqs[o] * ny + phases[o].y;
                    v += amps[o] * (Math.sin(fx) * Math.sin(fy));
                }
                const maxAmp = amps.reduce((a, b) => a + b, 0);
                const nv = (v + maxAmp) / (2 * maxAmp);
                const c = Math.max(0, Math.min(255, Math.floor(nv * 255)));
                const idx = (y * size + x) * 4;
                dispData.data[idx] = c;
                dispData.data[idx + 1] = c;
                dispData.data[idx + 2] = c;
                dispData.data[idx + 3] = 255;
            }
        }
        dctx.putImageData(dispData, 0, 0);
        const displacementTexture = new THREE.CanvasTexture(dispCanvas);
        displacementTexture.wrapS = THREE.RepeatWrapping;
        displacementTexture.wrapT = THREE.RepeatWrapping;
        displacementTexture.repeat.set(8, 8);

        let sandMaterial = new THREE.MeshPhongMaterial({
            map: sandTexture,
            displacementMap: displacementTexture,
            displacementScale: 0.25,
            specular: "#222222",
            emissive: "#000000",
            shininess: 10,
            side: THREE.DoubleSide,
        });

        const terrainGeometry = new THREE.PlaneGeometry(
            this.aquariumBounds.width,
            this.aquariumBounds.depth,
            50,
            50
        );

        const positionAttribute = terrainGeometry.attributes.position;
        const vertex = new THREE.Vector3();

        for (let i = 0; i < positionAttribute.count; i++) {
            vertex.fromBufferAttribute(positionAttribute, i);
            let height = Math.sin(vertex.x * 0.4) * 0.8;
            height += Math.cos(vertex.y * 0.3) * 0.4;
            vertex.z += height;
            positionAttribute.setXYZ(i, vertex.x, vertex.y, vertex.z);
        }

        terrainGeometry.computeVertexNormals();
        terrainGeometry.attributes.position.needsUpdate = true;

        const terrainMesh = new THREE.Mesh(terrainGeometry, sandMaterial);
        terrainMesh.rotation.x = -Math.PI / 2;

        this.yOffset = this.aquariumBounds.minY - 0.5;
        terrainMesh.position.set(0, this.yOffset, 0);
        terrainMesh.receiveShadow = true;
        terrainMesh.castShadow = true;
        this.add(terrainMesh);
    }

    getHeightAt(x, z) {
        let displacement = Math.sin(x * 0.4) * 0.8;
        displacement += Math.cos(z * 0.3) * 0.4;
        return this.yOffset + displacement;
    }
}

MyTerrain.prototype.isGroup = true;
export { MyTerrain };
