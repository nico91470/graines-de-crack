// Graines de Crack — deviens le meilleur à ton poste, quête après quête.
// Le contenu (postes, quêtes, rangs, fun facts) vient des fichiers programmes/*.json.
// La progression du joueur est enregistrée uniquement sur l'appareil (localStorage).

(function () {
  "use strict";

  const CLE = "graines-de-crack:v1";
  const app = document.getElementById("app");
  const btnProfil = document.getElementById("btn-profil");
  const btnReset = document.getElementById("btn-reset");
  const zoneToasts = document.getElementById("toasts");

  let config = null;    // programmes/index.json
  let funfacts = [];    // programmes/funfacts.json
  let bibliotheque = {}; // programmes/exercices.json
  let programme = null; // programme du poste choisi
  let chapitreActif = 1;
  let decalageFait = 0; // pour le bouton « un autre fun fact »

  // ---------- Stockage local ----------

  function etatVide() {
    return { profil: null, fait: {}, tests: {}, vus: {} };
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
      toast("Impossible d'enregistrer sur ce téléphone (navigation privée ?)");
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

  const aujourdhui = () => new Date().toISOString().slice(0, 10);

  function dateCourte(iso) {
    const [a, m, j] = iso.split("-");
    return `${j}/${m}/${a.slice(2)}`;
  }

  async function lireJson(chemin) {
    const r = await fetch(chemin, { cache: "no-cache" });
    if (!r.ok) throw new Error(`${chemin} : ${r.status}`);
    return r.json();
  }

  function toast(texte, or) {
    const t = el("div", { class: "toast" + (or ? " or" : "") }, texte);
    zoneToasts.append(t);
    setTimeout(() => t.remove(), 3300);
  }

  function celebrer(sur, ico, nom) {
    const fenetre = el("div", { class: "levelup", onclick: () => fenetre.remove() },
      el("div", { class: "boite" },
        el("div", { class: "ico" }, ico),
        el("div", { class: "sur" }, sur),
        el("div", { class: "nom" }, nom),
        el("button", { class: "btn" }, "Continuer")
      )
    );
    document.body.append(fenetre);
  }

  // ---------- Calculs de progression (tout est déduit des données) ----------

  const cleQuete = (chapitre, idQuete) => `${chapitre}-${idQuete}`;

  function faits() {
    return (etat.fait[programme.id] ||= {});
  }

  function tests() {
    return (etat.tests[programme.id] ||= []);
  }

  function arme() {
    return programme.armes.find(a => a.id === etat.profil.arme) || null;
  }

  function chapitreFini(numero) {
    return programme.seances.every(s => faits()[cleQuete(numero, s.id)]);
  }

  function nbRecords() {
    // Nombre de fois où un résultat a battu tous les précédents.
    const plusHaut = programme.test.meilleur !== "bas";
    let meilleur = null, n = 0;
    for (const t of tests()) {
      if (meilleur !== null && (plusHaut ? t.valeur > meilleur : t.valeur < meilleur)) n++;
      if (meilleur === null || (plusHaut ? t.valeur > meilleur : t.valeur < meilleur)) meilleur = t.valeur;
    }
    return n;
  }

  function calculXp() {
    const r = config.xp;
    const a = arme();
    let xp = 0;
    for (const sem of programme.semaines) {
      for (const s of programme.seances) {
        if (!faits()[cleQuete(sem.numero, s.id)]) continue;
        xp += r.quete;
        if (a && s.stats[a.stat]) xp += r.bonusArme;
      }
      if (chapitreFini(sem.numero)) xp += r.chapitre;
    }
    const joursTest = new Set(tests().map(t => t.date)).size;
    xp += joursTest * r.epreuve + nbRecords() * r.record;
    return xp;
  }

  function rangPour(xp) {
    let rang = config.rangs[0], suivant = null;
    for (let i = 0; i < config.rangs.length; i++) {
      if (xp >= config.rangs[i].xp) { rang = config.rangs[i]; suivant = config.rangs[i + 1] || null; }
    }
    return { rang, suivant };
  }

  function calculStats() {
    const valeurs = {}, max = {};
    for (const st of programme.stats) { valeurs[st.id] = 0; max[st.id] = 0; }
    for (const sem of programme.semaines) {
      for (const s of programme.seances) {
        const fait = faits()[cleQuete(sem.numero, s.id)];
        for (const [id, pts] of Object.entries(s.stats)) {
          max[id] += pts;
          if (fait) valeurs[id] += pts;
        }
      }
    }
    return { valeurs, max };
  }

  function nbQuetes() {
    return Object.keys(faits()).length;
  }

  function listeSucces(xp) {
    const total = programme.semaines.length * programme.seances.length;
    const n = nbQuetes();
    const chapitres = programme.semaines.filter(s => chapitreFini(s.numero)).length;
    const rangs = config.rangs.map(r => r.nom);
    const { rang } = rangPour(xp);
    const niveauRang = rangs.indexOf(rang.nom);
    return [
      { id: "premiere",  ico: "🥾", nom: "Premier pas",      ok: n >= 1 },
      { id: "chapitre",  ico: "📘", nom: "Chapitre bouclé",  ok: chapitres >= 1 },
      { id: "epreuve",   ico: "📏", nom: "Première épreuve", ok: tests().length >= 1 },
      { id: "record",    ico: "🏆", nom: "Record battu",     ok: nbRecords() >= 1 },
      { id: "moitie",    ico: "⚔️", nom: "Mi-parcours",      ok: n >= Math.ceil(total / 2) },
      { id: "titulaire", ico: "⭐", nom: "Titulaire",        ok: niveauRang >= rangs.indexOf("Titulaire") },
      { id: "crack",     ico: "💎", nom: "Crack",            ok: niveauRang >= rangs.indexOf("Crack") },
      { id: "complet",   ico: "🏁", nom: "Programme fini",   ok: n >= total },
      { id: "legende",   ico: "👑", nom: "Légende",          ok: niveauRang >= rangs.indexOf("Légende") }
    ];
  }

  function chapitreEnCours() {
    for (const s of programme.semaines) if (!chapitreFini(s.numero)) return s.numero;
    return programme.semaines[programme.semaines.length - 1].numero;
  }

  function prochaineQuete() {
    for (const sem of programme.semaines) {
      for (const s of programme.seances) {
        if (!faits()[cleQuete(sem.numero, s.id)]) return { sem, s };
      }
    }
    return null;
  }

  // Après une action : XP gagnée, nouveau rang, succès débloqués.
  function apresAction(xpAvant, messageXp) {
    const xpApres = calculXp();
    const gain = xpApres - xpAvant;
    if (gain > 0) toast(`${messageXp} · +${gain} XP`);

    const vus = (etat.vus[programme.id] ||= []);
    for (const b of listeSucces(xpApres)) {
      if (b.ok && !vus.includes(b.id)) {
        vus.push(b.id);
        toast(`${b.ico} Succès débloqué : ${b.nom}`, true);
      }
    }
    sauver();

    const avant = rangPour(xpAvant).rang, apres = rangPour(xpApres).rang;
    if (apres.xp > avant.xp) celebrer("Nouveau rang", apres.icone, apres.nom);
  }

  // ---------- Écran : création du joueur ----------

  function ecranProfil() {
    btnProfil.hidden = true;
    let posteChoisi = etat.profil ? etat.profil.poste : null;

    const champ = el("input", {
      type: "text", id: "prenom", maxlength: "30", autocomplete: "given-name",
      placeholder: "Ton prénom ou ton surnom", value: etat.profil ? etat.profil.prenom : ""
    });

    const valider = el("button", { class: "btn large", disabled: !posteChoisi }, "Suivant : mon matériel");

    const grille = el("div", { class: "grille" },
      config.postes.map(p => {
        const b = el("button", {
          class: "choix" + (p.id === posteChoisi ? " actif" : ""), type: "button",
          onclick: () => {
            posteChoisi = p.id;
            grille.querySelectorAll(".choix").forEach(x => x.classList.remove("actif"));
            b.classList.add("actif");
            valider.disabled = false;
          }
        }, el("span", { class: "ico" }, p.icone), p.nom);
        return b;
      })
    );

    valider.addEventListener("click", async () => {
      const ancienPoste = etat.profil && etat.profil.poste;
      etat.profil = {
        prenom: champ.value.trim(),
        poste: posteChoisi,
        arme: ancienPoste === posteChoisi ? etat.profil.arme : null,
        materiel: etat.profil ? etat.profil.materiel : undefined
      };
      sauver();
      await chargerProgramme();
      ecranMateriel(true);
    });

    app.replaceChildren(
      el("p", { class: "small muted", style: "letter-spacing:.15em;text-transform:uppercase;margin:0" }, "Le programme commence"),
      el("h2", {}, "Seul le meilleur deviendra un crack."),
      el("p", { class: "muted" }, "Gardien, défenseur, milieu ou attaquant : chaque joueur de l'équipe a ses quêtes. De l'XP, des rangs, et un seul rival : toi d'hier."),
      el("label", { for: "prenom" }, "Ton nom de joueur"),
      champ,
      el("label", {}, "Ton poste"),
      grille,
      valider
    );
    window.scrollTo(0, 0);
  }

  function ecranArme() {
    btnProfil.hidden = true;
    let choisie = etat.profil.arme;
    const valider = el("button", { class: "btn large", disabled: !choisie }, "Entrer dans le programme");

    const liste = el("div", { class: "liste-armes" },
      programme.armes.map(a => {
        const stat = programme.stats.find(s => s.id === a.stat);
        const b = el("button", {
          class: "choix" + (a.id === choisie ? " actif" : ""), type: "button",
          onclick: () => {
            choisie = a.id;
            liste.querySelectorAll(".choix").forEach(x => x.classList.remove("actif"));
            b.classList.add("actif");
            valider.disabled = false;
          }
        }, `${stat.icone} ${a.nom}`, el("small", {}, `${a.description} Bonus d'XP sur les quêtes ${stat.nom}.`));
        return b;
      })
    );

    valider.addEventListener("click", () => {
      etat.profil.arme = choisie;
      sauver();
      demarrer();
    });

    app.replaceChildren(
      el("h2", {}, "Choisis ton arme"),
      el("p", { class: "muted" }, "Chaque crack a une arme qui le rend unique. Choisis la tienne : les quêtes qui la renforcent rapportent plus d'XP."),
      liste,
      valider,
      el("button", { class: "btn secondaire large", onclick: () => ecranMateriel(true) }, "Retour")
    );
    window.scrollTo(0, 0);
  }

  // Écran du matériel disponible. enchainer = true pendant la création du joueur.
  function ecranMateriel(enchainer) {
    btnProfil.hidden = true;
    const dispo = new Set(etat.profil.materiel || []);

    const grille = el("div", { class: "grille" },
      el("div", { class: "choix actif" }, el("span", { class: "ico" }, "⚽"), "Un ballon", el("small", {}, "indispensable")),
      config.materiel.map(m => {
        const b = el("button", {
          class: "choix" + (dispo.has(m.id) ? " actif" : ""), type: "button", "aria-pressed": String(dispo.has(m.id)),
          onclick: () => {
            if (dispo.has(m.id)) dispo.delete(m.id); else dispo.add(m.id);
            b.classList.toggle("actif", dispo.has(m.id));
            b.setAttribute("aria-pressed", String(dispo.has(m.id)));
          }
        }, el("span", { class: "ico" }, m.icone), m.nom, m.description ? el("small", {}, m.description) : null);
        return b;
      })
    );

    const valider = el("button", {
      class: "btn large",
      onclick: () => {
        etat.profil.materiel = [...dispo];
        sauver();
        if (enchainer) ecranArme(); else demarrer();
      }
    }, enchainer ? "Suivant : choisir mon arme" : "Mettre à jour mes quêtes");

    app.replaceChildren(
      el("h2", {}, "Ton terrain d'entraînement"),
      el("p", { class: "muted" }, "Coche ce que tu as sous la main. Tes quêtes s'adaptent : pas de mur ou personne pour t'aider ? Tu auras d'autres exercices, tout aussi efficaces. Pour les plots, des bouteilles ou des chaussures suffisent."),
      grille,
      valider,
      enchainer ? el("button", { class: "btn secondaire large", onclick: ecranProfil }, "Retour") : null
    );
    window.scrollTo(0, 0);
  }

  // Choisit, pour chaque emplacement de la séance, la première variante faisable avec le matériel du joueur.
  function exercicesDe(seance) {
    const dispo = new Set(etat.profil.materiel || []);
    const resultat = [], deja = new Set();
    for (const emplacement of seance.exercices) {
      const ids = Array.isArray(emplacement) ? emplacement : [emplacement];
      const i = ids.findIndex(id => bibliotheque[id] && !deja.has(id) && bibliotheque[id].requis.every(r => dispo.has(r)));
      if (i >= 0) { deja.add(ids[i]); resultat.push({ ...bibliotheque[ids[i]], adapte: i > 0 }); }
    }
    return resultat;
  }

  // ---------- Écran principal ----------

  function blocJoueur(xp) {
    const info = config.postes.find(p => p.id === programme.id) || {};
    const { rang, suivant } = rangPour(xp);
    const a = arme();
    const pct = suivant ? Math.round(((xp - rang.xp) / (suivant.xp - rang.xp)) * 100) : 100;

    return el("section", { class: "carte joueur" },
      el("div", { class: "joueur-tete" },
        el("div", { class: "avatar" }, info.icone || "⚽"),
        el("div", {},
          el("div", { class: "joueur-nom" }, etat.profil.prenom || "Joueur mystère"),
          el("span", { class: "rang" }, `${rang.icone} ${rang.nom}`),
          el("div", { class: "small muted" }, programme.nom)
        )
      ),
      el("div", { class: "xp-ligne" },
        el("span", {}, `${xp} XP`),
        el("span", {}, suivant ? `${suivant.icone} ${suivant.nom} à ${suivant.xp} XP` : "Rang maximum atteint")
      ),
      el("div", { class: "barre or" }, el("div", { style: `width:${pct}%` })),
      a ? el("div", { class: "arme" }, "Arme : ", el("strong", {}, a.nom), ` · ${a.description}`) : null
    );
  }

  function blocFunfact() {
    const pour = funfacts.filter(f => f.postes.includes(programme.id) || f.postes.includes("tous"));
    if (!pour.length) return null;
    const jour = Math.floor(Date.now() / 86400000);
    const f = pour[(jour + decalageFait) % pour.length];
    return el("section", { class: "carte funfact" },
      el("h3", {}, "💡 Le savais-tu ?"),
      el("div", {}, f.fait),
      el("div", { class: "axe" }, "➜ ", f.axe),
      el("button", { class: "link", style: "margin-top:6px", onclick: () => { decalageFait++; ecranPrincipal(); } }, "Un autre fun fact")
    );
  }

  function blocQueteDuJour() {
    const p = prochaineQuete();
    if (!p) {
      return el("section", { class: "carte quete-jour" },
        el("h3", {}, "🏁 Programme terminé"),
        el("div", {}, "Tu as accompli toutes les quêtes. Recommence l'épreuve pour battre encore ton record !")
      );
    }
    return el("section", { class: "carte quete-jour" },
      el("h3", {}, "🎯 Prochaine quête"),
      el("div", { class: "small muted" }, `Chapitre ${p.sem.numero} · ${p.sem.chapitre}`),
      el("div", { class: "nom" }, p.s.quete),
      el("div", { class: "muted small" }, `${p.s.titre} · ${p.s.objectif}`),
      el("button", {
        class: "btn large",
        onclick: () => {
          chapitreActif = p.sem.numero;
          ecranPrincipal();
          const cible = document.getElementById("quete-" + p.s.id);
          if (cible) { cible.open = true; cible.scrollIntoView({ behavior: "smooth", block: "start" }); }
        }
      }, "Lancer la quête")
    );
  }

  function blocStats() {
    const { valeurs, max } = calculStats();
    const a = arme();
    return el("section", { class: "carte" },
      el("h3", {}, "📊 Tes stats"),
      programme.stats.map(st => el("div", { class: "stat" },
        el("span", {}, st.icone),
        el("span", {}, st.nom, a && a.stat === st.id ? " ★" : ""),
        el("span", { class: "val" }, `${valeurs[st.id]} / ${max[st.id]}`),
        el("div", { class: "barre" }, el("div", { style: `width:${max[st.id] ? Math.round(valeurs[st.id] / max[st.id] * 100) : 0}%` }))
      ))
    );
  }

  function blocChapitres() {
    const onglets = el("div", { class: "onglets", role: "tablist" },
      programme.semaines.map(s => el("button", {
        class: "onglet" + (s.numero === chapitreActif ? " actif" : ""), role: "tab",
        onclick: () => { chapitreActif = s.numero; ecranPrincipal(); }
      }, `Chap. ${s.numero}`, chapitreFini(s.numero) ? el("span", { class: "ok" }, " ✓") : null))
    );

    const sem = programme.semaines.find(s => s.numero === chapitreActif);
    const a = arme();
    const r = config.xp;

    const intro = el("section", { class: "carte chapitre" },
      el("h3", {}, `Chapitre ${sem.numero}`),
      el("div", { class: "titre-chap" }, sem.chapitre),
      el("div", {}, sem.histoire),
      el("div", { class: "small muted", style: "margin-top:8px" }, `Consigne : ${sem.consigne}`),
      el("div", { class: "small", style: "margin-top:6px;color:var(--or)" }, `Bonus de chapitre complet : +${r.chapitre} XP`)
    );

    const quetes = programme.seances.map(s => {
      const cle = cleQuete(sem.numero, s.id);
      const date = faits()[cle];
      const bonus = a && s.stats[a.stat];
      const xpQuete = r.quete + (bonus ? r.bonusArme : 0);

      const action = el("button", {
        class: date ? "btn secondaire" : "btn",
        onclick: (ev) => {
          ev.preventDefault();
          const xpAvant = calculXp();
          if (faits()[cle]) {
            delete faits()[cle];
            sauver();
            ecranPrincipal();
            return;
          }
          faits()[cle] = aujourdhui();
          apresAction(xpAvant, `Quête accomplie : ${s.quete}`);
          ecranPrincipal();
        }
      }, date ? "Annuler" : "⚔️ Quête accomplie");

      return el("details", { class: "carte quete" + (date ? " faite" : ""), id: "quete-" + s.id },
        el("summary", {},
          el("span", { class: "lettre" }, date ? "✓" : s.id),
          el("span", { class: "titre" },
            el("strong", {}, s.quete),
            el("span", { class: "small muted" }, date ? `Accomplie le ${dateCourte(date)}` : s.titre)
          ),
          el("span", { class: "recompense" }, `+${xpQuete} XP`)
        ),
        el("div", { class: "puces" },
          Object.entries(s.stats).map(([id, pts]) => {
            const st = programme.stats.find(x => x.id === id);
            return el("span", { class: "puce" + (a && a.stat === id ? " arme" : "") }, `${st.icone} +${pts} ${st.nom}`);
          })
        ),
        el("p", { class: "small muted", style: "margin:6px 0" }, `Objectif : ${s.objectif}`),
        exercicesDe(s).map(x => el("div", { class: "exercice" },
          el("div", { class: "tete" }, el("span", {}, x.nom), el("span", { class: "dosage" }, x.dosage)),
          el("p", {}, x.description),
          x.adapte ? el("span", { class: "puce", style: "display:inline-block;margin-top:6px" }, "🔁 Adapté à ton matériel") : null
        )),
        el("div", { style: "margin-top:12px" }, action)
      );
    });

    return [onglets, intro, ...quetes];
  }

  function blocEpreuve() {
    const t = programme.test;
    const liste = tests();
    const plusHaut = t.meilleur !== "bas";
    const valeurs = liste.map(x => x.valeur);
    const record = valeurs.length ? (plusHaut ? Math.max(...valeurs) : Math.min(...valeurs)) : null;
    const premier = liste.length ? liste[0].valeur : null;

    const champ = el("input", { type: "number", inputmode: "decimal", step: "any", min: "0", placeholder: `Résultat (${t.unite})` });

    const ajouter = el("button", {
      class: "btn",
      onclick: () => {
        const v = parseFloat(String(champ.value).replace(",", "."));
        if (isNaN(v)) { champ.focus(); return; }
        const xpAvant = calculXp();
        const recordsAvant = nbRecords();
        liste.push({ date: aujourdhui(), valeur: v });
        apresAction(xpAvant, nbRecords() > recordsAvant ? "🏆 Nouveau record !" : "Épreuve enregistrée");
        ecranPrincipal();
      }
    }, "Valider");

    let rival = null;
    if (liste.length >= 2) {
      const ecart = record - premier;
      const progres = plusHaut ? ecart : -ecart;
      rival = el("div", { class: "rival" },
        progres > 0
          ? `🔥 Tu as battu ton rival : ${progres % 1 ? progres.toFixed(1) : progres} ${t.unite} de mieux que ta première épreuve.`
          : "Ton rival (toi au départ) résiste encore. Continue les quêtes et retente l'épreuve !");
    } else if (liste.length === 1) {
      rival = el("div", { class: "rival" }, "Ton rival est enregistré : c'est toi aujourd'hui. Bats ce score la semaine prochaine.");
    }

    return el("section", { class: "carte" },
      el("h3", {}, "⚡ L'épreuve du rival"),
      el("div", { style: "font-weight:700" }, t.nom),
      el("p", { class: "small muted" }, t.description, ` Une fois par semaine : +${config.xp.epreuve} XP, et +${config.xp.record} XP à chaque record battu.`),
      el("div", { class: "test-saisie" }, champ, ajouter),
      rival,
      liste.length ? el("ul", { class: "historique" },
        liste.slice().reverse().map((x, i) => {
          const index = liste.length - 1 - i;
          return el("li", {},
            el("span", {}, dateCourte(x.date)),
            el("span", { class: x.valeur === record ? "record" : "" },
              `${x.valeur} ${t.unite}${x.valeur === record ? " 🏆" : ""}`,
              el("button", { class: "link danger", title: "Supprimer", onclick: () => { liste.splice(index, 1); sauver(); ecranPrincipal(); } }, "✕")
            )
          );
        })
      ) : null
    );
  }

  function blocMateriel() {
    const dispo = new Set(etat.profil.materiel || []);
    const liste = config.materiel.filter(m => dispo.has(m.id));
    return el("section", { class: "carte" },
      el("h3", {}, "🎒 Ton terrain"),
      el("div", { class: "puces" },
        el("span", { class: "puce" }, "⚽ Ballon"),
        liste.map(m => el("span", { class: "puce" }, `${m.icone} ${m.nom}`))
      ),
      el("button", { class: "link", onclick: () => ecranMateriel(false) }, "Modifier mon matériel")
    );
  }

  function blocSucces(xp) {
    const liste = listeSucces(xp);
    const nb = liste.filter(b => b.ok).length;
    return el("section", { class: "carte" },
      el("h3", {}, `🏅 Succès ${nb}/${liste.length}`),
      el("div", { class: "succes" },
        liste.map(b => el("div", { class: "badge" + (b.ok ? " ok" : "") }, el("span", { class: "ico" }, b.ico), b.nom))
      )
    );
  }

  function blocInfos() {
    return el("section", { class: "carte" },
      el("details", { class: "infos" },
        el("summary", {}, "💡 Conseils du coach"),
        el("ul", { class: "conseils" }, programme.conseils.map(c => el("li", {}, c)))
      )
    );
  }

  function ecranPrincipal() {
    btnProfil.hidden = false;
    const xp = calculXp();
    app.replaceChildren(
      blocJoueur(xp),
      blocQueteDuJour(),
      blocInstallation(),
      blocFunfact(),
      blocStats(),
      ...blocChapitres(),
      blocEpreuve(),
      blocSucces(xp),
      blocMateriel(),
      blocInfos()
    );
  }

  // ---------- Démarrage ----------

  async function chargerProgramme() {
    const info = config.postes.find(p => p.id === etat.profil.poste);
    programme = await lireJson("programmes/" + info.fichier);
  }

  async function demarrer() {
    try {
      if (!config) {
        config = await lireJson("programmes/index.json");
        if (config.funfacts) {
          try { funfacts = (await lireJson("programmes/" + config.funfacts)).funfacts; } catch (e) { funfacts = []; }
        }
        bibliotheque = (await lireJson("programmes/" + config.exercices)).exercices;
      }

      if (!etat.profil || !config.postes.some(p => p.id === etat.profil.poste)) {
        ecranProfil();
        return;
      }

      await chargerProgramme();
      if (!Array.isArray(etat.profil.materiel)) { ecranMateriel(!arme()); return; }
      if (!arme()) { ecranArme(); return; }

      // Les succès déjà acquis (ancienne version) ne déclenchent pas de notification.
      if (!etat.vus[programme.id]) {
        etat.vus[programme.id] = listeSucces(calculXp()).filter(b => b.ok).map(b => b.id);
        sauver();
      }

      chapitreActif = chapitreEnCours();
      ecranPrincipal();
      window.scrollTo(0, 0);
    } catch (e) {
      app.replaceChildren(
        el("div", { class: "carte" },
          el("strong", {}, "Impossible de charger les programmes."),
          el("p", { class: "small muted" }, "La page doit être ouverte depuis un site web (pas en double-cliquant sur le fichier). Détail : " + e.message)
        )
      );
    }
  }

  // ---------- Installation sur l'écran d'accueil ----------

  let invitationInstall = null;
  const dejaInstallee = () =>
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const estIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function blocInstallation() {
    if (dejaInstallee()) return null;
    let contenu;
    if (invitationInstall) {
      contenu = el("button", {
        class: "btn large",
        onclick: async () => {
          invitationInstall.prompt();
          await invitationInstall.userChoice;
          invitationInstall = null;
          if (programme && etat.profil && arme()) ecranPrincipal();
        }
      }, "📲 Installer l'appli");
    } else if (estIOS) {
      contenu = el("p", { class: "small", style: "margin:0" },
        "Sur iPhone : ouvre cette page dans Safari, touche le bouton Partager (le carré avec une flèche vers le haut), puis « Sur l'écran d'accueil ».");
    } else {
      contenu = el("p", { class: "small", style: "margin:0" },
        "Dans Chrome : ouvre le menu ⋮ en haut à droite, puis « Ajouter à l'écran d'accueil » ou « Installer l'application ».");
    }
    return el("section", { class: "carte" }, el("h3", {}, "📲 Mets l'appli sur ton téléphone"), contenu);
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    invitationInstall = e;
    if (programme && etat.profil && arme() && Array.isArray(etat.profil.materiel)) ecranPrincipal();
  });

  window.addEventListener("appinstalled", () => {
    invitationInstall = null;
    toast("📲 Appli installée !", true);
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  btnProfil.addEventListener("click", ecranProfil);

  btnReset.addEventListener("click", () => {
    if (!confirm("Effacer ta progression, tes épreuves et tes succès sur ce téléphone ?")) return;
    etat = etatVide();
    sauver();
    demarrer();
  });

  demarrer();
})();
