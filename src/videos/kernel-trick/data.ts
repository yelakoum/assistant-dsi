// make_circles points and real sklearn output (scripts/video/kernel_trick_demo.py).
import circles from "./circles.json";

export const POINTS = circles.points as [number, number][];
/** 0 = outer ring (red), 1 = inner ring (blue) — as returned by make_circles. */
export const LABELS = circles.labels as number[];

/** Lifted coordinate: z = x² + y² (squared distance to the centre). */
export const lift = ([x, y]: [number, number]) => x * x + y * y;
/** Plane that separates the two rings in 3D (z = 0.42 ⇔ circle of radius ≈ 0.65 in 2D). */
export const PLANE_Z = 0.42;

export const FILE_NAME = "kernel.py";
export const CODE = [
  "from sklearn.datasets import make_circles",
  "from sklearn.svm import SVC",
  "X, y = make_circles(",
  "    200, factor=0.35, noise=0.07,",
  "    random_state=4)",
  'lin = SVC(kernel="linear").fit(X, y)',
  'rbf = SVC(kernel="rbf").fit(X, y)',
  "print(lin.score(X, y))",
  "print(rbf.score(X, y))",
];
export const COMMAND = "python kernel.py";
// Real output of `.venv/bin/python scripts/video/kernel_trick_demo.py`.
export const OUTPUT = ["0.6", "1.0"];
