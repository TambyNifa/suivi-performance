import { useMemo, useState } from "react";
import DataTable from "./DataTable";
import FormulaireChamps from "./FormulaireChamps";
import Modal from "./Modal";
import PageHeader from "./PageHeader";
import { useListe } from "../hooks/useListe";
import { listeVide } from "../services/api";

function extraireErreur(erreur, texte) {
  const details =
    Array.isArray(erreur?.details) && erreur.details.length > 0
      ? erreur.details
      : erreur?.message
        ? [erreur.message]
        : [];

  return {
    type: "erreur",
    texte,
    details,
  };
}

export default function CrudPage({
  titre,
  description,
  icone,
  colonnes,
  champs = [],
  api,
  idCle,
  searchKeys = [],
  filtres = [],
  correspondAuxFiltres,
  apercu = false,
  messageApercu = "Ce module sera disponible prochainement.",
}) {
  const charger = api?.lister || listeVide;
  const { donnees, chargement, erreur, recharger } = useListe(charger);
  const [recherche, setRecherche] = useState("");
  const [valeursFiltres, setValeursFiltres] = useState({});
  const [modal, setModal] = useState(null);
  const [formulaire, setFormulaire] = useState({});
  const [notice, setNotice] = useState(null);
  const [soumission, setSoumission] = useState(false);

  const lignes = useMemo(() => {
    const terme = recherche.trim().toLowerCase();

    return donnees.filter((ligne) => {
      const correspondRecherche =
        !terme ||
        searchKeys.some((cle) =>
          String(ligne[cle] ?? "").toLowerCase().includes(terme),
        );
      const correspondFiltres =
        !correspondAuxFiltres ||
        correspondAuxFiltres(ligne, valeursFiltres);

      return correspondRecherche && correspondFiltres;
    });
  }, [correspondAuxFiltres, donnees, recherche, searchKeys, valeursFiltres]);

  function champsActifs(mode) {
    return champs.filter((champ) =>
      mode === "edition" ? !champ.creationSeulement : !champ.modificationSeulement,
    );
  }

  function valeursInitiales(mode, ligne) {
    const valeurs = {};

    if (mode === "edition" && ligne) {
      champs
        .filter((champ) => champ.creationSeulement)
        .forEach((champ) => {
          valeurs[champ.nom] = ligne[champ.nom] ?? "";
        });
    }

    champsActifs(mode).forEach((champ) => {
      if (ligne) {
        valeurs[champ.nom] = ligne[champ.nom] ?? "";
      } else {
        valeurs[champ.nom] = champ.valeurParDefaut ?? "";
      }
    });

    return valeurs;
  }

  function ouvrirCreation() {
    if (apercu) {
      setNotice({ type: "erreur", texte: messageApercu, details: [] });
      return;
    }

    setFormulaire(valeursInitiales("creation"));
    setNotice(null);
    setModal({ mode: "creation" });
  }

  function ouvrirEdition(ligne) {
    setFormulaire(valeursInitiales("edition", ligne));
    setNotice(null);
    setModal({ mode: "edition", id: ligne[idCle] });
  }

  function modifierChamp(nom, valeur) {
    setFormulaire((precedent) => ({ ...precedent, [nom]: valeur }));
  }

  async function enregistrer(event) {
    event.preventDefault();

    if (!api || !modal || soumission) {
      return;
    }

    const payload = {};

    champsActifs(modal.mode).forEach((champ) => {
      const valeur = formulaire[champ.nom];

      if (valeur === "" || valeur === undefined || valeur === null) {
        if (modal.mode === "edition" && !champ.obligatoire) {
          payload[champ.nom] = null;
        }
        return;
      }

      payload[champ.nom] = valeur;
    });

    setSoumission(true);
    setNotice(null);

    try {
      if (modal.mode === "creation") {
        await api.creer(payload);
      } else {
        await api.modifier(modal.id, payload);
      }

      setModal(null);
      await recharger();
      setNotice({
        type: "succes",
        texte:
          modal.mode === "creation"
            ? "Enregistrement créé avec succès."
            : "Modifications enregistrées avec succès.",
        details: [],
      });
    } catch (e) {
      setNotice(
        extraireErreur(
          e,
          modal.mode === "creation"
            ? "La création a échoué."
            : "La modification a échoué.",
        ),
      );
    } finally {
      setSoumission(false);
    }
  }

  async function supprimer(ligne) {
    if (!api) {
      return;
    }

    if (!window.confirm("Voulez-vous vraiment supprimer cet enregistrement ?")) {
      return;
    }

    setNotice(null);

    try {
      await api.supprimer(ligne[idCle]);
      await recharger();
      setNotice({
        type: "succes",
        texte: "Enregistrement supprimé avec succès.",
        details: [],
      });
    } catch (e) {
      setNotice(extraireErreur(e, "La suppression a échoué."));
    }
  }

  return (
    <div className="page">
      <PageHeader
        titre={titre}
        description={description}
        icone={icone}
        recherche={recherche}
        onRecherche={setRecherche}
        onAjouter={ouvrirCreation}
        libelleAjouter="Ajouter"
      />

      {notice && (
        <div className={`alert alert--${notice.type}`} role="status">
          <span>{notice.texte}</span>
          {notice.details?.length > 0 && (
            <ul>
              {notice.details.map((detail, index) => (
                <li key={`${detail}-${index}`}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {filtres.length > 0 && (
        <div className="crud-filters" aria-label="Filtres de la liste">
          {filtres.map((filtre) => {
            const options =
              typeof filtre.options === "function"
                ? filtre.options(donnees)
                : filtre.options;

            return (
              <label className="crud-filter" key={filtre.cle}>
                <span>{filtre.libelle}</span>
                <select
                  value={valeursFiltres[filtre.cle] || ""}
                  onChange={(event) =>
                    setValeursFiltres((precedentes) => ({
                      ...precedentes,
                      [filtre.cle]: event.target.value,
                    }))
                  }
                >
                  <option value="">{filtre.tousLibelle}</option>
                  {options.map((option) => (
                    <option key={String(option.value)} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>
      )}

      <DataTable
        colonnes={colonnes}
        donnees={lignes}
        chargement={chargement}
        erreur={erreur}
        idCle={idCle}
        surEditer={api ? ouvrirEdition : undefined}
        surSupprimer={api ? supprimer : undefined}
        messageVide={
          apercu
            ? "Les données de ce module seront affichées ici."
            : "Aucun enregistrement ne correspond à votre recherche."
        }
      />

      <Modal
        ouvert={Boolean(modal)}
        titre={modal?.mode === "edition" ? "Modifier l'enregistrement" : "Nouvel enregistrement"}
        onFermer={() => setModal(null)}
        onSubmit={enregistrer}
        libelleValider={
          soumission
            ? "Enregistrement..."
            : modal?.mode === "edition"
              ? "Enregistrer les modifications"
              : "Enregistrer"
        }
        desactive={soumission}
      >
        <FormulaireChamps
          champs={champs}
          valeurs={formulaire}
          onChange={modifierChamp}
          mode={modal?.mode}
        />
      </Modal>
    </div>
  );
}
