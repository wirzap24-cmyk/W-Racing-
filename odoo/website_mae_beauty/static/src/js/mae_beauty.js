/** @odoo-module **/
// Apparition douce des sections au défilement. Sans effet si l'utilisateur préfère réduire les animations.
(function () {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }
    const SELECTOR = ".mae_reveal, .mae_section_head, .mae_card, .mae_cat, .mae_review";
    const demarrer = () => {
        if (document.body.classList.contains("editor_enable")) {
            return;
        }
        document.documentElement.classList.add("mae_js");
        const observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    const freres = el.parentElement ? [...el.parentElement.children] : [];
                    el.style.transitionDelay = `${Math.min(freres.indexOf(el), 6) * 70}ms`;
                    el.classList.add("mae_in");
                    observer.unobserve(el);
                }
            }
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
        document.querySelectorAll(SELECTOR).forEach((el) => observer.observe(el));
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", demarrer);
    } else {
        demarrer();
    }
})();
