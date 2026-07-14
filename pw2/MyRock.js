import * as THREE from "three";

/**
 * This class creates a 3D rocks composed of basic geometric shapes
 */
class MyRock extends THREE.Object3D {
    constructor(app) {
        super();
        this.app = app;

        const textureLoader = new THREE.TextureLoader();
        const rockTexture = textureLoader.load("textures/rock.jpg");
        rockTexture.colorSpace = THREE.SRGBColorSpace;
        rockTexture.wrapS = THREE.RepeatWrapping;
        rockTexture.wrapT = THREE.RepeatWrapping;
        rockTexture.repeat.set(5, 5);

        const size = 256;
        const bumpCanvas = document.createElement("canvas");
        bumpCanvas.width = size;
        bumpCanvas.height = size;
        const ctx = bumpCanvas.getContext("2d");
        const imageData = ctx.createImageData(size, size);

        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                let v = Math.random();
                v = (v + Math.random() * 0.5 + Math.random() * 0.25) / 1.75;
                const c = v * 255;
                const idx = (y * size + x) * 4;
                imageData.data[idx] = c; // R
                imageData.data[idx + 1] = c; // G
                imageData.data[idx + 2] = c; // B
                imageData.data[idx + 3] = 255; // A
            }
        }

        ctx.putImageData(imageData, 0, 0);
        const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
        bumpTexture.wrapS = THREE.RepeatWrapping;
        bumpTexture.wrapT = THREE.RepeatWrapping;
        bumpTexture.repeat.set(5, 5);

        const rockMaterial = new THREE.MeshPhongMaterial({
            map: rockTexture,
            bumpMap: bumpTexture,
            bumpScale: 0.2,
            specular: "#333333",
            emissive: "#000000",
            shininess: 10,
        });

        const rockGeometry1 = new THREE.DodecahedronGeometry(1, 0); // Radius 1, detail level 0
        const rockMesh1 = new THREE.Mesh(rockGeometry1, rockMaterial);
        rockMesh1.position.set(0, 0, 0);
        this.add(rockMesh1);
    }
}

MyRock.prototype.isGroup = true;

export { MyRock };
