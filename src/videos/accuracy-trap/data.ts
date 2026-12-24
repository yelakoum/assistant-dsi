// Real output of scripts/video/accuracy_trap_demo.py and the 1000-payment grid.

export const N = 1000;
export const COLS = 40;
/** Positions of the 10 frauds in the grid (illustration; the script has exactly 10 frauds). */
export const FRAUDS = [37, 142, 268, 351, 489, 533, 617, 702, 844, 958];

export const FILE_NAME = "fraude.py";
export const CODE = [
  "from sklearn.datasets import \\",
  "    make_classification",
  "from sklearn.dummy import DummyClassifier",
  "from sklearn.metrics import accuracy_score",
  "from sklearn.metrics import recall_score",
  "X, y = make_classification(1000,",
  "    weights=[0.99], flip_y=0,",
  "    random_state=0)",
  "print(y.sum())",
  "nul = DummyClassifier().fit(X, y)",
  "p = nul.predict(X)",
  "print(accuracy_score(y, p))",
  "print(recall_score(y, p))",
];
export const COMMAND = "python fraude.py";
// Real output of `.venv/bin/python scripts/video/accuracy_trap_demo.py`.
export const OUTPUT = ["10", "0.99", "0.0"];
