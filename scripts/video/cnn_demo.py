# Exact code shown in the CNN video (src/videos/cnn/data.ts).
import numpy as np
from scipy.signal import correlate2d
from sklearn.datasets import load_digits
img = load_digits().images[0]   # un « 0 »
filtre = np.array([[-1, 0, 1],
                   [-1, 0, 1],
                   [-1, 0, 1]])
carte = correlate2d(img, filtre,
                    mode="valid")
print(carte.shape)
print(carte.max(), carte.min())
