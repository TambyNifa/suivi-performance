export const navigation = [
  { id: "dashboard", label: "Tableau de bord", icon: "dashboard", groupe: "Principal", roles: ["ADMIN", "SCOLARITE"] },
  { id: "mentions", label: "Mentions", icon: "mentions", groupe: "Gestion académique", roles: ["ADMIN", "SCOLARITE"] },
  { id: "parcours", label: "Parcours", icon: "parcours", groupe: "Gestion académique", roles: ["ADMIN", "SCOLARITE"] },
  { id: "etudiants", label: "Étudiants", icon: "utilisateurs", groupe: "Gestion académique", roles: ["ADMIN", "SCOLARITE"] },
  { id: "inscriptions", label: "Inscriptions", icon: "inscriptions", groupe: "Gestion académique", roles: ["ADMIN", "SCOLARITE"] },
  { id: "matieres", label: "Matières", icon: "matieres", groupe: "Gestion académique", roles: ["ADMIN", "SCOLARITE"] },
  { id: "evaluations", label: "Évaluations", icon: "evaluations", groupe: "Gestion académique", roles: ["ADMIN", "SCOLARITE"] },
  { id: "notes", label: "Notes", icon: "notes", groupe: "Gestion académique", roles: ["ADMIN", "SCOLARITE"] },
  { id: "predictions", label: "Prédictions", icon: "predictions", groupe: "Analyse", roles: ["ADMIN", "SCOLARITE"] },
  { id: "resultats", label: "Calcul des résultats", icon: "evaluations", groupe: "Analyse", roles: ["ADMIN", "SCOLARITE"] },
  { id: "utilisateurs", label: "Utilisateurs", icon: "utilisateurs", groupe: "Administration", roles: ["ADMIN"] },
  { id: "parametres", label: "Paramètres", icon: "parametres", groupe: "Administration", roles: ["ADMIN"] },
  { id: "mes-informations", label: "Mes informations", icon: "utilisateurs", groupe: "Mon espace", roles: ["ETUDIANT"] },
];

export const groupes = [
  "Principal",
  "Gestion académique",
  "Analyse",
  "Administration",
  "Mon espace",
];

export function obtenirPage(pageId, role) {
  const accessible = navigation.filter((item) => item.roles.includes(role));
  return accessible.find((item) => item.id === pageId) || accessible[0];
}
