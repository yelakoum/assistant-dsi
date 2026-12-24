// Data, decision regions and real output (scripts/video/random_forest_demo.py,
// regions exported by scripts/video/export_week5_data.py with the same models).
import forest from "./forest.json";

export const TRAIN = forest.train as [number, number][];
export const TRAIN_LABELS = forest.trainLabels as number[];
export const GRID_X = forest.gridX as number[];
export const GRID_Y = forest.gridY as number[];
/** Predicted class per grid cell, [row (y)][col (x)]. */
export const TREE_GRID = forest.tree as number[][];
export const FOREST_GRID = forest.forest as number[][];
export const SOME_TREES = forest.someTrees as number[][][];
/** A test point the single tree gets wrong and the forest gets right. */
export const POINT = forest.point as [number, number];
export const POINT_LABEL = forest.pointLabel;
/** High-resolution tree prediction around POINT ([row][col]). */
export const ZOOM = forest.zoom as { x: number[]; y: number[]; tree: number[][] };
export const VOTES = forest.votes as number[];
export const VOTES_FOR_1 = forest.votesFor1;
/** The single tree's leaf containing POINT: [[xmin, ymin], [xmax, ymax]]. */
export const LEAF_BOX = forest.leafBox as [[number, number], [number, number]];
export const TREE_SCORE = forest.treeScore;
export const FOREST_SCORE = forest.forestScore;

export const CLASS_COLORS = ["#4fc1ff", "#ff9f43"];
export const CLASS_NAMES = ["BLEU", "ORANGE"];

export const FILE_NAME = "foret.py";
export const CODE = [
  "from sklearn.datasets import make_moons",
  "from sklearn.model_selection import \\",
  "    train_test_split",
  "from sklearn.tree import \\",
  "    DecisionTreeClassifier",
  "from sklearn.ensemble import \\",
  "    RandomForestClassifier",
  "X, y = make_moons(500, noise=0.3,",
  "                  random_state=2)",
  "Xa, Xt, ya, yt = train_test_split(",
  "    X, y, random_state=2)",
  "arbre = DecisionTreeClassifier(",
  "    random_state=0).fit(Xa, ya)",
  "foret = RandomForestClassifier(",
  "    100, random_state=0).fit(Xa, ya)",
  "print(arbre.score(Xt, yt))",
  "print(foret.score(Xt, yt))",
];
export const COMMAND = "python foret.py";
// Real output of `.venv/bin/python scripts/video/random_forest_demo.py`.
export const OUTPUT = ["0.848", "0.904"];
