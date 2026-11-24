# Exact code shown in the K-means video (src/videos/kmeans/data.ts).
import numpy as np
from sklearn.cluster import KMeans
rng = np.random.default_rng(0)
centres = [[25, 30], [45, 80], [65, 40]]
X = np.vstack([rng.normal(c, 6, (40, 2))
               for c in centres])
model = KMeans(n_clusters=3, n_init=10,
               random_state=0)
model.fit(X)
print(model.cluster_centers_.round(1))
print(model.predict([[30, 35]]))
