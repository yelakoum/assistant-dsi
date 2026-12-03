# Exact code shown in the backprop video (src/videos/backprop/data.ts).
import numpy as np
sig = lambda z: 1 / (1 + np.exp(-z))
x, y = 1.0, 1.0      # entrée, cible
w1, w2 = 0.5, 0.4    # poids
for step in range(101):
    h = sig(w1 * x)           # avant
    y_hat = w2 * h
    loss = (y_hat - y) ** 2
    d = 2 * (y_hat - y)       # arrière
    g2 = d * h
    g1 = d * w2 * h * (1 - h) * x
    w1, w2 = w1 - 0.5 * g1, w2 - 0.5 * g2
    if step in (0, 100):
        print(step, round(loss, 3))
