# Exact code shown in the attention video (src/videos/attention/data.ts).
import numpy as np
mots = "le chat boit son lait car il a soif"
K = np.array([[.1, 0], [2.6, 1.2], [.2, .8],
              [.1, .3], [.8, -.6], [0, .2],
              [1, .5], [.1, .1], [.3, 1.2]])
q = np.array([1.5, .8])        # « il »
s = K @ q / np.sqrt(2)         # scores
a = np.exp(s) / np.exp(s).sum()  # softmax
i = a.argmax()
print(mots.split()[i], round(a[i], 2))
print(a.round(2))
