# SGI 2025/2026 - PW2

## Group T01G05

| Name             | Number    | E-Mail             | Distribution of Work |
| ---------------- | --------- | ------------------ | -------------------- | 
| Luís Fiunte      | 202208819 | up202208819@up.pt  | 33%                  |
| João Guedes      | 202108711 | up202108711@up.pt  | 33%                  |
| Francisco Moura  | 202208750 | up202208750@up.pt  | 33%                  |

----

## GUI Controls Reference



This document describes each control available in the GUI and explains what it does and how it affects the application.



---



### Display Settings



Controls related to rendering modes, debugging visuals, and scene helpers.



#### Wireframe Mode

- Toggles wireframe rendering for scene meshes.

- Useful for debugging geometry and mesh topology.

#### Show Collision Boxes

- Shows or hides collision bounding boxes and helpers.

- Helps visualize collision detection areas.

#### BVH Collision Optimization

- Enables or disables BVH-based collision optimization.

- Improves collision performance for complex scenes.

#### Show Axis

- Toggles the visibility of the world axis helper.

- Useful for orientation and debugging spatial alignment.

---



### Periscope HUD



Controls for the submarine periscope visual overlay (only visible if enabled).

#### Lens Dirt Intensity

- Adjusts the strength of scratch and dirt effects on the periscope lens.

- Simulates wear and environmental grime.

---



### Depth of Field (Free-Fly & Submarine)



Post-processing depth-of-field controls for supported camera modes.

#### Focus Distance

- Sets the distance at which objects appear in sharp focus.

#### Aperture (Blur Intensity)

- Controls the strength of background and foreground blur.

- Lower values result in sharper images.

#### Max Blur

- Sets the maximum blur intensity allowed by the DoF effect.

---



### Camera Perspectives



Controls for selecting and configuring camera views.

#### Camera Type

- Switches between predefined camera perspectives:

  - Perspective

  - Left

  - Top

  - Front

  - Free-Fly

  - Underwater

  - Aquarium View

  - Submarine

#### Camera Distance (LOD)

- Adjusts camera distance presets.

- Influences level-of-detail (LOD) selection.

#### Position Control

Manual control of the active camera’s position.

##### X Position

- Moves the camera along the X-axis.

##### Y Position

- Moves the camera along the Y-axis.

##### Z Position

- Moves the camera along the Z-axis.

---



### Flocking Behavior



Controls for fish/boid movement, behavior tuning, and optimization.

#### Optimization (BVH/Grid)

##### Use BVH Optimization

- Enables BVH acceleration for neighbor searches.

##### Show BVH Visuals

- Displays BVH debug visualization either with BVH Optimization turned on or off (showing the difference between the two)

- Automatically hides visuals when disabled.

---



#### Movement Parameters



##### Max Speed

- Sets the maximum velocity of each boid.

##### Max Force

- Limits the maximum steering force applied to boids.

##### Perception Radius

- Radius within which boids detect neighbors.

- Also affects spatial grid cell size.

##### Avoidance Radius

- Radius used for short-range collision avoidance.

- Typically smaller than perception radius.

##### Predator Avoidance

- Radius used to detect and avoid predators (sharks, submarine)

---



#### Flocking Weights



##### Separation Weight

- Controls how strongly boids avoid crowding neighbors.

##### Alignment Weight

- Controls how strongly boids align their direction with neighbors.

##### Cohesion Weight

- Controls how strongly boids move toward the group center.

---



#### Boid Management



##### Boid Count

- Sets the total number of boids in the scene.

- Automatically adds or removes boids to match the target count.

##### Reset Positions

- Reinitializes all boids to random positions.

##### Add Boid

- Adds a single new boid to the flock.

##### Remove Boid

- Removes a randomly selected boid from the flock.

---



### Submarine Controls



Controls specific to the submarine entity and its effects.

#### Energy Shield

- Toggles the submarine’s energy shield on or off.

#### Shield Color

- Changes the color of the energy shield.

---



#### Headlight (SpotLight)



Controls for the submarine’s front spotlight.

##### Color

- Sets the spotlight color.

