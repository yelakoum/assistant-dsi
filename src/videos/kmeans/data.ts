// Customers, Lloyd iterations and real sklearn output (scripts/video/kmeans_demo.py).
import steps from "./steps.json";

/** [age, spending €] for 120 customers (same X as the script). */
export const CUSTOMERS = steps.points as [number, number][];
/** Lloyd iterations from a deliberately bad start; the last one equals sklearn's centres. */
export const STEPS = steps.steps as { centers: [number, number][]; labels: number[] }[];

export const GROUP_COLORS = ["#4fc1ff", "#ff9f43", "#3ddc84"];
export const GROUP_NAMES = ["40 ans · gros budget", "jeunes · petit budget", "seniors · budget moyen"];

export const FILE_NAME = "clients.py";
export const CODE = [
  "import numpy as np",
  "from sklearn.cluster import KMeans",
  "rng = np.random.default_rng(0)",
  "centres = [[25, 30], [45, 80], [65, 40]]",
  "X = np.vstack([rng.normal(c, 6, (40, 2))",
  "               for c in centres])",
  "model = KMeans(n_clusters=3, n_init=10,",
  "               random_state=0)",
  "model.fit(X)",
  "print(model.cluster_centers_.round(1))",
  "print(model.predict([[30, 35]]))",
];
export const COMMAND = "python clients.py";
// Real output of `.venv/bin/python scripts/video/kmeans_demo.py`.
export const OUTPUT = ["[[43.6 80.4]", " [63.5 40.3]", " [25.4 31.1]]", "[2]"];
