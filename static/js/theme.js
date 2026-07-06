const darkModeButton =
    document.getElementById("darkModeBtn");

function setTheme(isDark) {
    document.body.classList.toggle(
        "dark-mode",
        isDark
    );

    if (darkModeButton) {
        darkModeButton.textContent =
            isDark ? "Light Mode" : "Dark Mode";

        darkModeButton.setAttribute(
            "aria-pressed",
            String(isDark)
        );
    }
}

const savedTheme =
    localStorage.getItem("theme");

const systemPrefersDark =
    window.matchMedia(
        "(prefers-color-scheme: dark)"
    ).matches;

setTheme(
    savedTheme
        ? savedTheme === "dark"
        : true
);

if (darkModeButton) {
    darkModeButton.addEventListener(
        "click",
        () => {
            const useDarkTheme =
                !document.body.classList
                .contains("dark-mode");

            setTheme(useDarkTheme);

            localStorage.setItem(
                "theme",
                useDarkTheme ? "dark" : "light"
            );
        }
    );
}
