// Watches the app start and says so, calmly, if it cannot (design/load-guard.md).
// A classic script placed before the app's module script, so it runs even when a module fails to load. One failed file
// anywhere in the module tree stops the whole app, and the browser shows nothing; this shows a line and tries once
// more by itself. It only watches: the app itself still starts as a normal module script.
(function () {
  var RETRY_KEY = "focusapp-boot-retry"; // sessionStorage only: says one automatic retry was used this visit
  var WAIT_MS = 15000; // how long the app may take to start before it counts as failed
  var shown = false;

  function started() {
    return document.documentElement.getAttribute("data-app-started") === "yes";
  }

  function retryUsed() {
    try {
      return window.sessionStorage.getItem(RETRY_KEY) === "1";
    } catch {
      return true; // cannot remember a retry, so do not risk a reload loop
    }
  }

  function rememberRetry() {
    try {
      window.sessionStorage.setItem(RETRY_KEY, "1");
    } catch {
      // retryUsed() already says "used" when storage is unavailable
    }
  }

  function show(reason) {
    if (shown || started()) return;
    shown = true;
    var used = retryUsed();
    var box = document.createElement("div");
    box.id = "boot-problem";
    box.setAttribute("role", "alert");
    box.className = "boot-problem";
    var line = document.createElement("p");
    line.textContent = used
      ? "The app didn't finish loading. Your saved steps are safe. Try again."
      : "The app didn't finish loading. Trying once more\u2026";
    box.appendChild(line);
    if (used) {
      var again = document.createElement("button");
      again.type = "button";
      again.textContent = "Reload the page";
      again.addEventListener("click", function () {
        window.location.reload();
      });
      box.appendChild(again);
      var details = document.createElement("details");
      var summary = document.createElement("summary");
      summary.textContent = "What happened";
      var text = document.createElement("p");
      text.textContent = String(reason).slice(0, 400);
      details.appendChild(summary);
      details.appendChild(text);
      box.appendChild(details);
    }
    document.body.insertBefore(box, document.body.firstChild);
    if (!used) {
      rememberRetry();
      window.setTimeout(function () {
        window.location.reload();
      }, 1200);
    }
  }

  // A module file that could not be fetched fires "error" on its script element; a file that loads but cannot run
  // (for example it lacks something another file asks for) is reported on the window.
  window.addEventListener(
    "error",
    function (event) {
      var target = event.target;
      if (target && target.tagName === "SCRIPT") {
        show("A file could not be loaded: " + (target.src || "unknown"));
      } else if (event.message && !started()) {
        show(event.message);
      }
    },
    true,
  );

  var waited = 0;
  var timer = window.setInterval(function () {
    waited += 500;
    if (started()) {
      window.clearInterval(timer);
      try {
        window.sessionStorage.removeItem(RETRY_KEY);
      } catch {
        // Only a courtesy: without it a later failure may skip its one automatic retry.
      }
    } else if (waited >= WAIT_MS) {
      window.clearInterval(timer);
      show("The app did not start within " + WAIT_MS / 1000 + " seconds.");
    }
  }, 500);
})();
