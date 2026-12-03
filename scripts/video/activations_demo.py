# Exact code shown in the activations video (src/videos/activations/data.ts).
from sklearn.datasets import make_moons
from sklearn.neural_network import (
    MLPClassifier)
X, y = make_moons(200, noise=0.15,
                  random_state=0)
for act in ["identity", "relu"]:
    m = MLPClassifier((16, 16),
                      activation=act,
                      solver="lbfgs",
                      max_iter=2000,
                      random_state=0)
    m.fit(X, y)
    print(act, m.score(X, y))
