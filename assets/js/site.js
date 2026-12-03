// Harvie site, shared by index.html and versions.html. Plain JavaScript, no
// dependency, no build step (same structure as the Projo site). Without
// JavaScript the pages still work: download links point to the latest GitHub
// release page, every FAQ answer is shown and the feedback links open the
// GitHub issue forms.
"use strict";

(function () {
  var root = document.documentElement;
  root.classList.add("js");

  var REPO = "FELTRINCyril/Harvie-releases";
  var TRUSTED = /^https:\/\/github\.com\/FELTRINCyril\/Harvie-releases\//i;

  // ===== Visitors who are not on a Mac ==================================
  // Harvie exists on the Mac (the .dmg); the iPhone version is coming. Away
  // from a Mac the .dmg is useless: the links keep the release page.
  var platform = (function platformNote() {
    var ua = navigator.userAgent || "";
    var touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1; // iPadOS
    var text = null;
    var useless = true;
    if (/iPhone|iPod/.test(ua)) {
      text = "Vous êtes sur iPhone : Harvie pour Mac s'installe depuis un Mac. La version iPhone arrive bientôt.";
    } else if (/iPad/.test(ua) || touchMac) {
      text = "Harvie pour Mac s'installe depuis un Mac : ouvrez cette page sur votre Mac pour l'installer.";
    } else if (/Android/.test(ua)) {
      text = "Harvie est une app pour Mac, et bientôt pour iPhone : il n'existe pas de version Android.";
    } else if (/Macintosh|Mac OS X/.test(ua)) {
      useless = false;
    } else if (/Windows|CrOS|Linux/.test(ua)) {
      text = "Harvie est une app pour Mac (macOS 26) : il n'existe pas de version pour Windows ni Linux.";
    } else {
      useless = false;
    }
    if (text) {
      document.querySelectorAll(".js-platform-note").forEach(function (note) {
        note.textContent = text;
        note.hidden = false;
      });
    }
    return { useless: useless };
  })();

  // ===== Mac or iPhone view (same mechanism as the Projo site) ============
  // index.html holds two views: the Mac app (data-view="mac") and the iPhone
  // app (data-view="iphone", coming soon). The view comes from
  // ?app=mac|iphone, else from the device: an iPhone opens the iPhone view,
  // anything else the Mac one. The choice is kept in the address
  // (history.replaceState), so a shared link opens the same view.
  var views = document.querySelectorAll("[data-view]");
  var TITLES = {
    mac: "Harvie - Vidéos, sons et photos sur Mac",
    iphone: "Harvie - Vidéos, sons et photos sur iPhone"
  };
  function viewFromAddress() {
    var match = /[?&]app=(mac|iphone)\b/.exec(window.location.search);
    if (match) return match[1];
    return /iPhone|iPod/.test(navigator.userAgent || "") ? "iphone" : "mac";
  }
  var currentView = null;
  function showView(name, keepAddress) {
    if (!views.length) return;
    currentView = name;
    views.forEach(function (node) { node.hidden = node.getAttribute("data-view") !== name; });
    document.querySelectorAll(".js-switch [data-app]").forEach(function (opt) {
      opt.setAttribute("aria-current", String(opt.getAttribute("data-app") === name));
    });
    document.querySelectorAll(".nav-links a[data-" + name + "]").forEach(function (link) {
      link.setAttribute("href", link.getAttribute("data-" + name));
      var text = link.getAttribute("data-" + name + "-text");
      if (text) link.textContent = text;
    });
    if (TITLES[name]) document.title = TITLES[name];
    if (!keepAddress && window.history && history.replaceState) {
      // A page opened from the disk (file://) may refuse it: the view still changes.
      try { history.replaceState(null, "", window.location.pathname + "?app=" + name); } catch (e) { /* address kept */ }
    }
    window.dispatchEvent(new Event("harvie-view"));
  }
  if (views.length) {
    showView(viewFromAddress(), true);
    // The target of #anchor may have been hidden when the browser looked
    // for it: scroll to it now that its view shows.
    if (window.location.hash.length > 1) {
      var target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      if (target && !target.closest("[hidden]")) target.scrollIntoView();
    }
    document.addEventListener("click", function (event) {
      var link = event.target.closest && event.target.closest("a[data-app]");
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      var name = link.getAttribute("data-app");
      var inSwitch = !!link.closest(".js-switch");
      if (name !== currentView) showView(name, false);
      // From the bottom of the page (or the nav switch once scrolled), the
      // other view starts at its top.
      var wrap = document.querySelector(".switch-wrap");
      var top = wrap ? wrap.getBoundingClientRect().top + window.scrollY : 0;
      if (!inSwitch || window.scrollY > top) window.scrollTo(0, 0);
    });
    // The nav switch shows once the big one has scrolled out of sight.
    var bigSwitch = document.querySelector(".switch-wrap");
    if (bigSwitch && "IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        root.classList.toggle("switch-away", !entries[0].isIntersecting);
      }, { rootMargin: "-52px 0px 0px 0px" }).observe(bigSwitch);
    } else {
      root.classList.add("switch-away");
    }
  }

  // GET a GitHub API URL as JSON, with a timeout. A failed answer carries
  // its HTTP status (error.status).
  function githubJSON(url) {
    var controller = "AbortController" in window ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 8000) : null;
    return fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller ? controller.signal : undefined,
      credentials: "omit",
      referrerPolicy: "no-referrer"
    })
      .then(function (response) {
        if (!response.ok) {
          var error = new Error("GitHub API: HTTP " + response.status);
          error.status = response.status;
          throw error;
        }
        return response.json();
      })
      .finally(function () { if (timer) clearTimeout(timer); });
  }

  function megabytes(bytes) {
    // Binary megabytes: 156 680 061 bytes are shown as 149 Mo. Plain digits,
    // no locale grouping (it would insert a non-breaking space).
    return String(Math.round(bytes / 1048576));
  }

  // ===== Every release (download buttons, versions page, feedback form) ===
  // One request for everything: the list of releases, newest first. A Mac
  // release carries Harvie-<version>.dmg, an iPhone one
  // Harvie-<version>-<build>.ipa. If the API fails (offline, rate limit of
  // 60 requests per hour and per address), the links keep their fallback:
  // the latest release page on GitHub. No version is ever written in the page.
  var RELEASES = "https://api.github.com/repos/" + REPO + "/releases?per_page=100";
  var RELEASES_KEY = "harvie-releases-v2";
  var CACHE_MS = 10 * 60 * 1000;
  var IPA = /^Harvie-(.+)-(\d+)\.ipa$/;
  var DMG = /^Harvie-(.+)\.dmg$/;

  function parseVersion(tag) {
    var m = /^v?(\d+(?:\.\d+)*)(?:-(\d+))?$/.exec(tag || "");
    return m ? { version: m[1], build: m[2] || "" } : null;
  }

  // Newest first, by version number then build (publication dates are not
  // always in order).
  function compareVersions(a, b) {
    var x = a.version.split(".").map(Number);
    var y = b.version.split(".").map(Number);
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var d = (y[i] || 0) - (x[i] || 0);
      if (d) return d;
    }
    return (Number(b.build) || 0) - (Number(a.build) || 0);
  }

  function fileOf(assets, pattern) {
    var asset = (assets || []).filter(function (a) {
      return pattern.test(a.name) && TRUSTED.test(a.browser_download_url) && typeof a.size === "number" && a.size > 0;
    })[0];
    return asset ? { url: asset.browser_download_url, size: asset.size, name: asset.name } : null;
  }

  function shapeReleases(json) {
    if (!Array.isArray(json)) throw new Error("GitHub API: unexpected list");
    return json.filter(function (r) { return !r.draft && !r.prerelease; }).map(function (r) {
      var v = parseVersion(r.tag_name);
      if (!v) return null;
      return {
        version: v.version,
        build: v.build,
        date: r.published_at,
        body: typeof r.body === "string" ? r.body : "",
        page: typeof r.html_url === "string" && TRUSTED.test(r.html_url) ? r.html_url : "",
        ipa: fileOf(r.assets, IPA),
        dmg: fileOf(r.assets, DMG)
      };
    }).filter(Boolean).sort(compareVersions);
  }

  function validFile(f) {
    return f === null || (!!f && TRUSTED.test(f.url) && typeof f.size === "number" && isFinite(f.size) && typeof f.name === "string");
  }

  function validRelease(r) {
    return !!r && typeof r.version === "string" && /^[0-9][0-9A-Za-z.]*$/.test(r.version) &&
      typeof r.body === "string" && typeof r.page === "string" && validFile(r.ipa) && validFile(r.dmg);
  }

  var releasesPromise = null;
  function loadReleases() {
    if (releasesPromise) return releasesPromise;
    try {
      var data = JSON.parse(window.localStorage.getItem(RELEASES_KEY) || "null");
      if (data && Date.now() - data.at < CACHE_MS && Array.isArray(data.list) && data.list.every(validRelease)) {
        releasesPromise = Promise.resolve(data.list);
        return releasesPromise;
      }
    } catch (e) { /* no cache */ }
    releasesPromise = githubJSON(RELEASES).then(shapeReleases).then(function (list) {
      try { window.localStorage.setItem(RELEASES_KEY, JSON.stringify({ at: Date.now(), list: list })); } catch (e) { /* no cache */ }
      return list;
    });
    releasesPromise.catch(function () { releasesPromise = null; }); // retry on next use
    return releasesPromise;
  }

  // For versions.js (same origin, loaded after this file).
  window.Harvie = { loadReleases: loadReleases, megabytes: megabytes, useless: platform.useless, REPO: REPO };

  // ===== Download buttons: the latest .dmg ================================
  function applyDownloads(list) {
    var mac = list.filter(function (r) { return r.dmg; })[0];
    if (!mac) { noReleaseYet(); return; }
    document.querySelectorAll(".js-download-mac").forEach(function (link) {
      // Away from a Mac: the release page (notes, file) rather than the file.
      link.href = platform.useless && mac.page ? mac.page : mac.dmg.url;
    });
    document.querySelectorAll(".js-download-meta-mac").forEach(function (meta) {
      meta.textContent = "Version " + mac.version + " - " + megabytes(mac.dmg.size) + " Mo";
    });
    document.querySelectorAll(".js-notes").forEach(function (link) {
      link.href = "versions.html#v" + mac.version;
      link.textContent = "Notes de la version " + mac.version;
    });
  }

  // Nothing published yet: the links keep the releases page, the line under
  // the button says it plainly.
  function noReleaseYet() {
    document.querySelectorAll(".js-download-meta-mac").forEach(function (meta) {
      meta.textContent = "Première version bientôt disponible";
    });
  }

  if ("fetch" in window && "Promise" in window && document.querySelector(".js-download-mac, .js-notes")) {
    loadReleases().then(applyDownloads).catch(function (error) {
      if (error && error.status === 404) { noReleaseYet(); return; }
      // Fallback already in place in the HTML; keep a trace for debugging.
      if (window.console) console.info("Harvie: fallback to the releases page.", error && error.message);
    });
  }

  // ===== FAQ accordion: one answer open at a time =========================
  var questions = [];
  document.querySelectorAll(".qa button[aria-controls]").forEach(function (button) {
    var panel = document.getElementById(button.getAttribute("aria-controls"));
    if (!panel) return;
    questions.push({ button: button, panel: panel });
  });
  function setOpen(item, open) {
    item.button.setAttribute("aria-expanded", String(open));
    item.panel.hidden = !open;
  }
  questions.forEach(function (item) {
    setOpen(item, false);
    item.button.addEventListener("click", function () {
      var willOpen = item.button.getAttribute("aria-expanded") !== "true";
      questions.forEach(function (other) { if (other !== item) setOpen(other, false); });
      setOpen(item, willOpen);
    });
  });

  // ===== Feedback form (dialog) ===========================================
  // The site cannot create a GitHub issue by itself: that needs a signed-in
  // GitHub account (a static page cannot hold a secret token). The visitor
  // fills the form here, then GitHub opens the new issue already filled in.

  // System versions offered in the list, newest first: macOS by major
  // version only (Harvie for Mac needs macOS 26), then iOS, same list as the
  // Projo site (source: Apple security releases,
  // support.apple.com/en-us/100100, read on 20/11/2026). Add each new release
  // at the top of its group; a new major version gets a new group on top.
  var IOS = [
    { label: "macOS", prefix: "macOS ", versions: ["27", "26"] },
    { label: "iOS 27", prefix: "iOS ", versions: ["27.2.1", "27.2", "27.1", "27.0.1", "27"] },
    { label: "iOS 26", prefix: "iOS ", versions: ["26.7.3", "26.7.2", "26.7.1", "26.7", "26.6.2", "26.6.1", "26.6", "26.5.2", "26.5.1", "26.5", "26.4.2", "26.4.1", "26.4", "26.3.1", "26.3", "26.2.1", "26.2", "26.1", "26.0.1", "26"] }
  ];

  // Field ids are those of .github/ISSUE_TEMPLATE/*.yml: GitHub fills its
  // issue form from query parameters named after them.
  var VERSION_FIELD = { id: "version-harvie", type: "harvie", label: "Version de Harvie", hint: "Sur Mac : Réglages > Général > Application. Sur iPhone : Réglages > À propos de Harvie." };
  var FORMS = {
    probleme: {
      title: "Signaler un problème",
      intro: "Décrivez ce qui ne fonctionne pas. Plus c'est précis, plus c'est rapide à corriger.",
      prefix: "[Problème] ",
      fields: [
        { id: "title", label: "En une phrase", required: true, placeholder: "Le téléchargement échoue sur un site" },
        { id: "version-harvie", type: "harvie", label: VERSION_FIELD.label, hint: VERSION_FIELD.hint, required: true },
        { id: "version-ios", type: "system", label: "Version de macOS ou d'iOS", hint: "Mac : menu Pomme > À propos de ce Mac. iPhone : Réglages > Général > Informations." },
        { id: "modele", label: "Modèle de Mac ou d'iPhone (facultatif)", hint: "Mac : menu Pomme > À propos de ce Mac. iPhone : Réglages > Général > Informations > Nom du modèle.", placeholder: "MacBook Air M3" },
        { id: "site", label: "Site concerné (facultatif)", hint: "Le nom du site suffit. Un lien seulement s'il est public : jamais le lien d'un message, d'un compte ou d'un partage privé.", placeholder: "Vimeo" },
        { id: "entree", type: "choice", label: "Par où le lien est arrivé", options: ["Non précisé", "Lien collé dans Harvie", "Bouton Coller ou barre des menus (Mac)", "Partager > Harvie", "Raccourcis ou Siri", "Extension Safari", "Extension Chrome (Mac)", "Sans rapport avec un lien"] },
        { id: "ce-qui-sest-passe", label: "Ce qui s'est passé", hint: "Et le message d'erreur exact s'il y en a un.", required: true, area: true },
        { id: "attendu", label: "Ce qui était attendu", required: true, area: true },
        { id: "etapes", label: "Étapes pour reproduire (facultatif)", area: true, placeholder: "1. Ouvrir la page dans Safari\n2. Toucher l'onglet Harvie\n3. Choisir la vidéo principale" }
      ],
      after: "Vous pourrez ajouter des captures d'écran sur GitHub, avant d'envoyer."
    },
    idee: {
      title: "Proposer une idée",
      intro: "Une fonction qui manque, quelque chose à rendre plus simple ?",
      prefix: "[Idée] ",
      fields: [
        { id: "title", label: "En une phrase", required: true, placeholder: "Pouvoir trier la Bibliothèque par taille" },
        { id: "idee", label: "Votre idée", hint: "Ce que vous aimeriez pouvoir faire dans Harvie.", required: true, area: true },
        { id: "pourquoi", label: "Pourquoi (facultatif)", hint: "Dans quelle situation cela vous servirait.", area: true },
        { id: "version-harvie", type: "harvie", label: VERSION_FIELD.label, hint: VERSION_FIELD.hint }
      ]
    },
    question: {
      title: "Poser une question",
      intro: "La réponse est peut-être déjà dans les questions fréquentes du site.",
      prefix: "[Question] ",
      fields: [
        { id: "title", label: "En une phrase", required: true, placeholder: "Comment se connecter à un site ?" },
        { id: "question", label: "Votre question", required: true, area: true },
        { id: "version-harvie", type: "harvie", label: VERSION_FIELD.label, hint: VERSION_FIELD.hint },
        { id: "version-ios", type: "system", label: "Version de macOS ou d'iOS", hint: "Mac : menu Pomme > À propos de ce Mac. iPhone : Réglages > Général > Informations." }
      ]
    }
  };
  var UNKNOWN_VERSION = "Je ne sais pas";
  var OTHER_SYSTEM = "Autre version";

  // Measured on the Projo site, 20/11/2026: a signed-out visitor goes through
  // the login page, which re-encodes the URL in return_to. Up to 4500
  // characters it is kept; from about 5000 GitHub fails (500), then drops
  // return_to and the message is lost without any error.
  var MAX_URL = 4500;

  // What must never reach a public issue. Kept narrow on purpose: naming a
  // site or pasting a public link is fine, a password, a session cookie or a
  // private or signed link is not.
  var SENSITIVE = [
    { re: /\b(password|passwd|pwd|mot de passe|mdp)\s*[=:]/i, why: "un mot de passe" },
    { re: /\bcookie\s*[:=]|\b(sessionid|sessdata|auth_token|ct0|csrftoken|ds_user_id|c_user|xs|sid|sid_tt|sessionid_ss|reddit_session|token_v2)=/i, why: "un cookie de connexion" },
    { re: /\bhttps?:\/\/\S*[?&](token|access_token|sig|signature|expires|oh|oe|x-amz-[a-z-]+|_nc_[a-z]+)=/i, why: "un lien privé ou signé" },
    { re: /\bhttps?:\/\/\S*\/(direct|messages|inbox)\//i, why: "le lien d'une conversation privée" },
    { re: /\bhttps?:\/\/\S*(instagram\.com\/accounts|facebook\.com\/settings|\/settings\/account)/i, why: "le lien d'une page de compte" }
  ];

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text != null) node.textContent = text;
    return node;
  }

  function option(value, text) {
    var o = el("option", null, text || value);
    o.value = value;
    return o;
  }

  var dialog = null;
  var opener = null;

  function buildDialog(kind) {
    var conf = FORMS[kind];
    var d = el("dialog", { class: "fb", "aria-labelledby": "fb-heading" });
    var form = el("form", { class: "fb-form", novalidate: "" });
    var head = el("div", { class: "fb-head" });
    head.appendChild(el("h2", { id: "fb-heading" }, conf.title));
    var close = el("button", { type: "button", class: "fb-close", "aria-label": "Fermer" });
    close.appendChild(el("span", { "aria-hidden": "true" }));
    close.addEventListener("click", function () { d.close(); });
    head.appendChild(close);
    form.appendChild(head);
    form.appendChild(el("p", { class: "fb-intro" }, conf.intro));

    var warn = el("div", { class: "fb-warn", role: "note" });
    warn.appendChild(el("strong", null, "Ce message sera public. "));
    warn.appendChild(document.createTextNode("Tout le monde peut lire les issues de Harvie sur GitHub. N'y mettez jamais de mot de passe, de cookie ni de lien privé."));
    form.appendChild(warn);

    conf.fields.forEach(function (f) {
      var wrap = el("div", { class: "fb-field" });
      var inputId = "fb-" + f.id;
      var label = el("label", { for: inputId }, f.label || "");
      var hint = el("p", { class: "fb-hint", id: inputId + "-hint" }, f.hint || "");
      var input;
      if (f.type === "harvie") {
        input = el("select", { id: inputId, name: f.id, disabled: "" });
        input.appendChild(option("", "Chargement des versions..."));
        fillHarvieVersions(input, wrap, f.required);
      } else if (f.type === "system") {
        input = el("select", { id: inputId, name: f.id });
        IOS.forEach(function (group) {
          var g = el("optgroup", { label: group.label });
          group.versions.forEach(function (v) { g.appendChild(option(group.prefix + v)); });
          input.appendChild(g);
        });
        input.appendChild(option(OTHER_SYSTEM));
        input.selectedIndex = 0; // newest version by default
      } else if (f.type === "choice") {
        input = el("select", { id: inputId, name: f.id });
        f.options.forEach(function (o) { input.appendChild(option(o)); });
      } else {
        input = el(f.area ? "textarea" : "input", { id: inputId, name: f.id, maxlength: f.area ? "2000" : "140" });
        if (f.area) input.rows = 4;
        else { input.type = "text"; input.setAttribute("autocomplete", "off"); }
        if (f.placeholder) input.placeholder = f.placeholder;
        if (f.required) input.required = true;
      }
      input.setAttribute("aria-describedby", inputId + "-hint");
      wrap.appendChild(label);
      wrap.appendChild(hint);
      wrap.appendChild(input);
      form.appendChild(wrap);
    });

    var consent = el("div", { class: "fb-consent" });
    var box = el("input", { type: "checkbox", id: "fb-consent", required: "" });
    consent.appendChild(box);
    consent.appendChild(el("label", { for: "fb-consent" }, "Je n'ai mis aucun mot de passe, cookie ni lien privé dans ce message."));
    form.appendChild(consent);

    var error = el("p", { class: "fb-error", role: "alert", id: "fb-error" });
    error.hidden = true;
    form.appendChild(error);

    var foot = el("div", { class: "fb-foot" });
    foot.appendChild(el("p", { class: "fb-note" }, "GitHub ouvre ensuite votre message, déjà rempli : relisez-le, cochez à nouveau la case de confidentialité, puis envoyez. Un compte GitHub gratuit est nécessaire." + (conf.after ? " " + conf.after : "")));
    var submit = el("button", { type: "submit", class: "btn btn-primary fb-submit", "aria-describedby": "fb-submit-why" }, "Continuer sur GitHub");
    foot.appendChild(submit);
    var why = el("p", { class: "fb-why", id: "fb-submit-why" }, "Cochez la case de confidentialité pour continuer.");
    foot.appendChild(why);
    form.appendChild(foot);

    // The consent box is mandatory: the button stays greyed out until it is ticked.
    function syncSubmit() {
      submit.disabled = !box.checked;
      why.hidden = box.checked;
    }
    box.addEventListener("change", syncSubmit);
    syncSubmit();

    // Any edit clears the previous error: it described the old content.
    form.addEventListener("input", function () { error.hidden = true; });
    form.addEventListener("change", function () { error.hidden = true; });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var problem = validate(form, conf, box);
      if (problem) {
        error.textContent = problem.message;
        error.hidden = false;
        if (problem.field) problem.field.focus();
        return;
      }
      error.hidden = true;
      var url = issueURL(kind, form, conf);
      if (url.length > MAX_URL) {
        // Share of the typed text to remove. Only the part of the URL that
        // comes from the text fields shrinks when the text does (each field
        // is sent twice, an accent takes 6 characters once encoded).
        var fixed = issueURL(kind, form, conf, true).length;
        var excess = Math.min(95, Math.max(5, Math.ceil((url.length - MAX_URL) / Math.max(1, url.length - fixed) * 100 / 5) * 5));
        error.textContent = "Le message est trop long pour être transmis à GitHub : raccourcissez-le d'environ " + excess + " %.";
        error.hidden = false;
        return;
      }
      window.open(url, "_blank", "noopener");
      // A blocked pop-up cannot be detected (noopener returns null): keep the
      // message, and give a link to open GitHub by hand.
      showReady(url);
    });

    var ready = el("div", { class: "fb-ready" });
    ready.hidden = true;
    ready.appendChild(el("h2", { id: "fb-ready-title", tabindex: "-1" }, "Votre message est prêt"));
    ready.appendChild(el("p", null, "GitHub l'a ouvert dans un nouvel onglet : relisez-le, cochez la case de confidentialité, puis envoyez."));
    var again = el("a", { class: "btn btn-primary", target: "_blank", rel: "noopener" }, "Rouvrir GitHub");
    var back = el("button", { type: "button", class: "fb-link" }, "Modifier le message");
    var done = el("button", { type: "button", class: "fb-link" }, "Fermer");
    var actions = el("div", { class: "fb-ready-actions" });
    actions.appendChild(again);
    actions.appendChild(back);
    actions.appendChild(done);
    ready.appendChild(actions);
    ready.appendChild(el("p", { class: "fb-note" }, "Rien ne s'est ouvert ? Votre navigateur a peut-être bloqué la fenêtre : utilisez \"Rouvrir GitHub\"."));
    back.addEventListener("click", function () { ready.hidden = true; form.hidden = false; submit.focus(); });
    done.addEventListener("click", function () { d.close(); });
    function showReady(url) {
      again.href = url;
      form.hidden = true;
      ready.hidden = false;
      ready.querySelector("#fb-ready-title").focus();
    }

    d.appendChild(form);
    d.appendChild(ready);
    d.addEventListener("close", function () {
      if (opener && document.contains(opener)) opener.focus();
    });
    // A click on the backdrop closes the dialog, but not the end of a text
    // selection dragged out of a field (press inside, release outside).
    var pressedOnBackdrop = false;
    d.addEventListener("pointerdown", function (event) { pressedOnBackdrop = event.target === d; });
    d.addEventListener("click", function (event) {
      if (event.target === d && pressedOnBackdrop) d.close();
      pressedOnBackdrop = false;
    });
    return d;
  }

  // Every published version of Harvie, newest selected. If the list cannot
  // be read (API limit, offline) or nothing is published yet, the field
  // becomes a plain text field.
  function fillHarvieVersions(select, wrap, required) {
    loadReleases().then(function (list) {
      if (!list.length) throw new Error("no release");
      select.textContent = "";
      var latest = list.filter(function (r) { return r.ipa || r.dmg; })[0] || list[0];
      list.forEach(function (r) {
        var value = r.version + (r.build ? " (" + r.build + ")" : "");
        select.appendChild(option(value, value + (r === latest ? " - dernière version" : "")));
      });
      select.appendChild(option(UNKNOWN_VERSION));
      select.selectedIndex = list.indexOf(latest);
      select.disabled = false;
    }).catch(function () {
      var input = el("input", { type: "text", id: select.id, name: select.name, maxlength: "40", autocomplete: "off", placeholder: "1.0" });
      input.setAttribute("aria-describedby", select.getAttribute("aria-describedby") || "");
      if (required) input.required = true;
      if (wrap.contains(select)) wrap.replaceChild(input, select);
    });
  }

  function validate(form, conf, box) {
    for (var i = 0; i < conf.fields.length; i++) {
      var f = conf.fields[i];
      var input = form.elements[f.id];
      if (!input || input.tagName === "SELECT") continue;
      var value = input.value.trim();
      if (f.required && !value) {
        return { field: input, message: "Le champ \"" + f.label + "\" est obligatoire." };
      }
      for (var j = 0; j < SENSITIVE.length; j++) {
        if (SENSITIVE[j].re.test(value)) {
          var name = form.querySelector("label[for='" + input.id + "']").textContent;
          return { field: input, message: "Le champ \"" + name + "\" semble contenir " + SENSITIVE[j].why + ". Retirez-le : ce message sera public." };
        }
      }
    }
    if (!box.checked) return { field: box, message: "Cochez la case de confidentialité pour continuer." };
    return null;
  }

  // Two ways to carry the message, both in the same URL:
  // - one query parameter per field id: GitHub fills its issue form with
  //   them (only once .github/ISSUE_TEMPLATE/ is on the default branch);
  // - "body": the whole message as Markdown, in the layout GitHub gives to an
  //   issue form answer. GitHub uses it when it shows the plain issue editor
  //   (template not on the default branch yet), so nothing is ever lost.
  function issueURL(kind, form, conf, fixedOnly) {
    var params = ["template=" + encodeURIComponent(kind + ".yml")];
    var body = [];
    function add(id, label, value) {
      params.push(encodeURIComponent(id) + "=" + encodeURIComponent(value));
      if (label) body.push("### " + label + "\n\n" + value);
    }
    conf.fields.forEach(function (f) {
      var input = form.elements[f.id];
      var value = input ? input.value.trim() : "";
      if (fixedOnly && input && input.tagName !== "SELECT") value = "";
      if (!value || (f.type === "choice" && value === f.options[0])) return;
      if (f.id === "title") { add("title", null, conf.prefix + value); return; }
      var label = form.querySelector("label[for='" + input.id + "']").textContent.replace(/ \(facultatif\)$/, "");
      add(f.id, label, value);
    });
    body.push("### Confidentialité\n\n- [x] Je n'ai mis aucun mot de passe, cookie ni lien privé dans ce message.");
    params.push("body=" + encodeURIComponent(body.join("\n\n")));
    return "https://github.com/" + REPO + "/issues/new?" + params.join("&");
  }

  function openForm(kind, from) {
    if (!FORMS[kind] || typeof HTMLDialogElement === "undefined") return false;
    if (dialog) dialog.remove();
    dialog = buildDialog(kind);
    document.body.appendChild(dialog);
    opener = from || null;
    dialog.showModal();
    var first = dialog.querySelector("#fb-title");
    if (first) first.focus();
    return true;
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest("[data-issue]");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (openForm(link.getAttribute("data-issue"), link)) event.preventDefault();
  });

  // ===== Motion ===========================================================
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Reveal: small details inside the feature visuals play once in view.
  var revealed = document.querySelectorAll("[data-reveal]");
  if (reduce.matches || !("IntersectionObserver" in window)) {
    revealed.forEach(function (node) { node.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.15 });
    revealed.forEach(function (node) { io.observe(node); });
  }

  // Tilt of the main visual (the Mac window, the iPhones), both ways: it
  // looks up while entering from the bottom of the screen, stands straight
  // around the middle, and looks down while leaving at the top. CSS
  // scroll-driven animation where supported; elsewhere (Firefox, older
  // Safari) this sets --tilt from 1 to -1.
  var supportsTimeline = window.CSS && CSS.supports && CSS.supports("animation-timeline: view()");
  // One per view; the one in the hidden view has no height and is skipped.
  var tilted = document.querySelectorAll(".js-tilt");
  if (tilted.length && !supportsTimeline && !reduce.matches) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight || 1;
      tilted.forEach(function (node) {
        var rect = node.getBoundingClientRect();
        if (!rect.height) return;
        // 0 when it starts to enter, 1 when it has left (same range as the
        // CSS "cover" range), with a flat plateau between 40 % and 60 %.
        var p = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
        var tilt = p < 0.4 ? 1 - p / 0.4 : p > 0.6 ? -(p - 0.6) / 0.4 : 0;
        node.style.setProperty("--tilt", tilt.toFixed(3));
        node.style.setProperty("--tilt-abs", Math.abs(tilt).toFixed(3));
      });
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("harvie-view", update);
    update();
  }
})();
