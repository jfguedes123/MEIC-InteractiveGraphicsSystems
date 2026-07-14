import * as THREE from "three";

class MySunkenTv extends THREE.Object3D {
    constructor(app, x, y, z, rotationY = 0) {
        super();
        this.app = app;

        const video = document.getElementById("video");

        if (!this.app.videoTexture) {
            this.app.videoTexture = new THREE.VideoTexture(video);
            this.app.videoTexture.colorSpace = THREE.SRGBColorSpace;
            this.app.videoTexture.minFilter = THREE.LinearFilter;
            this.app.videoTexture.magFilter = THREE.LinearFilter;
        }

        if (video) {
            video.play().catch((e) => {
                window.addEventListener(
                    "mousedown",
                    () => {
                        if (video.paused) video.play();
                    },
                    { once: true }
                );
            });
        }

        // 3. Create TV Mesh
        const geometry = new THREE.BoxGeometry(2, 1.5, 1);

        const casingMaterial = new THREE.MeshPhongMaterial({
            color: 0x222222,
            specular: 0x111111,
            shininess: 10,
        });

        const screenMaterial = new THREE.MeshBasicMaterial({
            map: this.app.videoTexture,
        });

        const materials = [
            casingMaterial, // Right
            casingMaterial, // Left
            casingMaterial, // Top
            casingMaterial, // Bottom
            screenMaterial, // Front (Index 4)
            casingMaterial, // Back
        ];

        this.mesh = new THREE.Mesh(geometry, materials);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;

        const antennaGeo = new THREE.CylinderGeometry(0.05, 0.05, 1);
        const antenna = new THREE.Mesh(antennaGeo, casingMaterial);
        antenna.position.set(0.5, 0.75, 0);
        antenna.rotation.z = -Math.PI / 6;
        this.mesh.add(antenna);

        this.add(this.mesh);

        this.position.set(x, y, z);
        this.rotation.y = rotationY;

        this.rotation.x = -Math.PI / 10;
        this.rotation.z = Math.PI / 20;
    }
}

export { MySunkenTv };
