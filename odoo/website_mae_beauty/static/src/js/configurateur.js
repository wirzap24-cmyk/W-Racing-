/** @odoo-module **/
// Configurateur d'ongles MAÉ BEAUTY : dessin des ongles (SVG) et page /configurateur.
// Le dessin est indicatif : il illustre la forme, la longueur, la teinte, la finition et le décor choisis.
(function () {
    "use strict";

    // ------------------------------------------------------------------ couleurs
    function hexVersRgb(hex) {
        const h = String(hex || "#E3BFB3").replace("#", "");
        const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function rgbVersHex(rgb) {
        return "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
    }
    function melange(a, b, t) {
        const x = hexVersRgb(a), y = hexVersRgb(b);
        return rgbVersHex(x.map((v, i) => v + (y[i] - v) * t));
    }
    function luminance(hex) {
        const [r, g, b] = hexVersRgb(hex);
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    }
    function hasard(graine) {
        let s = graine % 2147483647 || 1;
        return () => (s = (s * 16807) % 2147483647) / 2147483647;
    }

    // ------------------------------------------------------------------ géométrie
    // Main gauche vue de dessus : auriculaire, annulaire, majeur, index, pouce.
    const DOIGTS = [
        { cx: 82, w: 40, b: 300 },
        { cx: 168, w: 50, b: 246 },
        { cx: 258, w: 54, b: 228 },
        { cx: 348, w: 52, b: 248 },
        { cx: 438, w: 62, b: 318 },
    ];
    const DEPASSEMENT = { courte: 0.14, moyenne: 0.45, longue: 0.85 };

    function formeOngle(d, forme, longueur) {
        const { cx, w, b } = d;
        const lit = 0.9 * w;
        const L = lit + w * (DEPASSEMENT[longueur] ?? DEPASSEMENT.moyenne);
        const x0 = cx - w / 2, x1 = cx + w / 2;
        const top = b - L;
        const y0 = b - 0.1 * w;
        const base = `M${x0},${y0} Q${cx},${b + 0.16 * w} ${x1},${y0}`;
        let corps;
        switch (forme) {
            case "carree":
            case "squoval": {
                const r = (forme === "carree" ? 0.08 : 0.24) * w;
                corps = `L${x1},${top + r} Q${x1},${top} ${x1 - r},${top} L${x0 + r},${top} Q${x0},${top} ${x0},${top + r}`;
                break;
            }
            case "ronde":
                corps = `L${x1},${top + w / 2} A${w / 2},${w / 2} 0 0 0 ${x0},${top + w / 2}`;
                break;
            case "stiletto": {
                const ym = b - lit * 0.55;
                corps = `L${x1},${ym} C${x1},${top + (ym - top) * 0.5} ${cx + 0.06 * w},${top + 0.06 * L} ${cx},${top}`
                    + ` C${cx - 0.06 * w},${top + 0.06 * L} ${x0},${top + (ym - top) * 0.5} ${x0},${ym}`;
                break;
            }
            case "ballerine": {
                const ym = b - lit * 0.6;
                const t = 0.26 * w;
                corps = `L${x1},${ym} L${cx + t},${top + 0.05 * w} Q${cx + t},${top} ${cx + t - 0.06 * w},${top}`
                    + ` L${cx - t + 0.06 * w},${top} Q${cx - t},${top} ${cx - t},${top + 0.05 * w} L${x0},${ym}`;
                break;
            }
            default: { // amande
                const ym = b - lit * 0.6;
                corps = `L${x1},${ym} C${x1},${top + (ym - top) * 0.35} ${cx + 0.24 * w},${top} ${cx},${top}`
                    + ` C${cx - 0.24 * w},${top} ${x0},${top + (ym - top) * 0.35} ${x0},${ym}`;
            }
        }
        return { d: `${base} ${corps} Z`, top, L, x0, x1 };
    }

    // ------------------------------------------------------------------ dessin
    let compteur = 0;

    function dessiner(p, options) {
        options = options || {};
        const id = "mo" + (++compteur);
        const teinte = /^#[0-9a-f]{6}$/i.test(p.couleur || "") ? p.couleur : "#E3BFB3";
        const finition = p.finition || "brillante";
        const decor = p.decor || "uni";
        const peau = /^#[0-9a-f]{6}$/i.test(options.peau || "") ? options.peau : "#EDC9B5";
        const defs = [];
        const calques = [];

        defs.push(`<linearGradient id="${id}peau" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="${melange(peau, "#9b6b55", 0.18)}"/><stop offset=".35" stop-color="${peau}"/>
            <stop offset=".7" stop-color="${melange(peau, "#fff", 0.12)}"/><stop offset="1" stop-color="${melange(peau, "#9b6b55", 0.2)}"/></linearGradient>`);
        if (finition === "chrome") {
            defs.push(`<linearGradient id="${id}chrome" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="${melange(teinte, "#fff", 0.75)}"/><stop offset=".3" stop-color="${melange(teinte, "#000", 0.25)}"/>
                <stop offset=".55" stop-color="${melange(teinte, "#fff", 0.55)}"/><stop offset=".8" stop-color="${melange(teinte, "#000", 0.35)}"/>
                <stop offset="1" stop-color="${melange(teinte, "#fff", 0.4)}"/></linearGradient>`);
        }
        if (decor === "babyboomer") {
            defs.push(`<linearGradient id="${id}bb" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stop-color="${teinte}"/><stop offset=".35" stop-color="${teinte}"/>
                <stop offset="1" stop-color="#FBF8F4"/></linearGradient>`);
        }
        defs.push(`<radialGradient id="${id}strass" cx=".35" cy=".35" r=".7">
            <stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#EDE7F0"/><stop offset="1" stop-color="#A9A2AE"/></radialGradient>`);

        // Ombre douce sous la main
        calques.push(``);

        DOIGTS.forEach((dg, i) => {
            const n = formeOngle(dg, p.forme, p.longueur);
            const largeurDoigt = dg.w + 16;
            const haut = dg.b - 0.9 * dg.w - 0.18 * dg.w;
            calques.push(`<rect x="${dg.cx - largeurDoigt / 2}" y="${haut}" width="${largeurDoigt}" height="${620 - haut}"
                rx="${largeurDoigt / 2}" fill="url(#${id}peau)"/>`);
            calques.push(`<path d="M${dg.cx - dg.w * 0.42},${dg.b + 0.09 * dg.w} Q${dg.cx},${dg.b + 0.3 * dg.w} ${dg.cx + dg.w * 0.42},${dg.b + 0.09 * dg.w}"
                fill="none" stroke="${melange(peau, "#7a4b3a", 0.25)}" stroke-width="1.2" opacity=".5"/>`);

            const clip = `${id}c${i}`;
            defs.push(`<clipPath id="${clip}"><path d="${n.d}"/></clipPath>`);
            let fond = teinte;
            if (finition === "chrome") fond = `url(#${id}chrome)`;
            if (decor === "babyboomer") fond = `url(#${id}bb)`;
            if (decor === "marbre") fond = melange(teinte, "#FBF8F4", 0.78);
            const g = [`<path d="${n.d}" fill="${fond}"/>`];

            if (decor === "marbre") {
                const r = hasard(97 + i * 13);
                for (let k = 0; k < 4; k++) {
                    const x = n.x0 + r() * dg.w, y = n.top + r() * n.L;
                    const couleurVeine = k === 3 ? "#C5A16D" : teinte;
                    g.push(`<path d="M${x - dg.w},${y + 20} C${x - 10},${y - 10} ${x + 6},${y + 18} ${x + dg.w},${y - 25}"
                        fill="none" stroke="${couleurVeine}" stroke-width="${k === 3 ? 1.1 : 1.6 + r() * 1.6}" opacity="${k === 3 ? 0.9 : 0.55}"/>`);
                }
            }
            if (decor === "french") {
                const bout = luminance(teinte) > 0.9 ? "#C5A16D" : "#FBF8F4";
                const ys = n.top + (n.L - 0.9 * dg.w) + 0.2 * dg.w;
                g.push(`<path d="M${n.x0 - 4},${ys + 0.14 * dg.w} Q${dg.cx},${ys - 0.3 * dg.w} ${n.x1 + 4},${ys + 0.14 * dg.w}
                    L${n.x1 + 4},${n.top - 4} L${n.x0 - 4},${n.top - 4} Z" fill="${bout}"/>`);
            }
            if (finition === "paillettes") {
                const r = hasard(31 + i * 7);
                const couleurs = ["#FFFFFF", "#E9D3A8", melange(teinte, "#fff", 0.5)];
                for (let k = 0; k < 70; k++) {
                    g.push(`<circle cx="${(n.x0 + r() * dg.w).toFixed(1)}" cy="${(n.top + r() * n.L).toFixed(1)}"
                        r="${(0.5 + r() * 1.3).toFixed(2)}" fill="${couleurs[k % 3]}" opacity="${(0.55 + r() * 0.45).toFixed(2)}"/>`);
                }
            }
            if ((decor === "accent" || decor === "perso") && i === 1) {
                const fx = dg.cx, fy = dg.b - 0.55 * dg.w, rp = 0.13 * dg.w;
                const petale = decor === "perso" ? "#C5A16D" : "#FBF8F4";
                for (let k = 0; k < 5; k++) {
                    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
                    g.push(`<circle cx="${fx + Math.cos(a) * rp * 1.25}" cy="${fy + Math.sin(a) * rp * 1.25}" r="${rp}" fill="${petale}" opacity=".95"/>`);
                }
                g.push(`<circle cx="${fx}" cy="${fy}" r="${rp * 0.75}" fill="${decor === "perso" ? "#FBF8F4" : "#C5A16D"}"/>`);
                if (decor === "perso") {
                    g.push(`<circle cx="${fx - 0.3 * dg.w}" cy="${fy - 0.55 * dg.w}" r="2" fill="#C5A16D"/>
                        <circle cx="${fx + 0.28 * dg.w}" cy="${fy + 0.35 * dg.w}" r="1.6" fill="#FBF8F4"/>`);
                }
            }
            if (decor === "strass") {
                const pierres = i === 1
                    ? [[0, 0.22, 0.11], [-0.2, 0.36, 0.08], [0.2, 0.36, 0.08], [0, 0.5, 0.07], [0, 0.66, 0.06]]
                    : [[0, 0.2, 0.08]];
                pierres.forEach(([dx, dy, r]) => {
                    const x = dg.cx + dx * dg.w, y = dg.b - dy * dg.w;
                    g.push(`<circle cx="${x}" cy="${y}" r="${r * dg.w}" fill="url(#${id}strass)" stroke="#C5A16D" stroke-width=".8"/>`);
                });
            }
            // Reflet (selon la finition)
            const reflet = { brillante: 0.42, chrome: 0.6, paillettes: 0.3, mate: 0 }[finition] ?? 0.4;
            if (reflet) {
                g.push(`<rect x="${dg.cx - dg.w * 0.3}" y="${n.top + n.L * 0.14}" width="${dg.w * 0.1}" height="${n.L * 0.55}"
                    rx="${dg.w * 0.05}" fill="#fff" opacity="${reflet}"/>`);
                g.push(`<rect x="${dg.cx - dg.w * 0.14}" y="${n.top + n.L * 0.18}" width="${dg.w * 0.04}" height="${n.L * 0.2}"
                    rx="${dg.w * 0.02}" fill="#fff" opacity="${reflet * 0.7}"/>`);
            } else {
                g.push(`<path d="${n.d}" fill="#fff" opacity=".06"/>`);
            }
            calques.push(`<g clip-path="url(#${clip})">${g.join("")}</g>`);
            calques.push(`<path d="${n.d}" fill="none" stroke="${melange(teinte, "#000", 0.35)}" stroke-width=".9" opacity=".35"/>`);
        });

        const vb = options.carre ? "25 105 470 470" : "10 110 500 320";
        const titre = options.titre ? `<title>${String(options.titre).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";")}</title>` : "";
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" focusable="false"${options.titre ? "" : ' aria-hidden="true"'}>`
            + `${titre}<defs>${defs.join("")}</defs>${calques.join("")}</svg>`;
    }

    window.MaeOngles = { dessiner };

    // ------------------------------------------------------------------ page /configurateur
    function demarrer() {
        const racine = document.getElementById("mae_configurateur");
        if (!racine) return;
        const formulaire = racine.querySelector("form.mae_cfg_form");
        const apercu = racine.querySelector(".mae_cfg_apercu_svg");
        const resume = racine.querySelector(".mae_cfg_resume");
        const prix = racine.querySelector(".mae_cfg_prix");
        let jeton = 0;

        function selection() {
            const p = {};
            const noms = [];
            formulaire.querySelectorAll("input[type=radio][data-code]:checked").forEach((inp) => {
                const code = inp.dataset.code;
                if (code === "teinte") p.couleur = inp.dataset.couleur;
                else p[code] = inp.dataset.rendu;
                noms.push(inp.dataset.nom);
            });
            return { p, noms };
        }

        function champsLibres() {
            formulaire.querySelectorAll(".mae_cfg_libre").forEach((bloc) => {
                const inp = formulaire.querySelector(`input[type=radio][value="${bloc.dataset.ptav}"]`);
                const actif = !!(inp && inp.checked);
                bloc.hidden = !actif;
                const champ = bloc.querySelector("input, textarea");
                if (champ) champ.required = actif;
            });
        }

        function mettreAJourPrix() {
            if (!prix) return;
            const ids = [...formulaire.querySelectorAll("input[type=radio][data-code]:checked")].map((i) => parseInt(i.value, 10));
            const quantite = parseInt((formulaire.querySelector("[name=quantite]") || {}).value || "1", 10) || 1;
            const n = ++jeton;
            fetch("/configurateur/prix", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ jsonrpc: "2.0", method: "call", params: { valeurs: ids, quantite } }),
            }).then((r) => r.json()).then((r) => {
                if (n !== jeton || !r || !r.result) return;
                prix.textContent = r.result.prix;
            }).catch(() => {});
        }

        function rafraichir() {
            const { p, noms } = selection();
            apercu.innerHTML = dessiner(p, { titre: "Aperçu : " + noms.join(", ") });
            if (resume) resume.textContent = noms.join(" · ");
            const teinte = formulaire.querySelector("input[type=radio][data-code=teinte]:checked");
            const nomTeinte = racine.querySelector(".mae_cfg_teinte_val");
            if (teinte && nomTeinte) nomTeinte.textContent = teinte.dataset.nom;
            champsLibres();
            mettreAJourPrix();
            racine.querySelectorAll(".mae_cfg_style").forEach((b) => {
                const valeurs = JSON.parse(b.dataset.valeurs || "[]");
                const actif = valeurs.length && valeurs.every((v) => {
                    const inp = formulaire.querySelector(`input[type=radio][value="${v}"]`);
                    return inp && inp.checked;
                });
                b.setAttribute("aria-pressed", actif ? "true" : "false");
            });
        }

        // Vignettes des styles
        racine.querySelectorAll(".mae_cfg_style").forEach((b) => {
            const zone = b.querySelector(".mae_cfg_style_svg");
            try {
                zone.innerHTML = dessiner(JSON.parse(b.dataset.rendu || "{}"));
            } catch (e) { /* vignette ignorée */ }
            b.addEventListener("click", () => {
                JSON.parse(b.dataset.valeurs || "[]").forEach((v) => {
                    const inp = formulaire.querySelector(`input[type=radio][value="${v}"]`);
                    if (inp) inp.checked = true;
                });
                rafraichir();
                if (window.matchMedia("(max-width: 991px)").matches) {
                    apercu.scrollIntoView({ behavior: "smooth", block: "center" });
                }
            });
        });

        formulaire.addEventListener("change", rafraichir);
        rafraichir();
    }

    if (typeof document !== "undefined") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
        else demarrer();
    }
})();
