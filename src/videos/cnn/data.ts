// The sklearn digits "0", the edge filter and the real feature map (scripts/video/cnn_demo.py).
import digit from "./digit.json";

export const IMAGE = digit.image as number[][]; // 8 × 8, 0 = background … 16 = ink
export const FEATURE_MAP = digit.map as number[][]; // 6 × 6
export const KERNEL = [
  [-1, 0, 1],
  [-1, 0, 1],
  [-1, 0, 1],
];
/** Position (row, col) used for the worked example: the maximum, 40. */
export const EXAMPLE: [number, number] = [1, 0];

export const FILE_NAME = "convolution.py";
export const CODE = [
  "import numpy as np",
  "from scipy.signal import correlate2d",
  "from sklearn.datasets import load_digits",
  "img = load_digits().images[0]   # un « 0 »",
  "filtre = np.array([[-1, 0, 1],",
  "                   [-1, 0, 1],",
  "                   [-1, 0, 1]])",
  "carte = correlate2d(img, filtre,",
  '                    mode="valid")',
  "print(carte.shape)",
  "print(carte.max(), carte.min())",
];
export const COMMAND = "python convolution.py";
// Real output of `.venv/bin/python scripts/video/cnn_demo.py`.
export const OUTPUT = ["(6, 6)", "40.0 -35.0"];
