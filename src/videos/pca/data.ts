// Digits, PCA projection and real output (scripts/video/pca_demo.py,
// data exported by scripts/video/export_week5_data.py with the same PCA).
import pca from "./pca.json";

/** 700 of the 1797 digits projected on the 2 principal axes. */
export const POINTS = pca.points as [number, number][];
export const LABELS = pca.labels as number[];
/** One 8x8 image (64 values, 0-16) for each digit 0-9. */
export const IMAGES = pca.images as number[][];
export const RATIO = pca.ratio as number[];
/** Toy 2-D cloud used to explain the axes, with its real PCA axes. */
export const TOY = pca.toy as [number, number][];
export const TOY_AXES = pca.toyAxes as [number, number][];
export const TOY_STD = pca.toyStd as number[];
export const TOY_MEAN = pca.toyMean as [number, number];

export const DIGIT_COLORS = ["#4fc1ff", "#ff9f43", "#3ddc84", "#ff4d5e", "#a78bfa", "#ffe600", "#ff6b9d", "#2dd4bf", "#f97316", "#e5e7eb"];

export const FILE_NAME = "chiffres.py";
export const CODE = [
  "from sklearn.datasets import load_digits",
  "from sklearn.decomposition import PCA",
  "X, y = load_digits(return_X_y=True)",
  "print(X.shape)",
  "pca = PCA(n_components=2)",
  "X2 = pca.fit_transform(X)",
  "print(X2.shape)",
  "r = pca.explained_variance_ratio_",
  "print(r.round(2), r.sum().round(2))",
];
export const COMMAND = "python chiffres.py";
// Real output of `.venv/bin/python scripts/video/pca_demo.py`.
export const OUTPUT = ["(1797, 64)", "(1797, 2)", "[0.15 0.14] 0.29"];
