/* The name logo is CSS and the signature is SMIL. Both start when the
   SVG is inserted, so the header waits out the intro and the signature
   waits until it is on screen. */
(function () {
  var nombre = document.querySelector(".logo-nombre");
  var firma = document.querySelector(".logo-firma");

  function fail(img) {
    var brand = img.closest ? img.closest(".brand") : null;
    if (brand) brand.classList.add("is-fallback");
    else img.classList.add("is-missing");
  }

  function mount(img) {
    if (!img || img.dataset.logoLive === "1") return;
    var url = img.getAttribute("data-logo");
    if (!url) return;
    img.dataset.logoLive = "1";
    fetch(url).then(function (response) {
      if (!response.ok) throw new Error("logo");
      return response.text();
    }).then(function (text) {
      var parsed = new DOMParser().parseFromString(text, "image/svg+xml");
      var svg = parsed.documentElement;
      if (!svg || svg.namespaceURI !== "http://www.w3.org/2000/svg") throw new Error("svg");
      var node = document.importNode(svg, true);
      node.setAttribute("class", img.getAttribute("class") || "");
      node.setAttribute("role", "img");
      node.setAttribute("aria-label", img.getAttribute("alt") || "");
      img.replaceWith(node);
      if (typeof node.setCurrentTime === "function") {
        try { node.setCurrentTime(0); } catch (e) {}
      }
    }).catch(function () {
      fail(img);
    });
  }

  function startNombre() {
    mount(nombre);
  }

  if (nombre) {
    if (document.documentElement.classList.contains("intro-pending")) {
      document.addEventListener("eam-intro-done", startNombre);
    } else {
      startNombre();
    }
  }

  if (firma && "IntersectionObserver" in window) {
    var seen = false;
    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || seen) return;
        seen = true;
        watch.disconnect();
        mount(firma);
      });
    }, { threshold: 0.4 });
    watch.observe(firma);
  } else if (firma) {
    mount(firma);
  }
})();
