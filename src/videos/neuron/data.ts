// The neuron example and real NumPy output (scripts/video/neuron_demo.py).
export const INPUTS = { soleil: 1.0, fatigue: 0.3 };
export const WEIGHTS = { soleil: 2.0, fatigue: -1.5 };
export const BIAS = -0.05;
export const Z = INPUTS.soleil * WEIGHTS.soleil + INPUTS.fatigue * WEIGHTS.fatigue + BIAS; // 1.5
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const P = sigmoid(Z); // 0.818

export const FILE_NAME = "neurone.py";
export const CODE = [
  "import numpy as np",
  "x = np.array([1.0, 0.3])   # entrées",
  "w = np.array([2.0, -1.5])  # poids",
  "b = -0.05                  # biais",
  "z = x @ w + b",
  "p = 1 / (1 + np.exp(-z))",
  "print(round(z, 2), round(p, 2))",
];
export const COMMAND = "python neurone.py";
// Real output of `.venv/bin/python scripts/video/neuron_demo.py`.
export const OUTPUT = ["1.5 0.82"];
