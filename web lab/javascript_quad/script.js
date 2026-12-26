const quadrants = document.querySelectorAll(".quadrant");
const resetDelay = 180;

quadrants.forEach(function (quadrant) {
    let resetTimer;

    function activateQuadrant() {
        quadrant.classList.add("is-active");

        // Restart the timer every time the pointer moves.
        clearTimeout(resetTimer);

        resetTimer = setTimeout(function () {
            quadrant.classList.remove("is-active");
        }, resetDelay);
    }

    function resetQuadrant() {
        clearTimeout(resetTimer);
        quadrant.classList.remove("is-active");
    }

    // Works with mouse, touch, and pen input.
    quadrant.addEventListener("pointermove", activateQuadrant);
    quadrant.addEventListener("pointerdown", activateQuadrant);
    quadrant.addEventListener("pointerup", activateQuadrant);

    // Return to white as soon as the pointer leaves this quadrant.
    quadrant.addEventListener("pointerleave", resetQuadrant);
    quadrant.addEventListener("pointercancel", resetQuadrant);
});