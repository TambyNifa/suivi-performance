import { useCallback, useEffect, useState } from "react";

export function useListe(charger) {
  const [donnees, setDonnees] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  const recharger = useCallback(async () => {
    setChargement(true);
    setErreur(null);

    try {
      const resultat = await charger();
      setDonnees(Array.isArray(resultat) ? resultat : []);
    } catch (e) {
      setErreur(e.message || "Impossible de charger les données.");
      setDonnees([]);
    } finally {
      setChargement(false);
    }
  }, [charger]);

  useEffect(() => {
    recharger();
  }, [recharger]);

  return { donnees, chargement, erreur, recharger };
}
