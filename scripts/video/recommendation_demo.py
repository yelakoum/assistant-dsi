# Exact code shown in the recommendation video (src/videos/recommendation/data.ts).
import numpy as np
from numpy.linalg import norm
# chats, foot, cuisine, gaming, IA
notes = np.array([[5, 0, 4, 1, 0],   # toi
                  [5, 1, 4, 0, 5],   # Sara
                  [0, 5, 1, 4, 2],   # Adam
                  [1, 4, 0, 5, 1]])  # Lina
toi, autres = notes[0, :4], notes[1:]
def cos(a, b):
    return a @ b / (norm(a) * norm(b))
sim = np.array([cos(toi, u[:4])
                for u in autres])
print(sim.round(2))
ia = autres[:, 4]
print((sim @ ia / sim.sum()).round(1))
