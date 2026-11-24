# Exact code shown in the kernel trick video (src/videos/kernel-trick/data.ts).
from sklearn.datasets import make_circles
from sklearn.svm import SVC
X, y = make_circles(
    200, factor=0.35, noise=0.07,
    random_state=4)
lin = SVC(kernel="linear").fit(X, y)
rbf = SVC(kernel="rbf").fit(X, y)
print(lin.score(X, y))
print(rbf.score(X, y))
