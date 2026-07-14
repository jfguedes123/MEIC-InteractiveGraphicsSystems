import * as THREE from "three";

/**
 * Função auxiliar para criar uma textura de floco de neve via código.
 * Isso evita a necessidade de carregar uma imagem externa (png/jpg).
 */
function createSnowflakeTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    
    const context = canvas.getContext('2d');
    
    // Desenha um floco de neve usando caractere Unicode ou desenho
    context.fillStyle = 'white';
    context.font = '24px Arial'; 
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('❄', 16, 16);
    
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
}

/**
 * MyMarineSnow - Simulates marine snow particles gently falling in the aquarium
 */
class MyMarineSnow extends THREE.Points {
    constructor(app, aquariumBounds) {
        const count = 800;

        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const velocities = [];

        for (let i = 0; i < count; i++) {
            positions.push(
                THREE.MathUtils.randFloat(
                    aquariumBounds.minX,
                    aquariumBounds.maxX
                ),
                THREE.MathUtils.randFloat(
                    aquariumBounds.minY,
                    aquariumBounds.maxY
                ),
                THREE.MathUtils.randFloat(
                    aquariumBounds.minZ,
                    aquariumBounds.maxZ
                )
            );

            velocities.push(
                (Math.random() - 0.5) * 0.1,
                -Math.random() * 0.2 - 0.05, // Slow fall speed
                (Math.random() - 0.5) * 0.1
            );
        }

        geometry.setAttribute(
            "position",
            new THREE.Float32BufferAttribute(positions, 3)
        );
        geometry.setAttribute(
            "velocity",
            new THREE.Float32BufferAttribute(velocities, 3)
        );

        
        const texture = createSnowflakeTexture();

        const material = new THREE.PointsMaterial({
            color: 0xffffff,
            map: texture,           // Aplica a textura do floco
            size: 0.3,             
            transparent: true,
            opacity: 0.8,
            alphaTest: 0.01,        
            depthWrite: false,      // Essencial para partículas transparentes não bloquearem umas às outras
            blending: THREE.AdditiveBlending, 
            sizeAttenuation: true,
        });

        super(geometry, material);

        this.app = app;
        this.aquariumBounds = aquariumBounds;
        this.count = count;
    }

    update(deltaTime) {
        const positions = this.geometry.attributes.position.array;
        const velocities = this.geometry.attributes.velocity.array;

        for (let i = 0; i < this.count; i++) {
            const ix = i * 3;
            const iy = i * 3 + 1;
            const iz = i * 3 + 2;

            positions[ix] += velocities[ix] * deltaTime;
            positions[iy] += velocities[iy] * deltaTime;
            positions[iz] += velocities[iz] * deltaTime;

            
            if (positions[iy] < this.aquariumBounds.minY) {
                positions[iy] = this.aquariumBounds.maxY;
                positions[ix] = THREE.MathUtils.randFloat(
                    this.aquariumBounds.minX,
                    this.aquariumBounds.maxX
                );
                positions[iz] = THREE.MathUtils.randFloat(
                    this.aquariumBounds.minZ,
                    this.aquariumBounds.maxZ
                );
            }
        }
        this.geometry.attributes.position.needsUpdate = true;
    }
}

export { MyMarineSnow };