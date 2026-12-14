const logo = document.getElementById("logo");

logo.addEventListener("load", () => {

    const svg = logo.contentDocument;
    const contour = svg.getElementById("contour");

    const length = contour.getTotalLength();

    contour.style.strokeDasharray = length;
    contour.style.strokeDashoffset = length;

    contour.getBoundingClientRect();


    contour.style.transition = "stroke-dashoffset 3.5s cubic-bezier(0.65, 0, 0.0, 1) 1.1s";  
    contour.style.strokeDashoffset = "0";

});