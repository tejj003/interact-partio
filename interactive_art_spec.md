# Specification: "Ethereal Echoes" - Interactive Particle Art

## 1. Project Overview
**Title:** Ethereal Echoes
**Type:** Interactive Optical Flow Particle System
**Medium:** Web-based (HTML5 Canvas / WebGL) or Creative Coding Framework (Processing/p5.js)
**Input:** Webcam / Video Feed

## 2. Artistic Concept
The piece functions as a "digital mirror" that dissolves the viewer's reflection into a fluid, ethereal substance. Instead of a direct video feed, the viewer sees themselves composed of thousands of living particles. When the viewer remains still, the image is static but buzzing with potential energy. When the viewer moves, they disturb the field, creating swirling currents and turbulent wakes, effectively "painting" the air with their motion.

## 3. Visual Design

### 3.1. The Particles
- **Count:** High density (2,000 - 10,000 particles depending on performance).
- **Appearance:** Small, luminescent circles or soft-glow sparks.
- **Color Palette:**
  - *Base:* Cool blues, teals, and deep purples (#0F2027, #203A43, #2C5364).
  - *Highlight:* Bright cyan or magenta when moving fast.
  - *Option:* Particles can inherit the color from the underlying video pixel but with increased saturation and brightness.
- **Opacity:** Semi-transparent, allowing for additive blending (glowing effect where particles overlap).

### 3.2. Background
- Deep black or very dark charcoal to maximize contrast and the "glowing" effect of particles.
- Slight vignette to focus attention on the center.

## 4. Interaction Mechanics

### 4.1. Motion Detection (Optical Flow)
- The system analyzes the webcam feed to calculate **Optical Flow**.
- It compares the current frame with the previous frame to determine the direction and magnitude of movement for each pixel grid section.
- This vector field applies forces to the particles.

### 4.2. Particle Behavior
- **Spawn/Reset:** Particles are distributed across the canvas. If a particle drifts off-screen or loses enough "energy", it resets to a random position or a position based on edge detection of the viewer's silhouette.
- **Physics:**
  - *Friction:* Particles naturally slow down over time to prevent chaos.
  - *Repulsion/Attraction:* High movement repels particles (scattering them) or drags them along (flow lines).
- **Idle State:** When no motion is detected, particles drift slowly in a Perlin noise field (gentle, wind-like movement).
- **Active State:** When motion is detected, the force of the movement overrides the gentle drift. Fast movements create trails.

## 5. Technical Architecture

### 5.1. Tech Stack Recommendation
- **Language:** JavaScript (ES6+)
- **Library:** **p5.js** (for ease of prototyping) or **Three.js** (for high-performance WebGL particles).
- **Physics Engine:** Custom Euler integration (keeping it lightweight).

### 5.2. Key Variables
- `particleCount`: Number of particles.
- `flowResolution`: The grid size for motion detection (e.g., every 10th pixel).
- `speedMultiplier`: How much the webcam motion affects particle velocity.
- `decayRate`: How quickly the movement force fades.

## 6. Functional Requirements
1.  **Camera Access:** The application must request and successfully access the user's webcam.
2.  **Responsiveness:** Canvas must resize to fit the browser window.
3.  **Video Hiding:** The raw webcam video element should be hidden or rendered invisible, only the effect is shown.
4.  **Performance Check:** If frame rate drops below 30FPS, automatically reduce particle count.

## 7. User Experience (UX)
1.  **Start Screen:** "Allow Camera Access to Begin Interaction."
2.  **Interaction:** Immediate feedback. Wave a hand -> Particles scatter/swirl.
3.  **Instruction:** No text needed after start; the mirror mechanic is intuitive.

## 8. Development Roadmap (Phases)
1.  **Phase 1:** Setup webcam feed and basic canvas.
2.  **Phase 2:** Implement Optical Flow algorithm (grid-based motion calculation).
3.  **Phase 3:** Create Particle class with physics (position, velocity, acceleration).
4.  **Phase 4:** Connect Optical Flow vectors to Particle acceleration.
5.  **Phase 5:** Polish visuals (color, blending modes, trail effects).
