"use strict";

document.addEventListener("DOMContentLoaded", function () {

    const header = document.getElementById("siteHeader");
    const nav = document.getElementById("mainNav");
    const bar = document.getElementById("navIndicator");
    const toggle = document.getElementById("menuToggle");
    const menu = document.getElementById("mobileNav");

    // MOBILE MENU
    if (toggle && menu) {

        // Open or close the mobile menu and update the button's accessibility state.
        const setMenu = function (open) {
            menu.classList.toggle("open", open);
            toggle.setAttribute("aria-expanded", String(open));
            toggle.setAttribute(
                "aria-label",
                open ? "Close menu" : "Open menu"
            );
        };

        // Listen directly for clicks on the hamburger button.
        toggle.addEventListener("click", function () {
            const isOpen = menu.classList.contains("open");
            setMenu(!isOpen);
        });

        // Close the menu after the user selects a navigation link.
        menu.addEventListener("click", function (event) {
            if (event.target.closest("a")) {
                setMenu(false);
            }
        });

        // Close the menu when Escape is pressed.
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                setMenu(false);
            }
        });

        // Close the mobile menu when returning to desktop width.
        window.addEventListener("resize", function () {
            if (window.innerWidth > 820) {
                setMenu(false);
            }
        });
    }

    // NAVIGATION UNDERLINE
    if (nav && bar) {

        const links = [...nav.querySelectorAll(".nav-link")];
        const active = nav.querySelector(".nav-link.active");

        const place = function (link, animate) {
            if (!link || !link.offsetWidth) return;

            bar.classList.toggle("no-anim", !animate);
            bar.style.width = link.offsetWidth + "px";
            bar.style.transform = `translateX(${link.offsetLeft}px)`;
        };

        let previous = null;

        try {
            previous = links[sessionStorage.getItem("isharaNav")];
            sessionStorage.setItem("isharaNav", links.indexOf(active));
        } catch (error) {}

        Promise.resolve(document.fonts ? document.fonts.ready : null).then(function () {
            place(previous || active, false);

            requestAnimationFrame(function () {
                place(active, true);
            });
        });

        window.addEventListener("resize", function () {
            place(active, false);
        });
    }

    // HEADER SHADOW
    if (header) {
        const onScroll = function () {
            header.classList.toggle("scrolled", window.scrollY > 8);
        };

        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
    }

    // FOOTER YEAR
    const year = document.getElementById("year");

    if (year) {
        year.textContent = new Date().getFullYear();
    }

});
