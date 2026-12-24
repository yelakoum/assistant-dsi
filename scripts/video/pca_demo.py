# Exact code shown in the PCA video (src/videos/pca/data.ts).
from sklearn.datasets import load_digits
from sklearn.decomposition import PCA
X, y = load_digits(return_X_y=True)
print(X.shape)
pca = PCA(n_components=2)
X2 = pca.fit_transform(X)
print(X2.shape)
r = pca.explained_variance_ratio_
print(r.round(2), r.sum().round(2))
