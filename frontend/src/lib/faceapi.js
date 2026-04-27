// Carrega face-api.js sob demanda e fornece detecção com descritores de 128 dimensões.
import * as faceapi from "face-api.js";

const MODELS_URL =
  "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";

let loadingPromise = null;
let loaded = false;

export async function loadFaceModels() {
  if (loaded) return true;
  if (loadingPromise) return loadingPromise;
  loadingPromise = (async () => {
    try {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_URL),
        faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODELS_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODELS_URL),
      ]);
      loaded = true;
      return true;
    } catch (err) {
      console.warn("Não foi possível carregar modelos de reconhecimento facial:", err);
      loaded = false;
      return false;
    }
  })();
  return loadingPromise;
}

export function isFaceapiReady() {
  return loaded;
}

// Detecta faces em um HTMLImageElement. Retorna [{descriptor:[128], box:{x,y,width,height}}].
export async function detectFacesInImage(imgEl) {
  if (!loaded) return [];
  try {
    const options = new faceapi.TinyFaceDetectorOptions({
      inputSize: 416,
      scoreThreshold: 0.5,
    });
    const detections = await faceapi
      .detectAllFaces(imgEl, options)
      .withFaceLandmarks(true)
      .withFaceDescriptors();
    return detections.map((d) => ({
      descriptor: Array.from(d.descriptor),
      box: {
        x: d.detection.box.x,
        y: d.detection.box.y,
        width: d.detection.box.width,
        height: d.detection.box.height,
      },
      // store original image dimensions so overlays can be positioned in %
      imageWidth: imgEl.naturalWidth || imgEl.width,
      imageHeight: imgEl.naturalHeight || imgEl.height,
    }));
  } catch (err) {
    console.warn("Falha ao detectar faces:", err);
    return [];
  }
}

export async function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}
