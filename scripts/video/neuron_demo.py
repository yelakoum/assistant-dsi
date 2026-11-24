# Exact code shown in the neuron video (src/videos/neuron/data.ts).
import numpy as np
x = np.array([1.0, 0.3])   # entrées
w = np.array([2.0, -1.5])  # poids
b = -0.05                  # biais
z = x @ w + b
p = 1 / (1 + np.exp(-z))
print(round(z, 2), round(p, 2))
