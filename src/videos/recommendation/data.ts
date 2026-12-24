// Ratings, similarities and real output (scripts/video/recommendation_demo.py).

export const USERS = ["Toi", "Sara", "Adam", "Lina"];
export const VIDEOS = ["CHATS", "FOOT", "CUISINE", "GAMING", "IA"];
export const VIDEO_COLORS = ["#ff9f43", "#3ddc84", "#ff6b9d", "#a78bfa", "#4fc1ff"];
/** Same matrix as the script; "Toi" has not seen the IA videos (0 = not seen). */
export const RATINGS = [
  [5, 0, 4, 1, 0],
  [5, 1, 4, 0, 5],
  [0, 5, 1, 4, 2],
  [1, 4, 0, 5, 1],
];

const cos = (a: number[], b: number[]) => {
  const dot = a.reduce((s, v, i) => s + v * b[i], 0);
  const n = (v: number[]) => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
  return dot / (n(a) * n(b));
};
/** Cosine similarity of "Toi" with each other user on the 4 videos Toi has seen. */
export const SIMS = RATINGS.slice(1).map((u) => cos(RATINGS[0].slice(0, 4), u.slice(0, 4)));
export const PREDICTED = SIMS.reduce((s, v, i) => s + v * RATINGS[i + 1][4], 0) / SIMS.reduce((s, v) => s + v, 0);

export const FILE_NAME = "reco.py";
export const CODE = [
  "import numpy as np",
  "from numpy.linalg import norm",
  "# chats, foot, cuisine, gaming, IA",
  "notes = np.array([[5, 0, 4, 1, 0],   # toi",
  "                  [5, 1, 4, 0, 5],   # Sara",
  "                  [0, 5, 1, 4, 2],   # Adam",
  "                  [1, 4, 0, 5, 1]])  # Lina",
  "toi, autres = notes[0, :4], notes[1:]",
  "def cos(a, b):",
  "    return a @ b / (norm(a) * norm(b))",
  "sim = np.array([cos(toi, u[:4])",
  "                for u in autres])",
  "print(sim.round(2))",
  "ia = autres[:, 4]",
  "print((sim @ ia / sim.sum()).round(1))",
];
export const COMMAND = "python reco.py";
// Real output of `.venv/bin/python scripts/video/recommendation_demo.py`.
export const OUTPUT = ["[0.98 0.19 0.24]", "3.9"];
