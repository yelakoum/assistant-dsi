// Real outputs of scripts/video/{tokens,next_token,embeddings,mini_gpt}_demo.py.

// ---- #1 tokens (tiktoken o200k_base, GPT-4o) ----
export const SENTENCE = "Le chat boit du lait.";
export const TOKENS = ["Le", " chat", " bo", "it", " du", " lait", "."];
export const TOKEN_IDS = [2486, 7999, 1581, 278, 1462, 70402, 13];
export const FRAISE = ["f", "raise"];
export const TOKENS_CODE = [
  "import tiktoken",
  'enc = tiktoken.get_encoding("o200k_base")',
  'ids = enc.encode("Le chat boit du lait.")',
  "print(ids)",
  "print([enc.decode([i]) for i in ids])",
];
export const TOKENS_OUTPUT = ["[2486, 7999, 1581, 278, 1462, 70402, 13]", "['Le', ' chat', ' bo', 'it', ' du', ' lait', '.']"];

// ---- #2 next token ----
export const CANDIDATES = ["lait", "café", "jus", "thé"];
export const LOGITS = [3.2, 1.4, 1.0, 0.6];
export const softmax = (z: number[], T = 1) => {
  const e = z.map((v) => Math.exp(v / T));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
};
export const NEXT_CODE = [
  "import numpy as np",
  'mots = ["lait", "café", "jus", "thé"]',
  "logits = np.array([3.2, 1.4, 1.0, 0.6])",
  "for T in [1.0, 0.5, 2.0]:  # température",
  "    e = np.exp(logits / T)",
  "    print(T, (e / e.sum()).round(2))",
];
export const NEXT_OUTPUT = ["1.0 [0.74 0.12 0.08 0.06]", "0.5 [0.96 0.03 0.01 0.01]", "2.0 [0.5  0.2  0.17 0.14]"];

// ---- #3 embeddings (toy 2-D vectors) ----
export const EMB: Record<string, [number, number]> = {
  roi: [5, 6],
  reine: [5, 2],
  homme: [1, 6],
  femme: [1, 2],
  chat: [8, 1],
  chien: [7, 3],
};
export const cosine = (a: [number, number], b: [number, number]) =>
  (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]));
export const EMB_CODE = [
  "import numpy as np",
  "from numpy.linalg import norm",
  'v = {"roi": [5, 6], "reine": [5, 2],',
  '     "homme": [1, 6], "femme": [1, 2],',
  '     "chat": [8, 1], "chien": [7, 3]}',
  "v = {m: np.array(x) for m, x in v.items()}",
  "def cos(a, b):",
  "    return a @ b / (norm(a) * norm(b))",
  'print(round(cos(v["chat"], v["chien"]), 2))',
  'x = v["roi"] - v["homme"] + v["femme"]',
  "print(x, max(v, key=lambda m: cos(v[m], x)))",
];
export const EMB_OUTPUT = ["0.96", "[5 2] reine"];

// ---- #4 training: counting next-word mini model ----
export const MINI_CODE = [
  "from collections import Counter, defaultdict",
  'texte = ("le chat boit du lait . "',
  '         "le chien boit de l\'eau . "',
  '         "le chat dort . "',
  '         "le chat boit du lait .").split()',
  "suite = defaultdict(Counter)",
  "for a, b in zip(texte, texte[1:]):",
  "    suite[a][b] += 1      # on apprend",
  'print(suite["chat"].most_common())',
  'print(suite["boit"].most_common())',
];
export const MINI_OUTPUT = ["[('boit', 2), ('dort', 1)]", "[('du', 2), ('de', 1)]"];
