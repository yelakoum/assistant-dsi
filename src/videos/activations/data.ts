// make_moons + decision grids of both networks (scripts/video/activations_demo.py).
import moons from "./moons.json";

export const POINTS = moons.points as [number, number][];
export const LABELS = moons.labels as number[];
export const GRID_X = moons.xs as number[];
export const GRID_Y = moons.ys as number[];
/** P(class 1) on the grid (row-major over GRID_Y then GRID_X). */
export const GRIDS = moons.grids as { identity: number[]; relu: number[] };

export const SCORES = { identity: 0.885, relu: 0.99 };

export const FILE_NAME = "activations.py";
export const CODE = [
  "from sklearn.datasets import make_moons",
  "from sklearn.neural_network import (",
  "    MLPClassifier)",
  "X, y = make_moons(200, noise=0.15,",
  "                  random_state=0)",
  'for act in ["identity", "relu"]:',
  "    m = MLPClassifier((16, 16),",
  "                      activation=act,",
  '                      solver="lbfgs",',
  "                      max_iter=2000,",
  "                      random_state=0)",
  "    m.fit(X, y)",
  "    print(act, m.score(X, y))",
];
export const COMMAND = "python activations.py";
// Real output of `.venv/bin/python scripts/video/activations_demo.py`.
export const OUTPUT = ["identity 0.885", "relu 0.99"];
