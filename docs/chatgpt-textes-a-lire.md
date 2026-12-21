# « Comment marche ChatGPT » — textes à enregistrer

**Comment enregistrer (5 minutes par vidéo) :**
- **Un fichier par vidéo** (4 fichiers au total), avec le téléphone, l'app « Dictaphone » suffit.
- Pièce calme, téléphone à 15–20 cm de la bouche, pas de musique derrière.
- Lis le texte **tel quel** (les chiffres doivent rester les mêmes : ils s'affichent à l'écran).
- **Fais une pause d'environ 1 seconde entre chaque paragraphe** (chaque ▶). C'est ce qui me permet de caler les animations.
- Parle comme si tu expliquais à un pote : naturel, avec de l'énergie au début.
- Si tu te trompes : marque une pause de 2 secondes et reprends **le paragraphe entier**. Je couperai la mauvaise prise.
- Nomme les fichiers `chatgpt-1`, `chatgpt-2`, `chatgpt-3`, `chatgpt-4` (n'importe quel format : m4a, mp3, wav…).

---

## Vidéo 1 — Les tokens (~55 s)

▶ Tu parles à ChatGPT tous les jours… mais il ne lit pas tes mots. Aujourd'hui, on découvre ce qu'il voit vraiment : les tokens.

▶ D'abord, ton texte est découpé en petits morceaux : des tokens. Un mot courant, c'est souvent un seul token. Mais « boit », par exemple, est coupé en deux : « bo » et « it ».

▶ Ensuite, chaque token devient un numéro. Pour l'IA, ta phrase n'est qu'une liste de nombres.

▶ C'est pour ça qu'il galère parfois à compter les lettres d'un mot : il ne voit pas les lettres, il voit des morceaux. « Fraise », pour lui, c'est « f » et « raise ».

▶ Et c'est aussi pour ça que tout se compte en tokens, pas en mots : la longueur de la conversation, le prix, les limites.

▶ En Python, la librairie tiktoken montre le vrai découpage de GPT-4o : sept tokens, et sept numéros.

▶ À retenir : ChatGPT ne lit pas des mots, il lit des tokens. Demain : comment il choisit le mot suivant. Abonne-toi !

---

## Vidéo 2 — Le mot suivant (~60 s)

▶ ChatGPT ne réfléchit pas comme toi. Il fait une seule chose, en boucle : deviner le mot suivant. Aujourd'hui, on regarde comment.

▶ Prends le début : « Le chat boit du… ». Le modèle donne un score à chaque mot possible, puis il transforme ces scores en probabilités.

▶ Lait : soixante-quatorze pour cent. Café : douze. Jus : huit. Thé : six. Il tire un mot au hasard, en suivant ces probabilités.

▶ Il ajoute ce mot au texte… et il recommence. Mot après mot, il écrit toute sa réponse. C'est ce qu'on appelle un modèle autorégressif.

▶ Et la température ? Elle règle le hasard. Basse : « lait » monte à quatre-vingt-seize pour cent, il devient prévisible. Haute : « lait » descend à cinquante, il devient plus créatif.

▶ En Python : une softmax, divisée par la température. Trois températures, trois façons de choisir.

▶ À retenir : ChatGPT prédit le mot suivant, encore et encore. Demain : comment il comprend le sens des mots. Abonne-toi !

---

## Vidéo 3 — Les embeddings (~60 s)

▶ Comment une IA sait que « chat » et « chien » se ressemblent ? Aujourd'hui, on apprend les embeddings.

▶ Chaque token devient un vecteur : une liste de nombres, comme une position sur une carte. ChatGPT en utilise des milliers par mot. Ici, on en garde deux.

▶ Sur cette carte, les mots de sens proche se retrouvent proches. Chat et chien, d'un côté. Roi et reine, de l'autre.

▶ Pour mesurer la ressemblance, on regarde l'angle entre deux vecteurs : c'est la similarité cosinus. Chat et chien : zéro virgule quatre-vingt-seize. Presque pareil !

▶ Et le plus fou : les directions ont un sens. Roi, moins homme, plus femme… tombe pile sur reine !

▶ En Python, avec NumPy : la similarité cosinus, puis le calcul roi moins homme plus femme. Réponse : reine.

▶ À retenir : un embedding, c'est le sens d'un mot transformé en position. Demain : comment ChatGPT a été entraîné. Abonne-toi !

---

## Vidéo 4 — L'entraînement (~65 s)

▶ Comment ChatGPT est-il devenu aussi fort ? En trois étapes. Aujourd'hui, on les découvre.

▶ Étape un : le pré-entraînement. Le modèle lit une quantité énorme de textes, et s'entraîne à deviner le mot suivant. Des milliards et des milliards de fois.

▶ À chaque erreur, ses poids sont corrigés, avec la rétropropagation qu'on a vue la semaine dernière. Petit à petit, il apprend la langue… et plein de connaissances.

▶ Étape deux : le fine-tuning. Des humains écrivent des exemples de questions et de bonnes réponses. Le modèle apprend à se comporter comme un assistant.

▶ Étape trois : des humains comparent plusieurs réponses du modèle, et choisissent la meilleure. Le modèle apprend leurs préférences : c'est le RLHF.

▶ Pour sentir l'idée, voici un mini-modèle en Python : il lit quelques phrases et compte quel mot vient après chaque mot. Après « chat » : « boit », vu deux fois. ChatGPT apprend aussi le mot suivant… mais avec un réseau de neurones géant.

▶ À retenir : pré-entraînement, fine-tuning, et RLHF. Quel sujet tu veux ensuite ? Dis-le en commentaire, et abonne-toi !
