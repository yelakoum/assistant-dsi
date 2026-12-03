// Toy 2-D keys/query and the real attention weights (scripts/video/attention_demo.py).
import weights from "./weights.json";

export const WORDS = weights.words as string[]; // le chat boit son lait car il a soif
export const ATTENTION = weights.weights as number[]; // softmax(K·q / √2)
export const SCORES = weights.scores as number[];
export const KEYS: [number, number][] = [
  [0.1, 0], [2.6, 1.2], [0.2, 0.8], [0.1, 0.3], [0.8, -0.6], [0, 0.2], [1, 0.5], [0.1, 0.1], [0.3, 1.2],
];
export const QUERY: [number, number] = [1.5, 0.8]; // « il »
export const IL = 6;
export const CHAT = 1;

export const FILE_NAME = "attention.py";
export const CODE = [
  "import numpy as np",
  'mots = "le chat boit son lait car il a soif"',
  "K = np.array([[.1, 0], [2.6, 1.2], [.2, .8],",
  "              [.1, .3], [.8, -.6], [0, .2],",
  "              [1, .5], [.1, .1], [.3, 1.2]])",
  "q = np.array([1.5, .8])        # « il »",
  "s = K @ q / np.sqrt(2)         # scores",
  "a = np.exp(s) / np.exp(s).sum()  # softmax",
  "i = a.argmax()",
  "print(mots.split()[i], round(a[i], 2))",
  "print(a.round(2))",
];
export const COMMAND = "python attention.py";
// Real output of `.venv/bin/python scripts/video/attention_demo.py`.
export const OUTPUT = ["chat 0.68", "[0.02 0.68 0.04 0.03 0.04 0.02 0.08 0.03 0.06]"];
