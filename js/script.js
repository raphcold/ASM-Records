
const logo = document.getElementById("logo");

logo.addEventListener("load", () => {

    const svg = logo.contentDocument;

    // Animation du contour

    const contour = svg.getElementById("contour");

    const length = contour.getTotalLength();

    contour.style.strokeDasharray = length;
    contour.style.strokeDashoffset = length;

    contour.getBoundingClientRect();

   contour.style.transition = "stroke-dashoffset 3.5s cubic-bezier(0.65, 0, 0.0, 1) 1s";
   contour.style.strokeDashoffset = "0";


    // Animation des lettres RECORDS

const letters = ["R", "E", "C", "O", "R2", "D", "S"];

const startDelay = 1500;     // Délai avant la première lettre (5 secondes)
const letterInterval = 150;  // Intervalle entre chaque lettre (0,3 seconde)

letters.forEach((id, index) => {

    const letter = svg.getElementById(id);

    setTimeout(() => {
        letter.style.opacity = "1";
    }, startDelay + index * letterInterval);

});

});
