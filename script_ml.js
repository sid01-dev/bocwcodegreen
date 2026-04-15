// TF.js ML inference for CodeGreen AI
// Load LSTM model + tokenizer for emergency triage

let model = null;
let tokenizer = null;
let labelClasses = null;
const MAX_WORDS = 5000;
const MAX_LEN = 50;

async function loadModel() {
  try {
    // Load model
    model = await tf.loadLayersModel('https://cdn.jsdelivr.net/gh/username/cg-repo@latest/ml/static/lstm/model.json');
    model.summary();
    console.log('LSTM model loaded');

    // Load tokenizer
    const tokRes = await fetch('https://cdn.jsdelivr.net/gh/username/cg-repo@latest/ml/static/lstm/tokenizer.json');
    const tokJson = await tokRes.text();
    tokenizer = JSON.parse(tokJson); // Assume tokenizer.to_json() parseable

    // Load labels
    const leRes = await fetch('https://cdn.jsdelivr.net/gh/username/cg-repo@latest/ml/static/lstm/labels.json');
    labelClasses = await leRes.json();

    console.log('Tokenizer & labels loaded');
    document.getElementById('modelStatus').textContent = 'AI Model Ready (LSTM)';
    return true;
  } catch (e) {
    console.error('Model load failed:', e);
    document.getElementById('modelStatus').textContent = 'Mock Mode (Upload model to CDN)';
    return false;
  }
}

function preprocessText(text) {
  // Simple tokenize using word index (approximate from tokenizer.word_index)
  // Note: Full Tokenizer JS port needed for exact match
  const words = text.toLowerCase().split(/\\s+/).filter(w => w.length > 0);
  const sequence = words.map(w => tokenizer.word_index[w] || 1).slice(0, MAX_LEN); // 1 for OOV
  while (sequence.length < MAX_LEN) sequence.unshift(0); // pad start
  sequence.length = MAX_LEN;
  return tf.tensor2d([sequence], [1, MAX_LEN]);
}

async function predictEmergency(text) {
  if (!model) {
    // Fallback to mock
    return mockClassify(text);
  }
  const inputTensor = preprocessText(text);
  const pred = model.predict(inputTensor);
  const probs = await pred.data();
  const predClass = tf.argMax(pred, 1).dataSync()[0];
  const conf = Math.max(...probs) * 100;
  inputTensor.dispose();
  pred.dispose();

  const sevMap = {0: 'P3 ROUTINE', 1: 'P2 URGENT', 2: 'P1 CRITICAL'};
  const clsMap = {0: 'sev-p3', 1: 'sev-p2', 2: 'sev-p1'};
  return {
    sev: ['P3','P2','P1'][predClass],
    label: sevMap[predClass],
    cls: clsMap[predClass],
    conf: Math.round(conf),
    lang: detectLang(text)
  };
}

// Mock fallback
const mockClassify = (text) => classify(text); // from script.js

// Language detection (rule-based, keep as is)
function detectLang(text) {
  if(/[\u0900-\u097F]/.test(text)){
    if(/[a-z]/i.test(text)) return "Hinglish";
    return "HI";
  }
  if(/[\u0B80-\u0BFF]/.test(text)) return "TA";
  const t = text.toLowerCase();
  if(/(hai|raha|bohot|bhai|yahan|jaldi|bhejo)/.test(t)) return "Hinglish";
  if(/(oru|periya|aachu|irukanga|poachu)/.test(t)) return "Tanglish";
  return "EN";
}

console.log('CodeGreen ML module loaded');

