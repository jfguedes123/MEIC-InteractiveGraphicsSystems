import * as THREE from "three";

/**
 * MyFish is a container (THREE.Object3D) with a body mesh and animated fins.
 * The body is built from parameterized vertices, and fins (dorsal + belly) are
 * separate sub-objects that can be animated independently.
 */
class MyFish extends THREE.Object3D {
    constructor(
        app,
        x0,
        y0,
        z0,
        x1,
        y1,
        z1,
        x2,
        y2,
        z2,
        x3,
        y3,
        z3,
        x4,
        y4,
        z4,
        x5,
        y5,
        z5,
        x6,
        y6,
        z6,
        x7,
        y7,
        z7,
        x8,
        y8,
        z8,
        opts = {}
    ) {
        super();
        this.app = app;

        this.p0 = new THREE.Vector3(x0, y0, z0);
        this.p1 = new THREE.Vector3(x1, y1, z1);
        this.p2 = new THREE.Vector3(x2, y2, z2);
        this.p3 = new THREE.Vector3(x3, y3, z3);
        this.p4 = new THREE.Vector3(x4, y4, z4);
        this.p5 = new THREE.Vector3(x5, y5, z5);
        this.p6 = new THREE.Vector3(x6, y6, z6);
        this.p7 = new THREE.Vector3(x7, y7, z7);
        this.p8 = new THREE.Vector3(x8, y8, z8);

        // Build the body (includes tail)
        const { bodyMesh, spanX, spanY, minX, maxY } = this.buildBodyMesh(opts);
        this.bodyMesh = bodyMesh;
        this.bodyMesh.castShadow = true;
        this.add(this.bodyMesh);

        this.createFins({ spanX, spanY, minX, maxY }, opts);
    }

    /**
     * Builds the fish geometry (body + tail) as a BufferGeometry mesh.
     */
    buildBodyMesh(opts = {}) {
        const triangles = [
            [this.p0, this.p1, this.p2], // face a
            [this.p2, this.p3, this.p0], // face b
            [this.p0, this.p3, this.p4], // face c
            [this.p0, this.p4, this.p1], // face d
            [this.p1, this.p5, this.p2], // body a
            [this.p2, this.p5, this.p3], // body b
            [this.p3, this.p5, this.p4], // body c
            [this.p4, this.p5, this.p1], // body d
            [this.p5, this.p6, this.p7], // tail a
            [this.p5, this.p8, this.p6], // tail b
        ];

        const positions = [];
        const normals = [];
        const uvs = [];

        const allPoints = [
            this.p0,
            this.p1,
            this.p2,
            this.p3,
            this.p4,
            this.p5,
            this.p6,
            this.p7,
            this.p8,
        ];
        let minX = Number.POSITIVE_INFINITY,
            maxX = Number.NEGATIVE_INFINITY,
            minY = Number.POSITIVE_INFINITY,
            maxY = Number.NEGATIVE_INFINITY;

        for (const p of allPoints) {
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
        }
        const spanX = maxX - minX || 1;
        const spanY = maxY - minY || 1;

        for (const tri of triangles) {
            positions.push(
                ...tri[0].toArray(),
                ...tri[1].toArray(),
                ...tri[2].toArray()
            );

            const vA = tri[1].clone().sub(tri[0]);
            const vB = tri[2].clone().sub(tri[0]);
            const normal = new THREE.Vector3(
                vA.y * vB.z - vB.y * vA.z,
                vB.x * vA.z - vA.x * vB.z,
                vA.x * vB.y - vB.x * vA.y
            ).normalize();
            normals.push(
                ...normal.toArray(),
                ...normal.toArray(),
                ...normal.toArray()
            );

            const toUV = (p) => [(p.x - minX) / spanX, (p.y - minY) / spanY];
            const uv0 = toUV(tri[0]);
            const uv1 = toUV(tri[1]);
            const uv2 = toUV(tri[2]);
            uvs.push(...uv0, ...uv1, ...uv2);
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
            "position",
            new THREE.BufferAttribute(new Float32Array(positions), 3)
        );
        geometry.setAttribute(
            "normal",
            new THREE.BufferAttribute(new Float32Array(normals), 3)
        );
        geometry.setAttribute(
            "uv",
            new THREE.BufferAttribute(new Float32Array(uvs), 2)
        );

        const materialParams = {
            color: opts.color ?? "#ff8844",
            specular: "#555555",
            emissive: "#000000",
            shininess: opts.shininess ?? 60,
            side: THREE.DoubleSide,
        };

        if (opts.textureUrl) {
            const tex = new THREE.TextureLoader().load(opts.textureUrl);
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            materialParams.map = tex;
        }
        const material = new THREE.MeshPhongMaterial(materialParams);

        return {
            bodyMesh: new THREE.Mesh(geometry, material),
            spanX,
            spanY,
            minX,
            maxY,
        };
    }

