// Cover System — versión con drag texto y control de escala/fondo
let img;

// UI refs
let contrastSlider, offsetSlider, grainSlider, imgScaleSlider;
let paletteSelect, bgColorPicker, labelInput, textSizeSlider;
let saveButton;

// Drag text
let textX, textY;
let dragging = false;

// Paletas
const PALETTES = {
  black: { bg: "#ffffff", ink1: "#000000", ink2: "#000000" },
  red: { bg: "#ffffff", ink1: "#000000", ink2: "#b00000" },
  concrete: { bg: "#f0f0f0", ink1: "#111111", ink2: "#666666" },
  beige: { bg: "#e8e1d4", ink1: "#1a1a1a", ink2: "#5a4a3a" }
};

function setup() {
  const canvas = createCanvas(700, 700);
  canvas.parent("canvas-container");
  noLoop();

  // UI
  contrastSlider = document.getElementById("contrast");
  offsetSlider = document.getElementById("offset");
  grainSlider = document.getElementById("grain");
  imgScaleSlider = document.getElementById("imgScale");
  paletteSelect = document.getElementById("paletteSelect");
  bgColorPicker = document.getElementById("bgColor");
  labelInput = document.getElementById("labelText");
  textSizeSlider = document.getElementById("textSize");
  saveButton = document.getElementById("savePNG");

  // Listeners
  document.getElementById("imgInput").addEventListener("change", loadUserImage);
  [
    contrastSlider, offsetSlider, grainSlider, imgScaleSlider,
    paletteSelect, bgColorPicker, labelInput, textSizeSlider
  ].forEach(el => el.addEventListener("input", () => redraw()));

  saveButton.addEventListener("click", saveCover);

  // texto posición inicial (centrado abajo)
  textX = width / 2;
  textY = height - 40;

  redraw();
}

function loadUserImage(e) {
  const file = e.target.files[0];
  if (!file) return;
  loadImage(URL.createObjectURL(file), loaded => {
    img = loaded;
    redraw();
  });
}

function draw() {
  // leer UI
  const contrast = Number(contrastSlider.value);
  const offset = Number(offsetSlider.value);
  const grain = Number(grainSlider.value);
  const imgScale = Number(imgScaleSlider.value);
  const paletteKey = paletteSelect.value;
  const label = labelInput.value.toUpperCase();
  const txtSize = Number(textSizeSlider.value);
  const bg = bgColorPicker.value;
  const palette = PALETTES[paletteKey];

  // fondo / soporte
  background(bg);

  // si no hay imagen, muestra guía
  if (!img) {
    push();
    fill(80);
    textAlign(CENTER);
    textSize(12);
    text("Carga una imagen para generar la portada", width / 2, height / 2);
    pop();
    // still draw the label so user can place it
  }

  // área donde se pintará la imagen (margin reducido por la escala)
  const baseMargin = 60;
  const margin = baseMargin * (1 / imgScale); // cuanto mayor scale, menor margen (más "a sangre")

  const areaW = width - margin * 2;
  const areaH = height - margin * 2 - 120; // dejamos espacio para texto abajo
  let imgW = 0, imgH = 0, imgX = margin, imgY = margin;

  if (img) {
    // calcular escala para mantener proporción
    const scaleFactor = Math.min(areaW / img.width, areaH / img.height) * imgScale;
    imgW = Math.round(img.width * scaleFactor);
    imgH = Math.round(img.height * scaleFactor);

    imgX = Math.round(margin + (areaW - imgW) / 2);
    imgY = Math.round(margin + (areaH - imgH) / 2);

    // preparar temp image redimensionada
    const temp = img.get();
    temp.resize(imgW, imgH);
    temp.loadPixels();

    // doble tinta: recorremos pixeles de la imagen redimensionada
    noStroke();
    for (let pass = 0; pass < 2; pass++) {
      fill(pass === 0 ? palette.ink1 : palette.ink2);
      for (let y = 0; y < temp.height; y++) {
        for (let x = 0; x < temp.width; x++) {
          const i = (x + y * temp.width) * 4;
          const b = (temp.pixels[i] + temp.pixels[i + 1] + temp.pixels[i + 2]) / 3;
          if (b < contrast) {
            // pintar 1x1 como rect para efecto serigráfico
            rect(imgX + x + (pass ? offset : 0), imgY + y + (pass ? offset : 0), 1, 1);
          }
        }
      }
    }
  }

  // grano sobre todo
  noStroke();
  fill(0, grain);
  for (let i = 0; i < grain * 70; i++) {
    ellipse(random(width), random(height), random(0.5, 1.6));
  }

  // TEXTO (dragable). Dibujamos siempre, aunque no haya imagen.
  fill(0);
  textAlign(CENTER, BASELINE);
  textSize(txtSize);
  textStyle(BOLD);
  text(label, textX, textY);


  // feedback cursor: si estamos sobre el texto, cambiar cursor a mano (sólo sobre canvas)
  const tw = textWidth(label);
  const tAscent = textAscent();
  const tDescent = textDescent();
  const left = textX - tw / 2;
  const right = textX + tw / 2;
  const top = textY - tAscent;
  const bottom = textY + tDescent;

  if (mouseX >= left && mouseX <= right && mouseY >= top && mouseY <= bottom) {
    canvasCursor('grab');
  } else {
    canvasCursor('default');
  }
}

// helper para cambiar cursor sólo sobre el canvas
function canvasCursor(val) {
  const c = document.querySelector('#canvas-container canvas');
  if (c) c.style.cursor = val;
}

// MOUSE events en canvas para drag & drop
function mousePressed() {
  // solo cuando hacemos click dentro del canvas
  const c = document.querySelector('#canvas-container canvas');
  if (!c) return;

  // calcular bounding box del texto actual
  push();
  textSize(Number(textSizeSlider.value));
  textStyle(BOLD);
  const label = labelInput.value.toUpperCase();
  const tw = textWidth(label);
  const tAscent = textAscent();
  const tDescent = textDescent();
  pop();

  const left = textX - tw / 2;
  const right = textX + tw / 2;
  const top = textY - tAscent;
  const bottom = textY + tDescent;

  // si click dentro del bounding box iniciamos drag
  if (mouseX >= left && mouseX <= right && mouseY >= top && mouseY <= bottom) {
    dragging = true;
    canvasCursor('grabbing');
  }
}

function mouseDragged() {
  if (dragging) {
    // actualizar posición (queda relativa al canvas)
    textX = constrain(mouseX, 0, width);
    textY = constrain(mouseY, 0, height);
    redraw();
  }
}

function mouseReleased() {
  if (dragging) {
    dragging = false;
    canvasCursor('default');
  }
}

function saveCover() {
  // antes de guardar, forzamos redraw para asegurar la imagen completa
  redraw();
  saveCanvas('cover_industrial', 'png');
}
