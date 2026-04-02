console.log("=== GEMINI NAVIGATOR INJECTOR Debugging ===");
const navs = document.querySelectorAll('nav, side-navigation, [aria-label="Sidebar"], [role="navigation"]');
console.log("Found nav elements:", navs.length);
navs.forEach(n => console.log(n));

const links = document.querySelectorAll('a[href^="/app/"]');
console.log("Found chat links:", links.length);
links.forEach(l => console.log(l));
