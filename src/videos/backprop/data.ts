// Mini network x → h = σ(w1·x) → ŷ = w2·h, trained by hand (scripts/video/backprop_demo.py).
import history from "./history.json";

export type Step = { w1: number; w2: number; h: number; y_hat: number; loss: number; g1: number; g2: number };
export const HISTORY = history as Step[];
export const STEP0 = HISTORY[0]; // h 0.62, ŷ 0.25, loss 0.56, g2 −0.93, g1 −0.14
export const STEP1 = HISTORY[1]; // w1 0.57, w2 0.87, loss 0.20
export const LEARNING_RATE = 0.5;

export const FILE_NAME = "backprop.py";
export const CODE = [
  "import numpy as np",
  "sig = lambda z: 1 / (1 + np.exp(-z))",
  "x, y = 1.0, 1.0      # entrée, cible",
  "w1, w2 = 0.5, 0.4    # poids",
  "for step in range(101):",
  "    h = sig(w1 * x)           # avant",
  "    y_hat = w2 * h",
  "    loss = (y_hat - y) ** 2",
  "    d = 2 * (y_hat - y)       # arrière",
  "    g2 = d * h",
  "    g1 = d * w2 * h * (1 - h) * x",
  "    w1, w2 = w1 - 0.5 * g1, w2 - 0.5 * g2",
  "    if step in (0, 100):",
  "        print(step, round(loss, 3))",
];
export const COMMAND = "python backprop.py";
// Real output of `.venv/bin/python scripts/video/backprop_demo.py`.
export const OUTPUT = ["0 0.564", "100 0.0"];
