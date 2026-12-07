/*
 * # Les Fioles d'Ambre
 *
 * ©2026, Mathieu CHARREYRE pour WDA & Ambre.
 * Avant une modification : Lire JS/doctrine.js
 *
 * Ce fichier est fait pour etre lu. Les autres, dans le meme dossier JS :
 *    badge.js  : Le badge Play
 *    dessin.js : Les fioles
 *  doctrine.js : Les regles de codage
 *      jeu.js  : La partie
 *    regle.js  : Les regles
 *    son.js    : Les sons
 *    textes.js : Les textes
 * Les images sont dans Picts. La feuille est CSS/fioles.css.
 *
 * Le badge ne s'affiche que sur mathieu.charreyre.net et sur itch.io.
 * Dans l'application, l'adresse n'est ni l'une ni l'autre, donc il reste muet.
 * S'il manque, A propos n'a pas de badge. Rien d'autre ne change.
 */
(function () {
  const hote = location.hostname;
  const badgeIci = hote === "mathieu.charreyre.net" || hote.endsWith(".itch.io") || hote.endsWith(".itch.zone");
  if (!badgeIci) return;

  const style = document.createElement("style");
  style.textContent = [
    "a.badge-play{display:flex;justify-content:center;line-height:0;}",
    "a.badge-play img{width:min(11rem,70%);height:auto;}"
  ].join("");
  document.head.appendChild(style);

  // Pose le badge Google Play sous la licence, une seule fois.
  const placer = () => {
    document.querySelectorAll("#app .card").forEach((card) => {
      const titre = card.querySelector("h2");
      if (!titre || titre.textContent.indexOf("propos") === -1) return;
      if (card.querySelector(".badge-play")) return;
      const lien = document.createElement("a");
      lien.className = "badge-play";
      lien.href = "https://play.google.com/store/apps/details?id=org.wda.fioles";
      lien.target = "_blank";
      lien.rel = "noreferrer";
      lien.title = "Installer Les Fioles d'Ambre depuis Google Play.";
      lien.setAttribute("aria-label", lien.title);
      const img = document.createElement("img");
      img.src = "./Picts/badge-google-play.png";
      img.alt = "Disponible sur Google Play";
      lien.appendChild(img);
      const licence = card.querySelector(".licence");
      if (licence) licence.insertAdjacentElement("afterend", lien);
      else card.appendChild(lien);
    });
  };

  const app = document.getElementById("app");
  if (!app) return;
  new MutationObserver(placer).observe(app, { childList: true, subtree: true });
  placer();
})();