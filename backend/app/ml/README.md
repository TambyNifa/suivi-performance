# Module ML académique

Le module n'infère jamais une décision académique à partir d'une moyenne ou du
statut d'une inscription. Les lignes cibles proviennent uniquement de
`resultats_academiques`; les décisions de réussite et d'échec doivent être
fournies explicitement après confirmation auprès de l'établissement.

## Préconditions

- Ajouter des décisions définitives réelles dans `resultats_academiques`.
- Confirmer les valeurs de décision correspondant à la réussite et à l'échec.
- Une ligne doit disposer d'un résultat antérieur pour fournir des variables
  historiques ; les premiers résultats d'un étudiant ne sont donc pas des
  exemples d'entraînement.
- Les années doivent être au format `AAAA-AAAA`, avec semestres `S1` ou `S2`.

Les variables n'utilisent que les résultats antérieurs du même étudiant et du
même parcours. Les résultats du semestre cible ne sont jamais des variables.
La séparation test est chronologique et réserve des étudiants entiers ; aucun
étudiant n'est partagé entre entraînement, validation et test. Les modèles
candidats sont comparés sur validation ;
le test chronologique indépendant ne sert pas au choix du modèle.

## Dépendances et lancement

Installer les dépendances backend puis lancer depuis `backend` :

```powershell
python -m app.ml.train `
  --success-decisions "<décisions réussite confirmées>" `
  --failure-decisions "<décisions échec confirmées>" `
  --version "1.0.0" `
  --risk-low-max 0.25 `
  --risk-medium-max 0.60
```

Les décisions et seuils ci-dessus sont des exemples de paramètres, pas des
valeurs institutionnelles. Ne les utiliser qu'après validation. Les seuils
définissent respectivement les frontières FAIBLE/MOYEN et MOYEN/ÉLEVÉ de la
probabilité d'échec. Les artefacts sont écrits uniquement après une évaluation
chronologique suffisamment fournie (au moins 30 étudiants de test et 5
exemples par classe). En dessous, le rapport est affiché et aucun modèle n'est
sauvegardé.

Les probabilités sont calibrées par sigmoid avec validation croisée groupée
par étudiant. Si le nombre d'étudiants ou la répartition des classes ne permet
pas cette calibration, l'entraînement s'arrête sans sauvegarder de modèle.
Le Brier Score est aussi rapporté pour juger la qualité probabiliste.
