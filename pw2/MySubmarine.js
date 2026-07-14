import * as THREE from "three";
import { OBB } from "three/addons/math/OBB.js";

class MySubmarine extends THREE.Group {
    constructor(app, aquariumBounds) {
        super();
        this.app = app;
        this.aquariumBounds = aquariumBounds;

        // --- Movement Parameters ---
        this.maxForwardSpeed = 0.3;
        this.rotationSpeed = 0.03;
        this.verticalSpeed = 0;
        this.forwardSpeed = 0;
        this.rotationVelocity = 0;
        this.maxVerticalSpeed = 0.2;
        this.speedAcceleration = 0.02;
        this.speedDeceleration = 0.01;
        this.rotationAcceleration = 0.02;

        this.collisionParts = [];
        this.keys = {};

        // --- Animation States ---
        this.warningTime = 0;
        this.warningFlashSpeed = 8.0;
        this.warningMaxIntensity = 12.5;
        
        this.engineTime = 0; 
        this.engineGlowMaterial = null; 

        this.propeller = null;

        this.buildSubmarine();
        this.initHeadlight();
        this.initWarningLight();
        this.initCollision();
        this.initShield();
        this.setupKeyboardControls();

        this.position.set(0, 3, 0);
    }

    initHeadlight() {
        const lampGroup = new THREE.Group();
        lampGroup.position.set(2.0, 0, 0);
        lampGroup.rotation.z = -Math.PI / 4;
        this.add(lampGroup);

        this.spotLight = new THREE.SpotLight(0xffea00, 60, 25, Math.PI / 4, 0.5, 1.0);
        this.spotLight.position.set(0, 0, 0);
        this.spotLight.castShadow = true;
        this.spotLight.shadow.mapSize.width = 512; 
        this.spotLight.shadow.mapSize.height = 512;
        this.spotLight.shadow.camera.near = 0.5;
        this.spotLight.shadow.camera.far = 25;
        this.spotLight.shadow.bias = -0.0001;

        const targetObject = new THREE.Object3D();
        targetObject.position.set(10, 0, 0);
        lampGroup.add(targetObject);
        this.spotLight.target = targetObject;
        lampGroup.add(this.spotLight);

        const housingGeo = new THREE.CylinderGeometry(0.1, 0.15, 0.2, 16);
        housingGeo.rotateZ(-Math.PI / 2);
        const housingMat = new THREE.MeshStandardMaterial({
            color: 0x555555, metalness: 0.8, roughness: 0.3,
        });
        const housingMesh = new THREE.Mesh(housingGeo, housingMat);
        lampGroup.add(housingMesh);

        const lensGeo = new THREE.CircleGeometry(0.1, 16);
        lensGeo.rotateY(Math.PI / 2); 
        const lensMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });
        const lensMesh = new THREE.Mesh(lensGeo, lensMat);
        lensMesh.position.set(0.11, 0, 0);
        lampGroup.add(lensMesh);
    }

    initWarningLight() {
        if (!this.periscopeGroup) return;

        const bulbGeometry = new THREE.SphereGeometry(0.08, 16, 16);
        const bulbMaterial = new THREE.MeshStandardMaterial({
            color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.5,
            metalness: 0.5, roughness: 0.2,
        });
        this.warningBulb = new THREE.Mesh(bulbGeometry, bulbMaterial);
        this.warningBulb.position.set(0.2, 1.65, 0);

        this.warningLight = new THREE.PointLight(0xff0000, this.warningMaxIntensity, 12.5, 1.35);
        this.warningLight.position.copy(this.warningBulb.position);

        this.periscopeGroup.add(this.warningBulb);
        this.periscopeGroup.add(this.warningLight);
    }

    buildSubmarine() {
        const hullGroup = new THREE.Group();

        // --- MATERIALS ---
        const textureLoader = new THREE.TextureLoader();
        const goldTex = textureLoader.load("textures/gold_metallic_texture.jpg");
        goldTex.colorSpace = THREE.SRGBColorSpace;
        goldTex.wrapS = goldTex.wrapT = THREE.RepeatWrapping;
        goldTex.repeat.set(2, 1); 
        
        const blueTex = textureLoader.load("textures/blue_metal_texture.jpg");
        blueTex.colorSpace = THREE.SRGBColorSpace;
        blueTex.wrapS = blueTex.wrapT = THREE.RepeatWrapping;

        const hullMaterial = new THREE.MeshStandardMaterial({
            color: 0xd4af37, 
            map: goldTex, 
            metalness: 0.75, 
            roughness: 0.2,  
            emissive: 0x443311, 
            emissiveIntensity: 0.2
        });

        const blueMaterial = new THREE.MeshStandardMaterial({
            color: 0x1e90ff, 
            map: blueTex, 
            metalness: 0.6, 
            roughness: 0.4,
            emissive: 0x001133,
            emissiveIntensity: 0.2
        });

        const darkMetalMaterial = new THREE.MeshStandardMaterial({
            color: 0x666666, metalness: 0.8, roughness: 0.3
        });

         const glassMaterial = new THREE.MeshPhongMaterial({
            color: 0xaaddff, 
            emissive: 0x88ccff,     
            emissiveIntensity: 0.4, 
            specular: 0xffffff, 
            shininess: 200, 
            transparent: true, 
            opacity: 0.7,
            reflectivity: 1.0
        });

        this.engineGlowMaterial = new THREE.MeshStandardMaterial({
            color: 0xff3300, emissive: 0xff2200, metalness: 0.2, roughness: 0.1, emissiveIntensity: 1.0
        });

        // --- MAIN HULL ---
        const hullGeometry = new THREE.CylinderGeometry(0.4, 0.4, 3, 32, 8); 
        const hullBody = new THREE.Mesh(hullGeometry, hullMaterial);
        hullBody.rotation.z = Math.PI / 2;
        hullGroup.add(hullBody);

        const noseGeometry = new THREE.SphereGeometry(0.4, 32, 16);
        const noseCap = new THREE.Mesh(noseGeometry, hullMaterial);
        noseCap.position.x = 1.5;
        hullGroup.add(noseCap);

        const rearGeometry = new THREE.SphereGeometry(0.4, 32, 16);
        const rearCap = new THREE.Mesh(rearGeometry, hullMaterial);
        rearCap.position.x = -1.5;
        hullGroup.add(rearCap);

        // --- RIVET RINGS ---
        const ringGeo = new THREE.TorusGeometry(0.4, 0.02, 16, 64);
        const ring1 = new THREE.Mesh(ringGeo, darkMetalMaterial);
        ring1.rotation.y = Math.PI / 2;
        ring1.position.x = 1.48; 
        hullGroup.add(ring1);

        const ring2 = new THREE.Mesh(ringGeo, darkMetalMaterial);
        ring2.rotation.y = Math.PI / 2;
        ring2.position.x = -1.48; 
        hullGroup.add(ring2);

        // Frame geometry
        const windowFrameGeo = new THREE.TorusGeometry(0.12, 0.03, 16, 32);
        // Glass geometry
        const windowGlassGeo = new THREE.CircleGeometry(0.12, 32);
        
        const zSide = 0.38; // Distance from center to side of hull (radius is 0.4)

        for(let xPos of [-0.8, 0, 0.8]) {
            // RIGHT SIDE (Positive Z)
            const frameR = new THREE.Mesh(windowFrameGeo, darkMetalMaterial);
            frameR.position.set(xPos, 0, zSide); 
            hullGroup.add(frameR);
            
            const glassR = new THREE.Mesh(windowGlassGeo, glassMaterial);
            glassR.position.set(xPos, 0, zSide); 
            hullGroup.add(glassR);

            // LEFT SIDE (Negative Z)
            const frameL = frameR.clone();
            frameL.position.z = -zSide;
            hullGroup.add(frameL);
            
            const glassL = glassR.clone();
            glassL.position.z = -zSide;
            glassL.rotation.x = Math.PI; 
            hullGroup.add(glassL);
        }

        this.add(hullGroup);

        // --- HATCH & TOWER ---
        const hatchGeometry = new THREE.CylinderGeometry(0.28, 0.3, 0.4, 24);
        const hatch = new THREE.Mesh(hatchGeometry, blueMaterial);
        hatch.position.set(0.2, 0.5, 0);
        this.add(hatch);

        const periscopeGroup = new THREE.Group();
        const tubeRadius = 0.08;
        const verticalGeometry = new THREE.CylinderGeometry(tubeRadius, tubeRadius, 1.2, 16);
        const verticalTube = new THREE.Mesh(verticalGeometry, blueMaterial);
        verticalTube.position.set(0.2, 0.9, 0);
        periscopeGroup.add(verticalTube);

        const bendGeometry = new THREE.SphereGeometry(tubeRadius, 16, 16);
        const bendConnector = new THREE.Mesh(bendGeometry, blueMaterial);
        bendConnector.position.set(0.2, 1.5, 0);
        periscopeGroup.add(bendConnector);

        const horizontalGeometry = new THREE.CylinderGeometry(tubeRadius, tubeRadius, 0.25, 16);
        const horizontalTube = new THREE.Mesh(horizontalGeometry, blueMaterial);
        horizontalTube.position.set(0.3, 1.5, 0);
        horizontalTube.rotation.z = Math.PI / 2;
        periscopeGroup.add(horizontalTube);

        this.add(periscopeGroup);
        this.periscopeGroup = periscopeGroup;

        // --- ENGINE & PROPELLER ---
        const engineRingGeo = new THREE.TorusGeometry(0.3, 0.06, 16, 32);
        const engineRing = new THREE.Mesh(engineRingGeo, this.engineGlowMaterial);
        engineRing.position.set(-1.85, 0, 0);
        engineRing.rotation.y = Math.PI / 2;
        this.add(engineRing);

        this.propeller = new THREE.Group();
        this.propeller.position.set(-1.95, 0, 0); 

        const propConeGeo = new THREE.ConeGeometry(0.1, 0.2, 16);
        propConeGeo.rotateZ(-Math.PI/2);
        const propCone = new THREE.Mesh(propConeGeo, darkMetalMaterial);
        this.propeller.add(propCone);

        const bladeGeo = new THREE.BoxGeometry(0.12, 0.9, 0.02);
        const blade1 = new THREE.Mesh(bladeGeo, darkMetalMaterial);
        blade1.rotation.y = Math.PI / 6; 
        const blade2 = new THREE.Mesh(bladeGeo, darkMetalMaterial);
        blade2.rotation.x = Math.PI / 2;

        this.propeller.add(blade1);
        this.propeller.add(blade2);
        this.add(this.propeller);

        // --- SIDE FINS & NAVIGATION LIGHTS ---
        const finGeo = new THREE.BoxGeometry(0.6, 0.05, 0.4);
        
        // Left Fin (Red Light)
        const leftFin = new THREE.Mesh(finGeo, blueMaterial);
        leftFin.position.set(-1.3, -0.15, 0.55); 
        leftFin.rotation.y = Math.PI / 8;   
        this.add(leftFin);

        const navLightGeo = new THREE.SphereGeometry(0.05, 8, 8);
        const redLightMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const redNav = new THREE.Mesh(navLightGeo, redLightMat);
        redNav.position.set(0.2, 0, 0.2); // Tip of the fin
        leftFin.add(redNav);

        // Right Fin (Green Light)
        const rightFin = new THREE.Mesh(finGeo, blueMaterial);
        rightFin.position.set(-1.3, -0.15, -0.55); 
        rightFin.rotation.y = -Math.PI / 8;
        this.add(rightFin);

        const greenLightMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
        const greenNav = new THREE.Mesh(navLightGeo, greenLightMat);
        greenNav.position.set(0.2, 0, -0.2);
        rightFin.add(greenNav);
    }

    initCollision() {
        const hullSize = new THREE.Vector3(4.1, 0.9, 1.0);
        const hullOffset = new THREE.Vector3(-0.15, 0, 0);
        const hullObb = new OBB();
        hullObb.halfSize.copy(hullSize.clone().multiplyScalar(0.5));

        this.createCollisionPart(hullObb, hullSize, hullOffset);

        const towerSize = new THREE.Vector3(0.6, 1.35, 0.6);
        const towerOffset = new THREE.Vector3(0.2, 0.96, 0);
        const towerObb = new OBB();
        towerObb.halfSize.copy(towerSize.clone().multiplyScalar(0.5));

        this.createCollisionPart(towerObb, towerSize, towerOffset);
    }

    createCollisionPart(obb, size, offset) {
        const helperGeometry = new THREE.BoxGeometry(size.x, size.y, size.z);
        const helperMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            wireframe: true,
        });
        const helper = new THREE.Mesh(helperGeometry, helperMaterial);
        helper.position.copy(offset);
        helper.visible = false;
        helper.userData.isCollisionHelper = true;
        this.add(helper);

        this.collisionParts.push({
            baseObb: obb,
            offset: offset,
            helper: helper,
        });
    }

    async loadShader(path) {
        const response = await fetch(path);
        if (!response.ok)
            throw new Error(`HTTP error! status: ${response.status}`);
        return await response.text();
    }

    async initShield() {
        const shieldGeometry = new THREE.SphereGeometry(1.5, 32, 32);

        const [shieldVertexShader, shieldFragmentShader] = await Promise.all([
            this.loadShader("shaders/shieldVertex.glsl"),
            this.loadShader("shaders/shieldFragment.glsl"),
        ]);

        this.shieldMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0.0 },
                uColor: { value: new THREE.Color(0x00aaff) },
                uC: { value: 1.0 },
                uP: { value: 2.0 },
            },
            vertexShader: shieldVertexShader,
            fragmentShader: shieldFragmentShader,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.FrontSide,
        });

        this.shieldMesh = new THREE.Mesh(shieldGeometry, this.shieldMaterial);
        this.shieldMesh.scale.set(2.4, 1.4, 1.1); 
        this.shieldMesh.position.set(-0.15, 0.6, 0);

        this.shieldMesh.visible = false;
        this.add(this.shieldMesh);
    }

    setShieldActive(active) {
        if (this.shieldMesh) {
            this.shieldMesh.visible = active;
        }
    }

    setShieldColor(color) {
        if (this.shieldMaterial && this.shieldMaterial.uniforms) {
            this.shieldMaterial.uniforms.uColor.value.set(color);
        }
    }

    setupKeyboardControls() {
        const handleKeyDown = (e) => {
            this.keys[e.key.toLowerCase()] = true;
        };
        const handleKeyUp = (e) => {
            this.keys[e.key.toLowerCase()] = false;
        };
        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        this._keyDownHandler = handleKeyDown;
        this._keyUpHandler = handleKeyUp;
    }

    update(deltaTime, obstacles = []) {
        if (this.shieldMesh && this.shieldMesh.visible) {
            this.shieldMaterial.uniforms.uTime.value += deltaTime;
        }

        if (this.warningLight && this.warningBulb) {
            this.warningTime += deltaTime;
            const flashValue = (Math.sin(this.warningTime * this.warningFlashSpeed) + 1) / 2;
            const isOn = flashValue > 0.5;
            this.warningLight.intensity = isOn ? this.warningMaxIntensity : 0.0;
            this.warningBulb.material.emissiveIntensity = isOn ? 1.0 : 0.1;
        }

        if (this.engineGlowMaterial) {
            this.engineTime += deltaTime;
            const pulse = Math.sin(this.engineTime * 3.0) * 0.35 + 1.15;
            this.engineGlowMaterial.emissiveIntensity = pulse;
        }

        const accelerateForward = this.keys["w"];
        const decelerateForward = this.keys["s"];
        const rotateLeft = this.keys["a"] || this.keys["arrowleft"];
        const rotateRight = this.keys["d"] || this.keys["arrowright"];
        const moveUp = this.keys["p"];
        const moveDown = this.keys["l"];

        if (accelerateForward) {
            this.forwardSpeed = Math.min(
                this.forwardSpeed + this.speedAcceleration * deltaTime,
                this.maxForwardSpeed
            );
        } else if (decelerateForward) {
            this.forwardSpeed = Math.max(
                this.forwardSpeed - this.speedAcceleration * deltaTime,
                -this.maxForwardSpeed * 0.5
            );
        } else {
            if (this.forwardSpeed > 0)
                this.forwardSpeed = Math.max(
                    this.forwardSpeed - this.speedDeceleration * deltaTime,
                    0
                );
            else if (this.forwardSpeed < 0)
                this.forwardSpeed = Math.min(
                    this.forwardSpeed + this.speedDeceleration * deltaTime,
                    0
                );
        }

        if (rotateLeft) {
            this.rotationVelocity = Math.min(
                this.rotationVelocity + this.rotationAcceleration * deltaTime,
                this.rotationSpeed
            );
        } else if (rotateRight) {
            this.rotationVelocity = Math.max(
                this.rotationVelocity - this.rotationAcceleration * deltaTime,
                -this.rotationSpeed
            );
        } else {
            if (this.rotationVelocity > 0)
                this.rotationVelocity = Math.max(
                    this.rotationVelocity -
                        this.rotationAcceleration * deltaTime,
                    0
                );
            else if (this.rotationVelocity < 0)
                this.rotationVelocity = Math.min(
                    this.rotationVelocity +
                        this.rotationAcceleration * deltaTime,
                    0
                );
        }

        if (moveUp) {
            this.verticalSpeed = Math.min(
                this.verticalSpeed + this.speedAcceleration * deltaTime,
                this.maxVerticalSpeed
            );
        } else if (moveDown) {
            this.verticalSpeed = Math.max(
                this.verticalSpeed - this.speedAcceleration * deltaTime,
                -this.maxVerticalSpeed
            );
        } else {
            if (this.verticalSpeed > 0)
                this.verticalSpeed = Math.max(
                    this.verticalSpeed - this.speedDeceleration * deltaTime,
                    0
                );
            else if (this.verticalSpeed < 0)
                this.verticalSpeed = Math.min(
                    this.verticalSpeed + this.speedDeceleration * deltaTime,
                    0
                );
        }

        const targetRoll = this.rotationVelocity * 2;
        const nextRoll = this.rotation.z + (targetRoll - this.rotation.z) * 0.1;
        const nextRotationY = this.rotation.y + this.rotationVelocity;

        const nextRotationEuler = new THREE.Euler(
            this.rotation.x,
            nextRotationY,
            nextRoll
        );

        const moveDirection = new THREE.Vector3(this.forwardSpeed, 0, 0);
        moveDirection.applyEuler(nextRotationEuler);
        moveDirection.y += this.verticalSpeed;

        const nextPosition = this.position.clone().add(moveDirection);

        const margin = 1;
        nextPosition.x = Math.max(
            this.aquariumBounds.minX + margin,
            Math.min(this.aquariumBounds.maxX - margin, nextPosition.x)
        );
        nextPosition.y = Math.max(
            this.aquariumBounds.minY + margin,
            Math.min(this.aquariumBounds.maxY - margin, nextPosition.y)
        );
        nextPosition.z = Math.max(
            this.aquariumBounds.minZ + margin,
            Math.min(this.aquariumBounds.maxZ - margin, nextPosition.z)
        );

        const rotationMatrix = new THREE.Matrix4().makeRotationFromEuler(
            nextRotationEuler
        );
        let isColliding = false;

        for (const part of this.collisionParts) {
            const testOBB = part.baseObb.clone();

            testOBB.rotation.setFromMatrix4(rotationMatrix);

            const rotatedOffset = part.offset
                .clone()
                .applyEuler(nextRotationEuler);
            testOBB.center.copy(nextPosition).add(rotatedOffset);

            for (const obstacle of obstacles) {
                if (obstacle.obb && testOBB.intersectsOBB(obstacle.obb)) {
                    isColliding = true;
                    break;
                }
            }
            if (isColliding) break;
        }

        if (!isColliding) {
            this.position.copy(nextPosition);
            this.rotation.y = nextRotationY;
            this.rotation.z = nextRoll;
        } else {
            this.forwardSpeed = 0;
            this.verticalSpeed = 0;
            this.rotationVelocity *= 0.5;
        }

        if (this.propeller) {
            this.propeller.rotation.x += this.forwardSpeed * 12.0;
        }
    }
}

export { MySubmarine };