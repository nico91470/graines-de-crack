// Graines de Crack — programmes de travail individuel.
// Les programmes viennent des fichiers programmes/*.json.
// La progression du joueur est enregistrée uniquement sur l'appareil (localStorage).

(function () {
  "use strict";

  const CLE = "graines-de-crack:v1";
  const app = document.getElementById("app");
  const btnProfil = document.getElementById("btn-profil");
  const btnReset = document.getElementById("btn-reset");

  let postes = [];      // contenu de programmes/index.json
  let programme = null; // programme du poste choisi
  let semaineActive = 1;

  // ---------- Stockage local ----------

  function etatVide() {
    return { profil: null, fait: {}, tests: {} };
  }

  function charger() {
    try {
      const brut = localStorage.getItem(CLE);
      if (!brut) return etatVide();
      return Object.assign(etatVide(), JSON.parse(brut));
    } catch (e) {
      return etatVide();
    }
  }

  function sauver() {
    try {
      localStorage.setItem(CLE, JSON.stringify(etat));
    } catch (e) {
      alerte("Impossible d'enregistrer sur ce téléphone (navigation privée ?).");
    }
  }

  let etat = charger();

  // ---------- Utilitaires ----------

  function el(tag, attrs, ...enfants) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") n.className = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (v === true) n.setAttribute(k, "");
      else if (v !== false && v != null) n.setAttribute(k, v);
    }
    for (const e of enfants.flat()) {
      if (e == null || e === false) continue;
      n.append(e instanceof Node ? e : document.createTextNode(String(e)));
    }
    return n;
  }

  function aujourdhui() {
    return new Date().toISOString().slice(0, 10);
  }

  function dateCourte(iso) {
    const [a, m, j] = iso.split("-");
    return `${j}/${m}/${a.slice(2)}`;
  }

  function alerte(msg) {
    app.prepend(el("div", { class: "carte consigne" }, msg));
  }

  async function lireJson(chemin) {
    const r = await fetch(chemin, { cache: "no-cache" });
    if (!r.ok) throw new Error(`${chemin} : ${r.status}`);
    return r.json();
  }

  // ---------- Écran : profil ----------

  function ecranProfil() {
    btnProfil.hidden = true;
    let posteChoisi = etat.profil ? etat.profil.poste : null;

    const champ = el("input", {
      type: "text", id: "prenom", maxlength: "30", autocomplete: "given-name",
      placeholder: "Ton prénom", value: etat.profil ? etat.profil.prenom : ""
    });

    const valider = el("button", { class: "btn large", disabled: !posteChoisi }, "C'est parti !");

    const grille = el("div", { class: "postes" },
      postes.map(p => {
        const b = el("button", {
          class: "poste" + (p.id === posteChoisi ? " actif" : ""),
          type: "button",
          onclick: () => {
            posteChoisi = p.id;
            grille.querySelectorAll(".poste").forEach(x => x.classList.remove("actif"));
            b.classList.add("actif");
            valider.disabled = false;
          }
        }, el("span", {}, p.icone), p.nom);
        return b;
      })
    );

    valider.addEventListener("click", () => {
      etat.profil = { prenom: champ.value.trim(), poste: posteChoisi };
      sauver();
      demarrer();
    });

    app.replaceChildren(
      el("h2", {}, "Bienvenue !"),
      el("p", { class: "muted" }, "Choisis ton poste pour recevoir ton programme de travail individuel."),
      el("label", { for: "prenom" }, "Prénom (facultatif)"),
      champ,
      el("label", {}, "Ton poste"),
      grille,
      valider
    );
  }

  // ---------- Écran : programme ----------

  function cleSeance(semaine, idSeance) {
    return `${semaine}-${idSeance}`;
  }

  function faitsDuPoste() {
    const id = programme.id;
    if (!etat.fait[id]) etat.fait[id] = {};
    return etat.fait[id];
  }

  function testsDuPoste() {
    const id = programme.id;
    if (!etat.tests[id]) etat.tests[id] = [];
    return etat.tests[id];
  }

  function semaineEnCours() {
    // Première semaine qui n'est pas terminée.
    const faits = faitsDuPoste();
    for (const s of programme.semaines) {
      const toutes = programme.seances.every(x => faits[cleSeance(s.numero, x.id)]);
      if (!toutes) return s.numero;
    }
    return programme.semaines[programme.semaines.length - 1].numero;
  }

  function ecranProgramme() {
    btnProfil.hidden = false;
    const faits = faitsDuPoste();
    const total = programme.semaines.length * programme.seances.length;
    const nbFaits = Object.keys(faits).length;
    const pct = Math.round((nbFaits / total) * 100);
    const prenom = etat.profil.prenom;
    const infoPoste = postes.find(p => p.id === programme.id) || {};

    // En-tête et progression
    const entete = el("section", {},
      el("h2", {}, prenom ? `Salut ${prenom} ${infoPoste.icone || ""}` : `${infoPoste.icone || ""} ${programme.nom}`),
      el("p", { class: "muted" }, programme.description),
      el("div", { class: "progression" }, el("div", { style: `width:${pct}%` })),
      el("p", { class: "small muted" }, `${nbFaits} séance${nbFaits > 1 ? "s" : ""} sur ${total} · ${pct} %`)
    );

    // Onglets des semaines
    const onglets = el("div", { class: "onglets", role: "tablist" },
      programme.semaines.map(s => {
        const finie = programme.seances.every(x => faits[cleSeance(s.numero, x.id)]);
        return el("button", {
          class: "onglet" + (s.numero === semaineActive ? " actif" : ""),
          role: "tab",
          onclick: () => { semaineActive = s.numero; ecranProgramme(); }
        }, `Sem. ${s.numero}`, finie ? el("span", { class: "ok" }, " ✓") : null);
      })
    );

    const semaine = programme.semaines.find(s => s.numero === semaineActive);

    const consigne = el("div", { class: "carte consigne" },
      el("h3", {}, `Semaine ${semaine.numero} : ${semaine.focus}`),
      el("div", {}, semaine.consigne)
    );

    // Séances de la semaine
    const seances = programme.seances.map(s => {
      const cle = cleSeance(semaine.numero, s.id);
      const date = faits[cle];

      const case_ = el("button", {
        class: "btn",
        style: date ? "background:#66706b" : "",
        onclick: (ev) => {
          ev.preventDefault();
          if (faits[cle]) delete faits[cle];
          else faits[cle] = aujourdhui();
          sauver();
          ecranProgramme();
        }
      }, date ? "Annuler" : "✓ Séance faite");

      return el("details", { class: "carte seance" + (date ? " faite" : "") },
        el("summary", {},
          el("span", { class: "lettre" }, date ? "✓" : s.id),
          el("span", { class: "titre" },
            el("strong", {}, s.titre),
            el("span", { class: "small muted" }, date ? `Faite le ${dateCourte(date)}` : s.objectif)
          )
        ),
        s.exercices.map(x => el("div", { class: "exercice" },
          el("div", { class: "tete" }, el("span", {}, x.nom), el("span", { class: "dosage" }, x.dosage)),
          el("p", {}, x.description)
        )),
        el("div", { style: "margin-top:12px" }, case_)
      );
    });

    app.replaceChildren(
      entete,
      onglets,
      consigne,
      ...seances,
      blocTest(),
      blocInfos()
    );
  }

  function blocTest() {
    const t = programme.test;
    const tests = testsDuPoste();
    const plusHaut = t.meilleur !== "bas";
    const valeurs = tests.map(x => x.valeur);
    const record = valeurs.length ? (plusHaut ? Math.max(...valeurs) : Math.min(...valeurs)) : null;

    const champ = el("input", {
      type: "number", inputmode: "decimal", step: "any", min: "0",
      placeholder: `Résultat (${t.unite})`
    });

    const ajouter = el("button", {
      class: "btn",
      onclick: () => {
        const v = parseFloat(String(champ.value).replace(",", "."));
        if (isNaN(v)) { champ.focus(); return; }
        tests.push({ date: aujourdhui(), valeur: v });
        sauver();
        ecranProgramme();
      }
    }, "Ajouter");

    const liste = el("ul", { class: "historique" },
      tests.slice().reverse().map((x, i) => {
        const indexReel = tests.length - 1 - i;
        return el("li", {},
          el("span", {}, dateCourte(x.date)),
          el("span", { class: x.valeur === record ? "record" : "" },
            `${x.valeur} ${t.unite}${x.valeur === record ? " 🏆" : ""}`,
            el("button", {
              class: "link danger", title: "Supprimer",
              onclick: () => { tests.splice(indexReel, 1); sauver(); ecranProgramme(); }
            }, "✕")
          )
        );
      })
    );

    return el("section", { class: "carte" },
      el("h3", {}, `📏 Test : ${t.nom}`),
      el("p", { class: "small muted" }, t.description),
      el("div", { class: "test-saisie" }, champ, ajouter),
      record != null ? el("p", { class: "small" }, "Record : ", el("span", { class: "record" }, `${record} ${t.unite}`)) : null,
      tests.length ? liste : null
    );
  }

  function blocInfos() {
    return el("section", { class: "carte" },
      el("h3", {}, "🎒 Matériel"),
      el("ul", { class: "conseils" }, programme.materiel.map(m => el("li", {}, m))),
      el("h3", { style: "margin-top:14px" }, "💡 Conseils"),
      el("ul", { class: "conseils" }, programme.conseils.map(c => el("li", {}, c)))
    );
  }

  // ---------- Démarrage ----------

  async function demarrer() {
    try {
      if (!postes.length) postes = (await lireJson("programmes/index.json")).postes;

      if (!etat.profil || !postes.some(p => p.id === etat.profil.poste)) {
        ecranProfil();
        return;
      }

      const info = postes.find(p => p.id === etat.profil.poste);
      programme = await lireJson("programmes/" + info.fichier);
      semaineActive = semaineEnCours();
      ecranProgramme();
      window.scrollTo(0, 0);
    } catch (e) {
      app.replaceChildren(
        el("div", { class: "carte consigne" },
          el("strong", {}, "Impossible de charger les programmes."),
          el("p", { class: "small" }, "La page doit être ouverte depuis un site web (pas en double-cliquant sur le fichier). Détail : " + e.message)
        )
      );
    }
  }

  btnProfil.addEventListener("click", ecranProfil);

  btnReset.addEventListener("click", () => {
    if (!confirm("Effacer ta progression et tes tests sur ce téléphone ?")) return;
    etat = etatVide();
    sauver();
    demarrer();
  });

  demarrer();
})();