##### Intensity

- Controls brightness of the spotlight.

##### Distance

- Sets how far the light reaches.

##### Attenuation (Decay)

- Controls how light intensity falls off with distance.

---



#### Warning Light



Controls for the submarine’s warning/emergency light.

##### Flash Frequency

- Controls how fast the warning light flashes.

##### Intensity

- Sets the maximum brightness of the warning light.

##### Distance

- Sets the effective range of the warning light.

##### Attenuation (Decay)

- Controls light falloff over distance.

---



### Particle Systems



Controls related to particle effects.

#### Bubble LOD

- Displays the current level-of-detail status for bubble particles.

- Read-only indicator used for debugging and performance monitoring.





## Project information

The scene is designed as a self-contained digital aquarium, essentially functioning like a living snowglobe where all action takes place within a defined box. By constraining the environment to these specific boundaries, the project creates an intimate, miniature diorama where flocking fish, rising bubbles, and swaying plants remain focused within a visible volume rather than stretching into an infinite ocean.

The fish implementation relies on a hierarchical class structure starting with MyFish, which procedurally generates a parameterized low-poly body mesh with independently pivoted fins. This visual base is extended by MyAnimatedFish to introduce skeletal animation, utilizing a two-bone system that keeps the body static while deforming the tail vertices with a sine wave to simulate swimming. These animated models are then driven by two distinct movement controllers: MyKeyframeFish navigates specific routes using interpolated keyframes while dynamically steering around obstacles using Oriented Bounding Boxes, and MyBoid enables autonomous schooling behavior through flocking algorithms—separation, alignment, and cohesion—that are optimized via a spatial grid to efficiently handle interactions with neighbors, predators, and aquarium boundaries.

The scene's environment is grounded by a sandy terrain generated from a plane geometry modified by sine-wave height displacement and detailed with procedurally generated displacement maps for fine ripples. Scattered across this seabed are clusters of dodecahedron-based rocks that feature procedural bump maps and automatically adjust their vertical positions to sit correctly on the uneven terrain. The underwater flora consists of branching corals grown via stochastic L-systems and continuous kelp strands formed using lathe geometry, both of which utilize custom vertex shaders to perform efficient, GPU-based swaying animations. A unique "Sunken TV" prop adds distinct character by mapping an HTML5 video element to a mesh using a dynamic video texture. The atmosphere is further enhanced by multiple particle systems, including drifting marine snow, static and rising bubbles that utilize Level of Detail (LOD) optimization, and physics-based sand puffs that simulate sediment disturbance with gravity and drag effects.

The submarine is a controllable, hierarchical THREE.Group constructed from geometric primitives—cylinders for the hull, spheres for caps, and rivets—textured with materials that simulate weathered gold and blue metal with emissive engine glows. Its movement logic employs physics-based acceleration, drag, and banking for smooth navigation, while collision detection is handled by precise Oriented Bounding Boxes (OBB) that independently track the main hull and conning tower to prevent clipping through environmental obstacles. The vessel is equipped with functional dynamic components, including a rotating propeller, a spotlight with shadow mapping, and a pulsating warning light driven by a sine-wave timer. Immersion is enhanced by a MyPeriscopeEffect post-processing class that utilizes EffectComposer to apply a circular mask, lens scratches, crosshairs, and Bokeh depth-of-field blur, simulating a view through the submarine's optics. Additionally, a custom shader renders a protective energy shield using additive blending and vertex manipulation for a transparent, glowing defense mechanism.

The shaders bring the scene to life by offloading complex visual effects to the GPU. The Periscope shader simulates a digital optical interface by applying a green tint, a circular vignette mask, scanlines, and text overlays to the camera feed. The Seaweed and Coral shaders act as "wind" simulators, using sine waves to physically distort the top vertices of the models, causing them to sway realistically in the underwater current without needing manual animation. Finally, the Shield shader utilizes a Fresnel effect to create a sci-fi force field, making the bubble transparent in the center but glowing intensely at the edges while pulsing rhythmically.

Week 1:

![week1](screenshots/week1.png)

Week 2:

