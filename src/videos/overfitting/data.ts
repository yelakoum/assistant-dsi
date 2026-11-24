// Points, fitted polynomials and real output (scripts/video/overfitting_demo.py).
import fits from "./fits.json";

export const X_TRAIN = fits.x as number[];
export const Y_TRAIN = fits.y as number[];
export const X_TEST = fits.xt as number[];
export const Y_TEST = fits.yt as number[];
/** np.polyfit coefficients, highest degree first. */
export const FITS = fits.fits as unknown as Record<"1" | "3" | "9", number[]>;

export const polyval = (c: number[], x: number) => c.reduce((acc, k) => acc * x + k, 0);
export const truth = (x: number) => Math.sin(2 * Math.PI * x);

/** Train / test mean squared errors printed by the script. */
export const ERRORS: { degree: 1 | 3 | 9; train: number; test: number }[] = [
  { degree: 1, train: 0.315, test: 0.349 },
  { degree: 3, train: 0.021, test: 0.03 },
  { degree: 9, train: 0.0, test: 0.863 },
];

export const FILE_NAME = "overfitting.py";
export const CODE = [
  "import numpy as np",
  "rng = np.random.default_rng(198)",
  "x = np.linspace(0, 1, 10)",
  "y = np.sin(2 * np.pi * x)",
  "y += rng.normal(0, 0.2, 10)",
  "xt = rng.uniform(0, 1, 20)",
  "yt = np.sin(2 * np.pi * xt)",
  "yt += rng.normal(0, 0.2, 20)",
  "for d in [1, 3, 9]:",
  "    c = np.polyfit(x, y, d)",
  "    e = np.mean((np.polyval(c, x) - y)**2)",
  "    et = np.mean((np.polyval(c, xt)-yt)**2)",
  "    print(d, round(e, 3), round(et, 3))",
];
export const COMMAND = "python overfitting.py";
// Real output of `.venv/bin/python scripts/video/overfitting_demo.py`.
export const OUTPUT = ["1 0.315 0.349", "3 0.021 0.03", "9 0.0 0.863"];
