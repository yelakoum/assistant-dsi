# Exact code shown in "Comment marche ChatGPT #2 : le mot suivant".
import numpy as np
mots = ["lait", "café", "jus", "thé"]
logits = np.array([3.2, 1.4, 1.0, 0.6])
for T in [1.0, 0.5, 2.0]:  # température
    e = np.exp(logits / T)
    print(T, (e / e.sum()).round(2))