    /**
     * Creates a simple triangle geometry from three points
     */
    triangleGeometry(a, b, c) {
        const geom = new THREE.BufferGeometry();
        const pos = new Float32Array([
            a.x,
            a.y,
            a.z,
            b.x,
            b.y,
            b.z,
            c.x,
            c.y,
            c.z,
        ]);
        geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));

        // Compute face normal
        const vA = new THREE.Vector3().subVectors(b, a);
        const vB = new THREE.Vector3().subVectors(c, a);
        const normal = new THREE.Vector3().crossVectors(vA, vB).normalize();
        const normals = new Float32Array([
            normal.x,
            normal.y,
            normal.z,
            normal.x,
            normal.y,
            normal.z,
            normal.x,
            normal.y,
            normal.z,
        ]);
        geom.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
        return geom;
    }

    /**
     * Creates a material for fins with slight transparency
     */
    finMaterial(baseColor, shininess = 40, opacity = 0.95) {
        const color = new THREE.Color(baseColor);
        return new THREE.MeshPhongMaterial({
            color,
            specular: "#555555",
            emissive: "#000000",
            shininess,
            side: THREE.DoubleSide,
            transparent: true,
            opacity,
        });
    }

    /**
     * Creates dorsal fin (top) and belly fins (bottom left and right)
     * Each fin is a separate sub-object with its own pivot point for animation
     */
    createFins(bounds, opts) {
        const { spanX, spanY, minX, maxY } = bounds;

        // Get base color from parent fish body
        const baseColor = this.bodyMesh.material.color?.getHex
            ? this.bodyMesh.material.color.getHex()
            : opts.color ?? "#ff8844";
        const finMat = this.finMaterial(baseColor);

        const dorsalHeight = 0.4 * spanY;
        // Pivot at midpoint of p2 and p5 so base spans exactly that segment
        const dorsalMid = new THREE.Vector3()
            .addVectors(this.p2, this.p5)
            .multiplyScalar(0.5);
        this.dorsalFinPivot = new THREE.Object3D();
        this.dorsalFinPivot.position.copy(dorsalMid);

        // Define dorsal fin vertices relative to pivot
        this.dorsalFin0 = new THREE.Vector3().subVectors(this.p2, dorsalMid); // base at p2
        this.dorsalFin1 = new THREE.Vector3().subVectors(this.p5, dorsalMid); // base at p5
        this.dorsalFin2 = new THREE.Vector3(0, dorsalHeight, 0); // apex above

        const dorsalGeom = this.triangleGeometry(
            this.dorsalFin0,
            this.dorsalFin1,
            this.dorsalFin2
        );
        const dorsalFinMesh = new THREE.Mesh(dorsalGeom, finMat);
        dorsalFinMesh.castShadow = true;
        this.dorsalFinPivot.add(dorsalFinMesh);
        this.add(this.dorsalFinPivot);

        const bellyWidth = 0.35 * spanX;
        // Pivot at midpoint of p4 and p5 so base spans exactly that segment
        const bellyMid = new THREE.Vector3()
            .addVectors(this.p4, this.p5)
            .multiplyScalar(0.5);

        this.bellyFinLPivot = new THREE.Object3D();
        this.bellyFinLPivot.position.copy(bellyMid);

        this.bellyLft0 = new THREE.Vector3().subVectors(this.p4, bellyMid);
        this.bellyLft1 = new THREE.Vector3().subVectors(this.p5, bellyMid);
        this.bellyLft2 = new THREE.Vector3(0, -0.5, bellyWidth / 2);

        const bellyGeomL = this.triangleGeometry(
            this.bellyLft0,
            this.bellyLft1,
            this.bellyLft2
        );
        const bellyFinLMesh = new THREE.Mesh(bellyGeomL, finMat);
        bellyFinLMesh.castShadow = true;
        this.bellyFinLPivot.add(bellyFinLMesh);
        this.add(this.bellyFinLPivot);

        this.bellyFinRPivot = new THREE.Object3D();
        this.bellyFinRPivot.position.copy(bellyMid);

        this.bellyRgt0 = this.bellyLft0.clone();
        this.bellyRgt1 = this.bellyLft1.clone();
        this.bellyRgt2 = new THREE.Vector3(0, -0.5, -bellyWidth / 2);

        const bellyGeomR = this.triangleGeometry(
            this.bellyRgt0,
            this.bellyRgt1,
            this.bellyRgt2
        );
        const bellyFinRMesh = new THREE.Mesh(bellyGeomR, finMat);
        bellyFinRMesh.castShadow = true;
        this.bellyFinRPivot.add(bellyFinRMesh);
        this.add(this.bellyFinRPivot);
    }
}

export { MyFish };
