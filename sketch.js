let video;
let previousPixels;
let particles = [];
let flowField;
let gridScale = 10; // Resolution of the flow field
let cols, rows;
let videoInitialized = false;

const PARTICLE_COUNT = 5000;
const NOISE_SCALE = 0.1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  
  // Setup Video
  // We use a callback to know when video is ready
  video = createCapture(VIDEO, function() {
      videoInitialized = true;
      console.log("Video initialized");
  });
  video.size(width / gridScale, height / gridScale);
  video.hide();
  
  cols = floor(width / gridScale);
  rows = floor(height / gridScale);
  
  flowField = new Array(cols * rows);
  
  // Initialize Particles
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push(new Particle());
  }
  
  background(0);
}

function draw() {
  // Semi-transparent background for trail effect
  noStroke();
  // Higher opacity (60) to fade trails faster, making the current shape clearer
  fill(0, 60); 
  rect(0, 0, width, height);
  
  // Debug info if video not ready
  if (!videoInitialized) {
      fill(255);
      noStroke(); // Ensure no stroke on text
      textAlign(CENTER);
      textSize(20);
      text("Waiting for camera... (Allow access)", width/2, height/2);
  }

  calculateFlow();
  
  for (let i = 0; i < particles.length; i++) {
    particles[i].follow(flowField);
    particles[i].update();
    particles[i].edges();
    particles[i].show();
  }
}

function calculateFlow() {
  // Always calculate the base noise field so particles move even without camera
  let yoff = 0;
  for (let y = 0; y < rows; y++) {
    let xoff = 0;
    for (let x = 0; x < cols; x++) {
      let vectorIndex = x + y * cols;
      
      // Base flow (Perlin noise)
      let angle = noise(x * NOISE_SCALE, y * NOISE_SCALE, frameCount * 0.005) * TWO_PI * 2;
      let v = p5.Vector.fromAngle(angle);
      v.setMag(0.5); // Idle drift
      
      flowField[vectorIndex] = v;
    }
  }

  // If video is ready, calculate optical flow and OVERRIDE/ADD to the base field
  if (videoInitialized) {
    calculateOpticalFlowLogic();
  }
}

function calculateOpticalFlowLogic() {
  video.loadPixels();
  if (video.pixels.length > 0) {
    if (previousPixels && previousPixels.length === video.pixels.length) {
       let vW = video.width;
       let vH = video.height;
       
       if (vW > 0 && vH > 0) {
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              
              let vx = floor(map(x, 0, cols, 0, vW));
              let vy = floor(map(y, 0, rows, 0, vH));
              
              vx = constrain(vx, 0, vW - 1);
              vy = constrain(vy, 0, vH - 1);
              
              let index = (vx + vy * vW) * 4;
              
              let r = video.pixels[index];
              let g = video.pixels[index + 1];
              let b = video.pixels[index + 2];
              let bright = (r + g + b) / 3;
              
              let pr = previousPixels[index];
              let pg = previousPixels[index + 1];
              let pb = previousPixels[index + 2];
              let pBright = (pr + pg + pb) / 3;
              
              let diff = Math.abs(bright - pBright);
              
              if (diff > 15) {
                 let vectorIndex = x + y * cols;
                 let baseAngle = flowField[vectorIndex].heading();
                 
                 let motionAngle = baseAngle + (diff / 255) * TWO_PI;
                 let motionForce = p5.Vector.fromAngle(motionAngle);
                 
                 let forceMag = map(diff, 15, 120, 10, 30);
                 motionForce.setMag(forceMag);
                 
                 flowField[vectorIndex] = motionForce;
              }
            }
          }
       }
    }
    
    if (!previousPixels || previousPixels.length !== video.pixels.length) {
        previousPixels = new Uint8Array(video.pixels);
    } else {
        previousPixels.set(video.pixels);
    }
  }
}

class Particle {
  constructor() {
    this.pos = createVector(random(width), random(height));
    this.target = createVector(random(width), random(height)); // Target position based on brightness
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.maxSpeed = 12; 
    
    // Color properties
    this.baseColor = color(0, 255, 255);
    this.prevPos = this.pos.copy();
    this.alpha = 255;
  }
  
