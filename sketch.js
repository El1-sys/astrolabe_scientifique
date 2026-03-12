/**
 * ASTROLABE SCIENTIFIQUE v14.1
 * Instrument de mesure et d'exploration temporelle.
 * [FLECHES] +/- 1 jour | [R] Retour date cible | [T] Flux
 */

const ORBITS = {
  SOL: 365.25, MER: 87.97, VEN: 224.7, TER: 365.25,
  LUN: 27.32, MAR: 686.98, JUP: 4332.59, SAT: 10759.22, 
  URA: 30685.4, NEP: 60189, PLU: 90560
};

let step = 0;
let targetData = { date: "", hour: "" };
let inputBuffer = "";
let isInitialized = false;
let planetaryNodes = [];
let timeOffset = 0; 
let isTimeFlowing = false;
let isGeocentric = true; 
let isTattooMode = false;
let currentSeasonColor = [255, 255, 255];
let donateBtn;

function setup() {
  createCanvas(windowWidth, windowHeight);
  noCursor();
  textFont('Courier New');
  
  donateBtn = createA('https://larrouturouemmanuel.blogspot.com/p/blog-page_12.html', 'Soutenir le projet', '_blank');
  donateBtn.position(width - 150, height - 35);
  styleDonateButton();
  donateBtn.hide();
}

function styleDonateButton() {
  donateBtn.style('color', 'rgba(255, 255, 255, 0.4)');
  donateBtn.style('text-decoration', 'none');
  donateBtn.style('font-size', '10px');
  donateBtn.style('border', '1px solid rgba(255, 255, 255, 0.2)');
  donateBtn.style('padding', '5px 10px');
  donateBtn.style('border-radius', '3px');
}

function draw() {
  if (isTattooMode) background(255);
  else background(5, 5, 12);

  if (!isInitialized) {
    drawOnboarding();
  } else {
    donateBtn.show();
    if (isTimeFlowing) timeOffset += 0.5; 
    
    let dateInfo = calculateDate();
    updateSeasonColor(dateInfo.month);
    calculatePositions();
    
    translate(width/2, height/2);
    renderInstrument();
    resetMatrix();
    
    drawHUD(dateInfo);
  }
}

function drawOnboarding() {
  textAlign(CENTER, CENTER);
  fill(255);
  textSize(18);
  let questions = ["DATE D'OBSERVATION (JJMMAAAA) ?", "HEURE (HH) ?"];
  text(questions[step], width/2, height/2 - 20);
  
  fill(160, 200, 255);
  let displayInput = inputBuffer;
  if (step === 0 && inputBuffer.length > 2) {
     displayInput = inputBuffer.substring(0,2) + "/" + inputBuffer.substring(2,4) + "/" + inputBuffer.substring(4);
  }
  text(displayInput + (frameCount % 60 < 30 ? "_" : ""), width/2, height/2 + 30);
  
  fill(255, 100);
  textSize(10);
  text("APPUYEZ SUR ENTRÉE POUR VALIDER", width/2, height/2 + 80);
}

function calculatePositions() {
  let d = parseInt(targetData.date.substring(0, 2)) || day();
  let m = parseInt(targetData.date.substring(2, 4)) || month();
  let y = parseInt(targetData.date.substring(4, 8)) || year();
  let h = parseInt(targetData.hour) || 0;
  
  let baseDate = new Date(y, m - 1, d, h);
  let baseDays = (baseDate.getTime() / (1000 * 60 * 60 * 24)) + timeOffset;
  
  planetaryNodes = [];
  let planets = Object.keys(ORBITS);
  
  let earthAngle = (baseDays / ORBITS.TER) * TWO_PI;
  let earthDist = map(3, 0, planets.length - 1, 50, min(width, height) * 0.43);
  let earthPos = createVector(cos(earthAngle) * earthDist, sin(earthAngle) * earthDist);

  planets.forEach((p, i) => {
    let angle = (baseDays / ORBITS[p]) * TWO_PI;
    let orbitRadius = map(i, 0, planets.length - 1, 50, min(width, height) * 0.43);
    let pos = createVector(cos(angle) * orbitRadius, sin(angle) * orbitRadius);
    if (isGeocentric) pos.sub(earthPos);
    planetaryNodes.push({ name: p, pos: pos, angle: pos.heading(), size: (p === "SOL") ? 14 : 6 });
  });
}

