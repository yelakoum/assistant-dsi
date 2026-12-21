# Exact code shown in "Comment marche ChatGPT #3 : les embeddings".
import numpy as np
from numpy.linalg import norm
v = {"roi": [5, 6], "reine": [5, 2],
     "homme": [1, 6], "femme": [1, 2],
     "chat": [8, 1], "chien": [7, 3]}
v = {m: np.array(x) for m, x in v.items()}
def cos(a, b):
    return a @ b / (norm(a) * norm(b))
print(round(cos(v["chat"], v["chien"]), 2))
x = v["roi"] - v["homme"] + v["femme"]
print(x, max(v, key=lambda m: cos(v[m], x)))
