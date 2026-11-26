export const navigation = [
  { id: "dashboard", label: "Tableau de bord", icon: "dashboard", groupe: "Principal" },
  { id: "mentions", label: "Mentions", icon: "mentions", groupe: "Gestion académique" },
  { id: "parcours", label: "Parcours", icon: "parcours", groupe: "Gestion académique" },
  { id: "inscriptions", label: "Inscriptions", icon: "inscriptions", groupe: "Gestion académique" },
  { id: "matieres", label: "Matières", icon: "matieres", groupe: "Gestion académique" },
  { id: "evaluations", label: "Évaluations", icon: "evaluations", groupe: "Gestion académique" },
  { id: "notes", label: "Notes", icon: "notes", groupe: "Gestion académique" },
  { id: "predictions", label: "Prédictions", icon: "predictions", groupe: "Analyse" },
  { id: "utilisateurs", label: "Utilisateurs", icon: "utilisateurs", groupe: "Administration" },
  { id: "parametres", label: "Paramètres", icon: "parametres", groupe: "Administration" },
];

export const groupes = [
  "Principal",
  "Gestion académique",
  "Analyse",
  "Administration",
];

export function obtenirPage(pageId) {
  return navigation.find((item) => item.id === pageId) || navigation[0];
}
