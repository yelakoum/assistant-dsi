# Exact code shown in the random-forest video (src/videos/random-forest/data.ts).
from sklearn.datasets import make_moons
from sklearn.model_selection import \
    train_test_split
from sklearn.tree import \
    DecisionTreeClassifier
from sklearn.ensemble import \
    RandomForestClassifier
X, y = make_moons(500, noise=0.3,
                  random_state=2)
Xa, Xt, ya, yt = train_test_split(
    X, y, random_state=2)
arbre = DecisionTreeClassifier(
    random_state=0).fit(Xa, ya)
foret = RandomForestClassifier(
    100, random_state=0).fit(Xa, ya)
print(arbre.score(Xt, yt))
print(foret.score(Xt, yt))
