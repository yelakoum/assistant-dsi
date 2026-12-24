# assistant-dsi

## Vidéos TikTok (Remotion)

Format : 1080x1920, 60 fps, H.264, `yuv420p` (BT.709), CRF 18, audio 320k — voir `remotion.config.ts` et `src/config.ts`.

| Composition | Sujet | Langue | Code |
|---|---|---|---|
| `ListComprehension` | List comprehension vs boucle `for` (~20 s) | anglais | `src/videos/list-comprehension/` |
| `LinearRegression` | Régression linéaire + exemple scikit-learn (~58 s) | français | `src/videos/linear-regression/` |
| `GradientDescent` | Partie 2 : formule, score d'erreur, descente de gradient, quiz (~79 s) | français | `src/videos/gradient-descent/` |
| `Ep1LogisticRegression` | Série « ML en 1 minute » #1 : régression logistique, spam ou pas (~51 s) | français | `src/videos/logistic-regression/` |
| `Ep2Knn` | Série #2 : KNN, chat ou chien (~44 s) | français | `src/videos/knn/` |
| `Ep3DecisionTree` | Série #3 : arbre de décision et entropie, réussir son examen (~78 s, avec bruitages) | français | `src/videos/decision-tree/` |
| `Entropie` | Vidéo longue : l'entropie expliquée en détail, 4 chapitres (~2 min 52, avec bruitages) | français | `src/videos/entropy/` |
| `SVM` | Vidéo longue : le SVM en profondeur (intro + code, x₊/x₋, marge = 2/‖w‖, optimisation) (~2 min 40) | français | `src/videos/svm/` |
| `W1KernelTrick` | Semaine, jour 1 : le kernel trick (anneaux → 3D → cercle, 60 % vs 100 %) (~59 s) | français | `src/videos/kernel-trick/` |
| `W2Overfitting` | Semaine, jour 2 : l'overfitting (degrés 1 / 3 / 9, erreur train vs test) (~53 s) | français | `src/videos/overfitting/` |
| `W3Kmeans` | Semaine, jour 3 : le K-means (clients, assigner / déplacer jusqu'à convergence) (~51 s) | français | `src/videos/kmeans/` |
| `W4Neuron` | Semaine, jour 4 : le neurone artificiel (poids, biais, sigmoïde, réseau) (~63 s) | français | `src/videos/neuron/` |
| `NN1Backprop` | Réseaux de neurones, jour 1 : la rétropropagation (mini-réseau, règle de la chaîne, gradients réels) (~72 s) | français | `src/videos/backprop/` |
| `NN2Activations` | Jour 2 : les fonctions d'activation (droite ∘ droite, lunes sans / avec ReLU, vanishing gradient) (~64 s) | français | `src/videos/activations/` |
| `NN3Cnn` | Jour 3 : la convolution (image 8×8 de sklearn, filtre de bords, carte 6×6) (~64 s) | français | `src/videos/cnn/` |
| `NN4Attention` | Jour 4 : l'attention (query / key / softmax / values sur une phrase) (~68 s) | français | `src/videos/attention/` |
| `GPT1Tokens` … `GPT4Training` | Série « Comment marche ChatGPT » : tokens, mot suivant, embeddings, entraînement (voix du créateur) | français | `src/videos/chatgpt/` |
| `V1Recommandation` … `V4ACP` | Semaine 5 « viral » : recommandation (filtrage collaboratif), piège de l'accuracy, forêt aléatoire, ACP (voix Rémy) | français | `src/videos/{recommendation,accuracy-trap,random-forest,pca}/` |

```bash
npm install                      # dépendances Remotion
python3 -m venv .venv && .venv/bin/pip install -r requirements-video.txt
npm run dev                      # Remotion Studio (zones TikTok en rouge)
npm run build:linear-regression  # -> out/linear-regression.mp4
npm run build:gradient-descent   # -> out/gradient-descent.mp4
npm run build:series             # les 3 épisodes « ML en 1 minute » -> out/ep1-…, ep2-…, ep3-…
npm run build:entropie           # vidéo longue sur l'entropie -> out/entropie-explication.mp4
npm run build:svm                # vidéo longue sur le SVM -> out/svm-explication.mp4
npm run build:semaine            # les 4 Reels de la semaine -> out/semaine-1-… à semaine-4-…
npm run build:reseaux            # les 4 vidéos réseaux de neurones -> out/reseaux-1-… à reseaux-4-…
npm run build                    # toutes les vidéos
```

- Voix off : `.venv/bin/python generate_audio.py linear-regression` (sans argument : toutes les vidéos).
  Les textes, voix et vitesses sont dans `VIDEOS` en haut du script. Sorties : `public/<video>/audio/*.mp3`
  et `public/<video>/timing.json` (début/durée de chaque segment en frames + minutage mot par mot).
  La durée de chaque composition est lue dans son `timing.json` : relancer le script puis le rendu suffit.
- Les animations sont calées sur des mots de la voix off (ex. « erreur », « carré ») ; si un mot change,
  l'animation retombe sur une position par défaut dans le segment.
- `scripts/video/linear_regression_demo.py` : le code exact montré dans la vidéo de régression ;
  sa sortie réelle est recopiée dans `src/videos/linear-regression/code.ts`.
- `src/videos/gradient-descent/descent.ts` : vraie descente de gradient sur les données des appartements
  (seul `a` est appris, `b` est fixé à sa meilleure valeur). Les pas montrés et les scores affichés en sortent.
- Watermark « ML avec Youssef » sur toutes les vidéos (`src/components/Watermark.tsx`) : il change de coin
  toutes les 10 s pour ne pas pouvoir être masqué d'un seul coup. Texte modifiable via la prop `watermark`
  (dans `src/Root.tsx` ou le panneau Props du Studio ; vide = pas de watermark).
- Série « ML en 1 minute » : 7 segments par épisode (accroche, données, idée, décision, code,
  résultat, à retenir + teaser du lendemain). Pièces communes : `src/components/Episode.tsx`
  (habillage, badge de série), `Plot.tsx` (graphique), `CodeRun.tsx` (éditeur + terminal),
  `src/lib/episode.ts` (animations calées sur les mots). Le code montré est dans
  `scripts/video/{logistic_regression,knn,decision_tree}_demo.py` et sa vraie sortie dans chaque `data.ts`.
- Bruitages (`src/components/Sfx.tsx`, fichiers `public/sfx/*.wav`) : pop, whoosh, clavier, ding, tick,
  synthétisés avec ffmpeg (originaux, libres de droits). Dans une scène : `const { events, cue } = createCues()`,
  `cue(frame, "pop")` puis `<SfxTrack events={events} />`. Utilisés dans l'épisode #3.
- Intro standard « AUJOURD'HUI, ON APPREND : <SUJET> » : `src/components/TodayWeLearn.tsx`.
  Le code et la vraie sortie de chaque vidéo de la semaine sont dans `scripts/video/*_demo.py` ;
  les données exactes animées (points, ajustements, étapes du K-means) sont exportées en JSON à côté de chaque vidéo.
- **Voix du créateur** : enregistre le texte de `docs/chatgpt-textes-a-lire.md` (un fichier par vidéo, ~1 s de pause
  entre paragraphes), puis `.venv/bin/python import_voice.py chatgpt-tokens chatgpt-1.m4a`. Le script nettoie la voix,
  retrouve chaque paragraphe (en écartant les prises ratées) et cale chaque mot ; les animations suivent alors la vraie voix.
- Composants partagés dans `src/components/` (`TikTokSafeArea`, éditeur, terminal, sous-titres…).
  Les zones rouges de l'interface TikTok ne s'affichent que dans le Studio, jamais dans le rendu.
- Durées : `.venv/bin/python scripts/video/audio_duration.py public/<video>/audio/*.mp3`
- Prérequis système : `ffmpeg` / `ffprobe`