![week2](screenshots/week2.png)

Week 3:

![week3](screenshots/week3.png)

Week 4-5:

![week45](screenshots/week4-5.png)

Week 6:

![week6](screenshots/week6.png)

Week 7:

![week7](screenshots/week7.png)

Week 8:

![week8](screenshots/week8.png)

Week 9:

![week91](screenshots/week9.png)
![week92](screenshots/week9-2.png)

Week 10:

![week10](screenshots/week10.png)

----
## Issues/Problems

Although we implemented all the required features for this project, this section highlights certain requirement caveats and explains our approach and reasoning for addressing them.

### Implementation Analysis: Acceleration & BVH Strategies

We implemented a **Hybrid Acceleration Strategy**. While the assignment suggested a uniform BVH approach, we distinguished between **Dynamic Entities** (Boids, Fish, Submarine) and **Static Environment** (Rocks, Corals) to maximize performance.

Here is the breakdown of the implementation decisions and the reasoning behind them:

#### 1. Handling Dynamic Entities: Spatial Grid vs. BVH
**The Prompt Requirement:**
> "The BVH should consider bounding boxes for the submarine... and the individual boids... to accelerate flocking computations."

**Our Implementation (`MySpatialGrid` class):**
Instead of using a hierarchical tree (BVH) for the flocking fish, we implemented a **Spatial Partitioning Grid** (HashMap).

* **How it works:** We divide the 3D space into cubes of size `5.0`. Every frame, we calculate which "cell" a fish belongs to based on its $(x,y,z)$ coordinates and store it in a `Map`. When a fish needs to find neighbors, it only looks at its own cell and the immediately adjacent cells.
* **Why we did this:**
    * **Performance cost of BVH:** A standard BVH (`three-mesh-bvh`) is excellent for static geometry. However, for objects that move every single frame (like flocking fish), the BVH tree would need to be rebuilt or refitted 60 times a second. This is computationally expensive.
    * **Efficiency of Grids:** For flocking algorithms where agents are generally uniform in size and distributed across space, spatial hashing is often $O(1)$ for insertion and lookup, making it significantly faster than tree traversal for neighbor selection.

#### 2. Handling Static Environment: Merged Geometry BVH
**The Prompt Requirement:**
> "Integrate a Bounding Volume Hierarchy (BVH) structure... to efficiently index scene objects."

**Our Implementation (`MyContents.js` -> `buildStaticBVH`):**
We utilized the `three-mesh-bvh` library specifically for the static environment (Rocks, Corals, Seaweed).

* **How it works:**
    1.  We collect the geometry of all static obstacles (`rocks`, `corals`, `seaweed`).
    2.  We use `BufferGeometryUtils.mergeGeometries` to combine them into one single, massive "collision mesh."
    3.  We call `computeBoundsTree()` on this merged geometry.
* **Why we did this:**
    * **Raycasting limit:** Without acceleration, checking for collisions against 50 rocks and 100 corals requires looping through every single object.
    * **Unified Query:** By merging them and building one BVH, we only perform **one** intersection check against a highly optimized tree structure. This drastically reduces the CPU load for raycasting (picking) and collision detection.

#### 3. Collision Detection: OBB vs. BVH Optimization
**The Prompt Requirement:**
> "Switching between the BVH-based and the exhaustive/brute-force implementation."

**Our Implementation (`checkCollision` method):**
We implemented a toggle controlled by `this.bvhCollisionOptimization`.

* **Brute-Force (Optimization OFF):** The code iterates through the `this.staticObstacles` array. It performs a loop checking `candidateOBB.intersectsOBB(obstacle.obb)` against every single rock in the scene.
* **BVH (Optimization ON):** The code skips the loop. It creates a temporary Box3 for the candidate and runs `this.bvhStaticMesh.geometry.boundsTree.intersectsBox(...)`.
* **Why we did this:** This creates a clear, observable difference in performance complexity ($O(N)$ vs $O(\log N)$), fulfilling the requirement to demonstrate the value of the acceleration structure.

#### 4. Object Picking: Accelerated Raycasting
**The Prompt Requirement:**
> "Integrate the BVH into an object selection process (picking)..."

