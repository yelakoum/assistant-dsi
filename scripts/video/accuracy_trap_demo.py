# Exact code shown in the accuracy-trap video (src/videos/accuracy-trap/data.ts).
from sklearn.datasets import \
    make_classification
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score
from sklearn.metrics import recall_score
X, y = make_classification(1000,
    weights=[0.99], flip_y=0,
    random_state=0)
print(y.sum())
nul = DummyClassifier().fit(X, y)
p = nul.predict(X)
print(accuracy_score(y, p))
print(recall_score(y, p))
