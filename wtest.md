| Attribut | Description | Type | Taille |
| --- | --- | --- | --- |
| `id_mention` | Identifiant unique de la mention (Clé primaire) | N | 11 |
| `nom_mention` | Libellé ou nom de la mention | AN | 100 |
| `description` | Description détaillée de la mention | AN | 255 |
| `id_parcours` | Identifiant unique du parcours (Clé primaire) | N | 11 |
| `id_mention` | Référence vers la mention associée (Clé étrangère) | N | 11 |
| `nom_parcours` | Libellé ou nom du parcours | AN | 100 |
| `description` | Description détaillée du parcours | AN | 255 |
| `id_matiere` | Identifiant unique de la matière (Clé primaire) | N | 11 |
| `code_matiere` | Code d'identification de la matière (ex: INF101) | AN | 20 |
| `nom_matiere` | Intitulé complet de la matière | AN | 100 |
| `id_parcours` | Référence vers le parcours concerné (Clé étrangère) | N | 11 |
| `niveau` | Niveau d'études de la matière (ex: L1, L2, M1) | AN | 20 |
| `semestre` | Semestre d'enseignement de la matière (ex: S1, S2) | AN | 10 |
| `coefficient` | Coefficient pondérateur de la matière | N | 5 |
| `credits` | Nombre de crédits ECTS attribués à la matière | N | 5 |
| `id_etudiant` | Identifiant unique de l'étudiant (Clé primaire) | N | 11 |
| `nom` | Nom de famille de l'étudiant | AN | 100 |
| `prenom` | Prénom(s) de l'étudiant | AN | 100 |
| `matricule` | Numéro de matricule unique de l'étudiant | AN | 30 |
| `telephone` | Numéro de téléphone de contact de l'étudiant | AN | 20 |
| `sexe` | Sexe ou genre de l'étudiant (ex: M, F) | AN | 10 |
| `adresse` | Adresse postale de résidence de l'étudiant | AN | 255 |
| `id_inscription` | Identifiant unique de l'inscription (Clé primaire) | N | 11 |
| `id_etudiant` | Référence vers l'étudiant inscrit (Clé étrangère) | N | 11 |
| `id_parcours` | Référence vers le parcours choisi (Clé étrangère) | N | 11 |
| `annee_universitaire` | Année académique de l'inscription (ex: 2025-2026) | AN | 20 |
| `niveau` | Niveau d'études de l'inscription (ex: L1, L2, M2) | AN | 20 |
| `statut` | État actuel de l'inscription (ex: Validée, En cours) | AN | 30 |
| `date_inscription` | Date et heure d'enregistrement de l'inscription | D | - |
| `id_evaluation` | Identifiant unique de l'évaluation (Clé primaire) | N | 11 |
| `id_matiere` | Référence vers la matière évaluée (Clé étrangère) | N | 11 |
| `titre` | Intitulé de l'évaluation (ex: Examen final, TP 1) | AN | 100 |
| `type_evaluation` | Nature de l'épreuve (ex: Contrôle continu, Examen) | AN | 50 |
| `date_evaluation` | Date et heure du déroulement de l'évaluation | D | - |
| `ponderation` | Poids ou pourcentage de l'évaluation dans la moyenne | N | 5 |
| `note_maximale` | Barème ou note maximale possible (ex: 20) | N | 5 |
| `id_utilisateur` | Identifiant unique de l'utilisateur (Clé primaire) | N | 11 |
| `nom` | Nom de famille de l'utilisateur | AN | 100 |
| `prenom` | Prénom(s) de l'utilisateur | AN | 100 |
| `email` | Adresse électronique de connexion et de contact | AN | 150 |
| `mot_de_passe` | Mot de passe chiffré (hash) de l'utilisateur | AN | 255 |
| `role` | Rôle ou profil d'accès (ex: Admin, Enseignant) | AN | 30 |
| `date_naissance` | Date de naissance de l'utilisateur | D | - |
| `telephone` | Numéro de téléphone de l'utilisateur | AN | 20 |
| `actif` | Indique si le compte utilisateur est actif (Vrai/Faux) | B | 1 |
| `date_creation` | Date et heure de création du compte utilisateur | D | - |
| `id_note` | Identifiant unique de la note (Clé primaire) | N | 11 |
| `id_evaluation` | Référence vers l'évaluation concernée (Clé étrangère) | N | 11 |
| `id_etudiant` | Référence vers l'étudiant noté (Clé étrangère) | N | 11 |
| `note_obtenue` | Valeur de la note obtenue par l'étudiant | N | 5 |
| `id_saisie_par` | Référence vers l'utilisateur ayant saisi la note (Clé étrangère) | N | 11 |
| `date_saisie` | Date et heure d'enregistrement de la note | D | - |
| `id_resultat` | Identifiant unique du résultat académique (Clé primaire) | N | 11 |
| `id_inscription` | Référence vers l'inscription associée (Clé étrangère) | N | 11 |
| `semestre` | Semestre concerné par le résultat (ex: S1, S2) | AN | 10 |
| `moyenne_semestre` | Moyenne générale calculée pour le semestre | N | 5 |
| `credits_obtenus` | Total des crédits validés durant le semestre | N | 5 |
| `decision` | Décision du jury (ex: Admis, Ajourné, Rattrapage) | AN | 50 |
| `date_calcul` | Date et heure du calcul du résultat | D | - |
| `id_prediction` | Identifiant unique de la prédiction (Clé primaire) | N | 11 |
| `id_etudiant` | Référence vers l'étudiant concerné (Clé étrangère) | N | 11 |
| `id_inscription` | Référence vers l'inscription concernée (Clé étrangère) | N | 11 |
| `semestre_cible` | Semestre visé par l'analyse prédictive | AN | 10 |
| `algorithme` | Nom de l'algorithme de Machine Learning utilisé | AN | 100 |
| `version_modele` | Numéro de version du modèle prédictif | AN | 20 |
| `classe_predite` | Catégorie ou résultat prédit par le modèle | AN | 50 |
| `niveau_risque` | Niveau de risque d'échec estimé (ex: Faible, Élevé) | AN | 30 |
| `probabilite` | Score de probabilité ou indice de confiance de la prédiction | N | 5 |
| `date_prediction` | Date et heure de génération de la prédiction | D | - |