function renderInstrument() {
  let mainCol = isTattooMode ? 0 : color(currentSeasonColor[0], currentSeasonColor[1], currentSeasonColor[2]);
  let orbitCol = isTattooMode ? color(0, 15) : color(255, 15);

  if (!isGeocentric) {
    stroke(orbitCol); noFill();
    planetaryNodes.forEach(p => ellipse(0, 0, dist(0,0,p.pos.x,p.pos.y)*2));
  }

  // Aspects Majeurs Scientifiques
  stroke(mainCol);
  strokeWeight(isTattooMode ? 1.2 : 0.8);
  for (let i = 0; i < planetaryNodes.length; i++) {
    for (let j = i + 1; j < planetaryNodes.length; j++) {
      let diff = abs(planetaryNodes[i].angle - planetaryNodes[j].angle);
      // Détection des aspects (marge d'erreur de 3 degrés environ)
      if (diff < 0.05 || abs(diff - PI) < 0.05 || abs(diff - HALF_PI) < 0.05) {
        line(planetaryNodes[i].pos.x, planetaryNodes[i].pos.y, planetaryNodes[j].pos.x, planetaryNodes[j].pos.y);
      }
    }
  }

  planetaryNodes.forEach((p) => {
    push();
    translate(p.pos.x, p.pos.y);
    if (isTattooMode) {
      fill(0); noStroke(); ellipse(0, 0, p.size);
    } else {
      fill(p.name === "SOL" ? "#FFD700" : 255); noStroke(); ellipse(0, 0, p.size);
      fill(255, 150); textSize(8); textAlign(CENTER);
      text(p.name, 0, p.size + 12);
    }
    pop();
  });
}

function calculateDate() {
  let d = parseInt(targetData.date.substring(0, 2)) || day();
  let m = parseInt(targetData.date.substring(2, 4)) || month();
  let y = parseInt(targetData.date.substring(4, 8)) || year();
  let h = parseInt(targetData.hour) || 0;
  
  let dateObj = new Date(y, m - 1, d, h);
  dateObj.setDate(dateObj.getDate() + floor(timeOffset));
  return {
    day: nf(dateObj.getDate(), 2),
    month: dateObj.getMonth() + 1,
    monthStr: nf(dateObj.getMonth() + 1, 2),
    year: dateObj.getFullYear()
  };
}

function updateSeasonColor(m) {
  if (m >= 3 && m <= 5) currentSeasonColor = [160, 255, 190];
  else if (m >= 6 && m <= 8) currentSeasonColor = [255, 210, 80];
  else if (m >= 9 && m <= 11) currentSeasonColor = [255, 120, 60];
  else currentSeasonColor = [160, 220, 255];
}

function drawHUD(d) {
  let mainCol = isTattooMode ? 0 : 255;
  textAlign(LEFT, TOP); fill(mainCol, 150); textSize(10);
  text(`INSTRUMENT: ASTROLABE SCIENTIFIQUE`, 40, 40);
  text(`VUE: ${isGeocentric ? "GÉOCENTRÉE (DEPUIS LA TERRE)" : "HÉLIOCENTRÉE (DEPUIS LE SOLEIL)"}`, 40, 55);
  
  textAlign(CENTER, BOTTOM); fill(mainCol); textSize(14);
  text(`${d.day}/${d.monthStr}/${d.year}`, width/2, height - 70);
  textSize(9); fill(mainCol, 80);
  text("[FLECHES] +/- 1 JOUR | [R] RESET CIBLE | [S] MODE TRACÉ | [M] PERSPECTIVE | [T] FLUX", width/2, height - 40);
}

function keyPressed() {
  if (keyCode === ENTER && !isInitialized) {
    if (step === 0) { targetData.date = inputBuffer; inputBuffer = ""; step++; }
    else if (step === 1) { targetData.hour = inputBuffer; isInitialized = true; }
  } else if (keyCode === BACKSPACE && !isInitialized) {
    inputBuffer = inputBuffer.substring(0, inputBuffer.length - 1);
  } else if (!isInitialized && key.length === 1) {
    inputBuffer += key;
  } else if (isInitialized) {
    if (key === 'r' || key === 'R') timeOffset = 0;
    if (key === 's' || key === 'S') isTattooMode = !isTattooMode;
    if (key === 'm' || key === 'M') isGeocentric = !isGeocentric;
    if (key === 't' || key === 'T') isTimeFlowing = !isTimeFlowing;
    if (key === 'h' || key === 'H') saveCanvas(`ASTROLABE_OBSERVATION`, 'png');
    if (keyCode === RIGHT_ARROW) timeOffset += 1;
    if (keyCode === LEFT_ARROW) timeOffset -= 1;
  }
}

function windowResized() { 
  resizeCanvas(windowWidth, windowHeight); 
  donateBtn.position(width - 150, height - 35);
}