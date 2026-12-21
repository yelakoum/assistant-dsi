# Exact code shown in "Comment marche ChatGPT #4 : l'entraînement".
from collections import Counter, defaultdict
texte = ("le chat boit du lait . "
         "le chien boit de l'eau . "
         "le chat dort . "
         "le chat boit du lait .").split()
suite = defaultdict(Counter)
for a, b in zip(texte, texte[1:]):
    suite[a][b] += 1      # on apprend
print(suite["chat"].most_common())
print(suite["boit"].most_common())