**Our Implementation (`MyContents.js` patch):**
We patched the core Three.js raycasting logic as intended in the requirements:
```javascript
THREE.Mesh.prototype.raycast = acceleratedRaycast;
```


### Optimization Analysis: Stochastic L-System Corals

We implemented a **Stochastic L-System** to generate organic-looking corals. A standard L-System is deterministic (always the same output), but we injected `Math.random()` into the interpretation phase to make every coral unique.

Crucially, procedural generation often leads to a "vertex explosion." A simple 4-iteration system can easily generate thousands of branches. To prevent the application from crashing due to millions of vertices, we applied three aggressive optimization layers: **Geometry Merging**, **Polygon Reduction**, and **GPU Offloading**.

#### 1. The Stochastic L-System Logic
Instead of a complex string-replacement grammar for randomness, we used a fixed axiom expansion but a randomized (stochastic) **interpretation**.

* **Axiom Expansion:** We start with "A" and expand it using the rule `A -> B[-A][+A]A`.
    * `[` and `]` save and restore position (branching).
    * `+` and `-` rotate (turn).
    * `A` and `B` draw geometry.
* **Stochastic Interpretation:** When the code reads a symbol (like `+` or `A`), it doesn't do the exact same thing every time.
    * **Random Angles:** Instead of turning exactly 30°, it turns `30° + random(-10° to 10°)`. [Image of L-system fractal generation]
    * **Organic Twist:** We added random "yaw" and "twist" to the turtle graphics cursor so branches don't look like perfect mathematical fractals.
    * **Decay:** Length and thickness decay randomly (`currentLength *= 0.7 + Math.random() * 0.3`), ensuring the coral gets thinner towards the tips naturally.

#### 2. The "Million Vertex" Fix: Geometry Merging
This is the single most important optimization.
* **The Problem:** In a naive implementation, every single branch segment (cylinder) and every polyp (sphere) is a separate `THREE.Mesh`. If a coral has 2,000 segments, that is 2,000 draw calls per frame. With 50 corals, that's 100,000 draw calls. The CPU chokes trying to talk to the GPU.
* **The Solution (`mergeGeometries`):**
    1.  We generate the geometry for a segment.
    2.  We apply the transformation matrix (position/rotation) **directly to the geometry vertices** (`segmentGeometry.applyMatrix4(matrix)`).
    3.  We push this raw geometry data into an array `segmentGeometries`.
    4.  Finally, we use `BufferGeometryUtils.mergeGeometries` to combine them all into **one single mesh**.
    * **Result:** 1 Coral = 1 Draw Call (down from thousands). [Image of 3d mesh geometry merging]

#### 3. Aggressive Poly-Count Reduction
We drastically reduced the quality of individual components because, when viewed as a group, the detail is lost anyway.

* **Low-Poly Cylinders:**
    ```javascript
    new THREE.CylinderGeometry(..., 5, 1);
    ```
    We used only **5 radial segments**. A standard cylinder has 8-32. Since the corals are thin, 5 is enough to look round from a distance, reducing vertex count by ~80%.
* **Low-Poly Polyps:**
    ```javascript
    new THREE.SphereGeometry(..., 4, 3);
    ```
    The polyps (little bumps) are extremely low poly (almost pyramid-shaped).
* **Conditional Spawning:**
    ```javascript
    if (thickness > 0.05 && Math.random() > 0.5)
    ```
    We don't spawn polyps on the tiniest branches where they wouldn't be seen, and we only spawn them 50% of the time even on valid branches.

#### 4. GPU-Based Animation (Shader Offloading)
Animating thousands of vertices on the CPU (looping through arrays and updating positions) is slow.
* **The Solution:** We verify in `update()` that we only change **one float**: `uTime`.
* **Vertex Shader:** The swaying motion (sine wave simulation) happens entirely on the GPU in the vertex shader. The CPU does zero work for the animation physics.

```javascript
// The only CPU work done per frame for the entire coral
this.sharedMaterial.uniforms.uTime.value = this.animationTime;
```