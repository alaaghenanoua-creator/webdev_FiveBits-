//fill willya
const cities = [
    "Adrar", "Chlef", "Laghouat", "Oum El Bouaghi",
    "Batna", "Béjaïa", "Biskra", "Béchar",
    "Blida", "Bouira", "Tamanrasset", "Tébessa",
    "Tlemcen", "Tiaret", "Tizi Ouzou", "Algiers",
    "Djelfa", "Jijel", "Sétif", "Saïda",
    "Skikda", "Sidi Bel Abbès", "Annaba", "Guelma",
    "Constantine", "Médéa", "Mostaganem", "M'Sila",
    "Mascara", "Ouargla", "Oran", "El Bayadh",
    "Illizi", "Bordj Bou Arréridj", "Boumerdès",
    "El Tarf", "Tindouf", "Tissemsilt", "El Oued",
    "Khenchela", "Souk Ahras", "Tipaza", "Mila",
    "Aïn Defla", "Naâma", "Aïn Témouchent",
    "Ghardaïa", "Relizane", "Timimoun", "Bordj Badji Mokhtar",
    "Ouled Djellal", "Béni Abbès", "In Salah",
    "In Guezzam", "Touggourt", "Djanet",
    "El M'Ghair", "El Meniaa"
];

const select = document.getElementById("city-filter");

cities.forEach(city => {
    const option = document.createElement("option");
    option.value = city;
    option.textContent = city;
    select.appendChild(option);
});

// Coral underline: sits under the active link and follows the mouse
function moveIndicator(link) {
    navIndicator.style.width = link.offsetWidth + 'px';
    navIndicator.style.transform = 'translateX(' + link.offsetLeft + 'px)';
}

function resetIndicator() {
    moveIndicator(mainNav.querySelector('.nav-link.active'));
}

mainNav.querySelectorAll('.nav-link').forEach(function (link) {
    link.addEventListener('mouseenter', function () { moveIndicator(link); });
    link.addEventListener('focus', function () { moveIndicator(link); });
});
mainNav.addEventListener('mouseleave', resetIndicator);
mainNav.addEventListener('focusout', resetIndicator);
window.addEventListener('resize', resetIndicator);
document.fonts.ready.then(resetIndicator);
resetIndicator();
