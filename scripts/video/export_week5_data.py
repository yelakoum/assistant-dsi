"""Exports the real data drawn by the random-forest and PCA videos (same models as the demos)."""
import json
from pathlib import Path
import numpy as np
from sklearn.datasets import make_moons, load_digits
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.decomposition import PCA

ROOT = Path(__file__).resolve().parents[2] / "src" / "videos"
r2 = lambda a: np.round(np.asarray(a, float), 2).tolist()

# ---- Random forest -----------------------------------------------------------
X, y = make_moons(500, noise=0.3, random_state=2)
Xa, Xt, ya, yt = train_test_split(X, y, random_state=2)
arbre = DecisionTreeClassifier(random_state=0).fit(Xa, ya)
foret = RandomForestClassifier(100, random_state=0).fit(Xa, ya)
xs = np.linspace(-1.8, 2.8, 70); ys = np.linspace(-1.4, 1.9, 50)
gx, gy = np.meshgrid(xs, ys); G = np.c_[gx.ravel(), gy.ravel()]
grid = lambda m: m.predict(G).reshape(gy.shape).astype(int).tolist()
def leaf_box(model, x):
    """Bounds of the tree leaf containing x (clipped to the plot)."""
    t = model.tree_; lo = [xs[0], ys[0]]; hi = [xs[-1], ys[-1]]; node = 0
    while t.children_left[node] != -1:
        f, th = t.feature[node], t.threshold[node]
        if x[f] <= th: hi[f] = min(hi[f], th); node = t.children_left[node]
        else: lo[f] = max(lo[f], th); node = t.children_right[node]
    return lo, hi
# A test point the single tree gets wrong (inside a thin "learnt by heart" leaf)
# and the forest gets right by a clear majority; prefer the most visible leaf.
pt_tree = arbre.predict(Xt); pt_forest = foret.predict(Xt)
best = None
for i in range(len(Xt)):
    if pt_tree[i] == yt[i] or pt_forest[i] != yt[i]:
        continue
    v = np.array([int(t.predict(Xt[i:i + 1])[0]) for t in foret.estimators_])
    if abs(v.mean() - 0.5) < 0.3:
        continue
    lo, hi = leaf_box(arbre, Xt[i]); area = (hi[0] - lo[0]) * (hi[1] - lo[1])
    if best is None or area > best[0]:
        best = (area, i, v, lo, hi)
_, pick, v, box_lo, box_hi = best
rf = {
    "train": r2(Xa), "trainLabels": ya.astype(int).tolist(),
    "gridX": r2(xs), "gridY": r2(ys),
    "tree": grid(arbre), "forest": grid(foret),
    "someTrees": [grid(foret.estimators_[k]) for k in range(3)],
    "point": r2(Xt[pick]), "pointLabel": int(yt[pick]), "treeSays": int(pt_tree[pick]),
    "votes": v.tolist(), "votesFor1": int(v.sum()),
    "leafBox": [np.round(box_lo, 3).tolist(), np.round(box_hi, 3).tolist()],
    "treeScore": arbre.score(Xt, yt), "forestScore": foret.score(Xt, yt),
}
# The single tree's mistake is a tiny "learnt by heart" island: zoom on it.
R = 0.12
zx = np.linspace(Xt[pick, 0] - R, Xt[pick, 0] + R, 80); zy = np.linspace(Xt[pick, 1] - R, Xt[pick, 1] + R, 80)
zgx, zgy = np.meshgrid(zx, zy)
rf["zoom"] = {"x": r2(zx), "y": r2(zy), "tree": arbre.predict(np.c_[zgx.ravel(), zgy.ravel()]).reshape(zgy.shape).astype(int).tolist()}
(ROOT / "random-forest" / "forest.json").write_text(json.dumps(rf))
print("rf point", rf["point"], "label", rf["pointLabel"], "tree", rf["treeSays"], "votes for 1:", rf["votesFor1"], rf["treeScore"], rf["forestScore"])

# ---- PCA ---------------------------------------------------------------------
Xd, yd = load_digits(return_X_y=True)
pca = PCA(n_components=2); X2 = pca.fit_transform(Xd)
rng = np.random.default_rng(0)
sub = np.sort(rng.choice(len(Xd), 700, replace=False))
examples = [int(np.where(yd == d)[0][0]) for d in range(10)]
# Toy 2-D cloud to explain the axes.
toy = rng.multivariate_normal([0, 0], [[3.0, 1.9], [1.9, 1.6]], 60)
tp = PCA(2).fit(toy)
pc = {
    "points": r2(X2[sub]), "labels": yd[sub].astype(int).tolist(),
    "images": [Xd[i].astype(int).tolist() for i in examples],
    "ratio": r2(pca.explained_variance_ratio_),
    "toy": r2(toy), "toyAxes": r2(tp.components_), "toyStd": r2(np.sqrt(tp.explained_variance_)),
    "toyMean": r2(tp.mean_),
}
(ROOT / "pca" / "pca.json").write_text(json.dumps(pc))
print("pca range", X2[:, 0].min().round(1), X2[:, 0].max().round(1), X2[:, 1].min().round(1), X2[:, 1].max().round(1), "toy ratio", tp.explained_variance_ratio_.round(2))