  follow(vectors) {
    let x = floor(this.pos.x / gridScale);
    let y = floor(this.pos.y / gridScale);
    
    // Mirroring: Flip X coordinate when looking up flow
    let mirroredX = cols - 1 - x;
    
    let index = mirroredX + y * cols;
    
    // 1. OPTICAL FLOW FORCE (Motion)
    if (index >= 0 && index < vectors.length && vectors[index]) {
        let force = vectors[index];
        this.applyForce(force);
    }

    // 2. SHAPE FORMATION (Strict)
    if (videoInitialized && video.pixels.length > 0) {
         // Check current position brightness
         let px = floor(map(mirroredX, 0, cols, 0, video.width));
         let py = floor(map(y, 0, rows, 0, video.height));
         
         // Safe sampling
         px = constrain(px, 0, video.width - 1);
         py = constrain(py, 0, video.height - 1);
         let pIndex = (px + py * video.width) * 4;
         
         let r = video.pixels[pIndex];
         let g = video.pixels[pIndex + 1];
         let b = video.pixels[pIndex + 2];
         let bright = (r + g + b) / 3;
         this.baseColor = color(r, g, b);

         // Strict Shape Logic:
         // If we are in the dark (< threshold), we are "lost".
         // We must find a bright spot immediately.
         let threshold = 40; 
         
         if (bright < threshold) {
            // Try to respawn in a valid spot (Rejection Sampling)
            // Attempt 10 times to find a bright pixel
            let found = false;
            for(let i=0; i<10; i++) {
                let rx = floor(random(video.width));
                let ry = floor(random(video.height));
                let rIdx = (rx + ry * video.width) * 4;
                let rb = (video.pixels[rIdx] + video.pixels[rIdx+1] + video.pixels[rIdx+2]) / 3;
                
                if (rb > threshold) {
                    // Found a bright spot! Teleport there.
                    // Must map back to screen coordinates
                    // Since mirroredX = cols - 1 - x, we reverse logic roughly
                    // But easiest is just map video -> screen (ignoring mirror for sampling, fixing later)
                    // Actually, we need to respect the mirror of the display.
                    // video x --> mirrored screen x
                    // screen x = width - map(video x)
                    
                    let sx = map(rx, 0, video.width, width, 0); // Mirrored mapping
                    let sy = map(ry, 0, video.height, 0, height);
                    
                    this.pos.set(sx, sy);
                    this.prevPos.set(sx, sy);
                    this.vel.set(0,0); // Stop moving
                    found = true;
                    break;
                }
            }
            // If still not found (empty room?), just drift
            if(!found) {
                // drift or random walk
                let randomForce = p5.Vector.random2D();
                randomForce.mult(0.5); 
                this.applyForce(randomForce);
            }
         } else {
             // We are ON the person.
             // Apply strong friction to hold the shape clearly
             this.vel.mult(0.5); 
         }
    }
  }
  
  applyForce(force) {
    this.acc.add(force);
  }
  
  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.mult(0);
    
    // Decay velocity (friction)
    this.vel.mult(0.95);
  }
  
  edges() {
    if (this.pos.x > width) {
        this.pos.x = 0;
        this.updatePrev();
    }
    if (this.pos.x < 0) {
        this.pos.x = width; 
        this.updatePrev();
    }
    if (this.pos.y > height) {
        this.pos.y = 0;
        this.updatePrev();
    }
    if (this.pos.y < 0) {
        this.pos.y = height;
        this.updatePrev();
    }
  }
  
  updatePrev() {
      this.prevPos.x = this.pos.x;
      this.prevPos.y = this.pos.y;
  }

  show() {
    // Add additive blending for glow effect
    blendMode(ADD);
    
    let speed = this.vel.mag();
    
    // Visual feedback for interaction:
    // If fast (being pushed by motion), turn white/bright and get thicker
    if (speed > 2) {
       stroke(255, 255, 255); 
       strokeWeight(map(speed, 2, this.maxSpeed, 2, 5));
    } else {
       stroke(this.baseColor);
       strokeWeight(2);
    }

    // Check distance to handle stationary particles
    let d = dist(this.pos.x, this.pos.y, this.prevPos.x, this.prevPos.y);
    if (d < 1) {
        // Draw a point if not moving
        point(this.pos.x, this.pos.y);
    } else {
        // Draw a line from previous position to smooth movement
        line(this.pos.x, this.pos.y, this.prevPos.x, this.prevPos.y);
    }
    
    this.updatePrev();
    blendMode(BLEND); // Reset blend mode
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  cols = floor(width / gridScale);
  rows = floor(height / gridScale);
  video.size(cols, rows); // Resize video input match grid
  flowField = new Array(cols * rows);
}