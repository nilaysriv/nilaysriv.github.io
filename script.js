document.getElementById("toggle-theme").addEventListener("click", () => {
    const root = document.documentElement;
    const dark = getComputedStyle(root).getPropertyValue("--bg") === "#000000";

    if (dark) {
        root.style.setProperty("--bg", "#fdfcdc");
        root.style.setProperty("--text", "#f77f00");
        root.style.setProperty("--accent", "#c44900");
        root.style.setProperty("--highlight", "#fb5607");
        root.style.setProperty("--title", "#c44900");
    } else {
        root.style.setProperty("--bg", "#000000");
        root.style.setProperty("--text", "#eae2b7");
        root.style.setProperty("--accent", "#e76f51");
        root.style.setProperty("--highlight", "#e9c46a");
        root.style.setProperty("--title", "#fcbf49");
    }
});
// script.js
// Currently not needed, but you can add interactivity here
console.log("Portfolio loaded for Nilay Rakesh");
