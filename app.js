/* Hearth & Rye Bakehouse — Theme Persistence, Menu Filter, Pastry Box Builder & Pickup Ticket */
(function () {
  "use strict";

  var THEME_KEY = "hr_theme_v1";
  var VALID_THEMES = ["flour-linen", "rye-parchment", "hearth-ember"];

  function getTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (VALID_THEMES.indexOf(saved) !== -1) return saved;
    } catch (e) {}
    return "flour-linen";
  }

  function applyTheme(theme) {
    if (VALID_THEMES.indexOf(theme) === -1) theme = "flour-linen";
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
    document.querySelectorAll("[data-theme-choice]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-theme-choice") === theme ? "true" : "false");
    });
  }

  function initDrawer() {
    var openBtn = document.getElementById("menu-open-btn");
    var closeBtn = document.getElementById("menu-close-btn");
    var drawer = document.getElementById("mobile-drawer");
    if (!openBtn || !drawer) return;

    function close() {
      drawer.hidden = true;
      openBtn.setAttribute("aria-expanded", "false");
    }

    openBtn.addEventListener("click", function () {
      drawer.hidden = false;
      openBtn.setAttribute("aria-expanded", "true");
      if (closeBtn) closeBtn.focus();
    });
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        close();
        openBtn.focus();
      });
    }
    drawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", close);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !drawer.hidden) {
        close();
        openBtn.focus();
      }
    });
  }

  /* ---------- Menu Filter ---------- */
  function initMenuFilter() {
    var btns = document.querySelectorAll("[data-menu-filter]");
    var cards = document.querySelectorAll("[data-bake-cat]");
    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-menu-filter");
        btns.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        cards.forEach(function (card) {
          card.hidden = cat !== "all" && card.getAttribute("data-bake-cat") !== cat;
        });
      });
    });
  }

  /* ---------- Custom Pastry Box & Pre-Order Builder ---------- */
  var ITEMS = {
    boule: { name: "Country Sourdough Boule", price: 11.0, grams: 900 },
    rye: { name: "Seeded Dark Rye Loaf", price: 12.0, grams: 850 },
    croissant: { name: "Cultured Butter Croissant", price: 5.5, grams: 95 },
    cardamom: { name: "Cardamom Morning Knot", price: 6.0, grams: 110 },
    galette: { name: "Pear & Almond Galette", price: 8.5, grams: 160 },
    kouign: { name: "Brown Butter Kouign-Amann", price: 6.5, grams: 105 }
  };

  var COFFEE_FEES = {
    none: { label: "No Coffee Pairing", fee: 0 },
    carafe: { label: "Single-Origin Drip Carafe (64oz)", fee: 22 },
    coldbrew: { label: "Oat Milk Cold Brew Growler", fee: 16 }
  };

  var boxState = {
    qty: { boule: 1, rye: 0, croissant: 2, cardamom: 1, galette: 0, kouign: 0 },
    slicing: "whole",
    coffee: "none",
    giftTwine: false
  };

  function fmtMoney(n) {
    return "$" + n.toFixed(2);
  }

  function computeBox() {
    var lines = [];
    var subtotal = 0;
    var count = 0;
    var grams = 0;

    Object.keys(ITEMS).forEach(function (k) {
      var q = boxState.qty[k] || 0;
      if (q > 0) {
        var it = ITEMS[k];
        var lineAmt = it.price * q;
        lines.push({ label: q + "x " + it.name, amount: lineAmt });
        subtotal += lineAmt;
        count += q;
        grams += it.grams * q;
      }
    });

    var discRate = 0;
    var discLabel = "Add 4+ bakes to unlock 5% Baker's Box savings";
    if (count >= 12) {
      discRate = 0.15;
      discLabel = "Gathering Box Applied: 15% off baked goods";
    } else if (count >= 6) {
      discRate = 0.10;
      discLabel = "Half-Dozen Box Applied: 10% off baked goods";
    } else if (count >= 4) {
      discRate = 0.05;
      discLabel = "Baker's Box Applied: 5% off baked goods";
    }

    var discount = +(subtotal * discRate).toFixed(2);
    var coffeeObj = COFFEE_FEES[boxState.coffee] || COFFEE_FEES.none;
    var giftFee = boxState.giftTwine ? 3.0 : 0;
    var total = +(subtotal - discount + coffeeObj.fee + giftFee).toFixed(2);

    return {
      lines: lines,
      count: count,
      grams: grams,
      subtotal: subtotal,
      discount: discount,
      discLabel: discLabel,
      coffeeLabel: coffeeObj.label,
      coffeeFee: coffeeObj.fee,
      giftFee: giftFee,
      slicingLabel: boxState.slicing === "sliced" ? "Thick-Sliced Loaves" : "Whole Uncut Loaves",
      total: total
    };
  }

  function renderBox() {
    var res = computeBox();

    Object.keys(ITEMS).forEach(function (k) {
      var el = document.getElementById("qty-" + k);
      if (el) el.textContent = String(boxState.qty[k] || 0);
    });

    var listEl = document.getElementById("ticket-list");
    if (listEl) {
      listEl.innerHTML = "";
      if (res.lines.length === 0) {
        var emptyLi = document.createElement("li");
        emptyLi.textContent = "No bakes selected yet";
        listEl.appendChild(emptyLi);
      } else {
        res.lines.forEach(function (ln) {
          var li = document.createElement("li");
          var s1 = document.createElement("span");
          s1.textContent = ln.label;
          var s2 = document.createElement("strong");
          s2.textContent = fmtMoney(ln.amount);
          li.appendChild(s1);
          li.appendChild(s2);
          listEl.appendChild(li);
        });
      }
      if (res.coffeeFee > 0) {
        var cLi = document.createElement("li");
        cLi.innerHTML = "<span>" + res.coffeeLabel + "</span><strong>+" + fmtMoney(res.coffeeFee) + "</strong>";
        listEl.appendChild(cLi);
      }
      if (res.giftFee > 0) {
        var gLi = document.createElement("li");
        gLi.innerHTML = "<span>Baker's Twine &amp; Card</span><strong>+$3.00</strong>";
        listEl.appendChild(gLi);
      }
      if (res.discount > 0) {
        var dLi = document.createElement("li");
        dLi.innerHTML = "<span>Box Tier Savings</span><strong>-" + fmtMoney(res.discount) + "</strong>";
        listEl.appendChild(dLi);
      }
    }

    var badge = document.getElementById("ticket-discount-badge");
    if (badge) {
      badge.textContent = res.discount > 0
        ? res.discLabel + " (Save " + fmtMoney(res.discount) + ")"
        : res.discLabel;
    }

    var totalEl = document.getElementById("ticket-total-val");
    if (totalEl) totalEl.textContent = fmtMoney(res.total);

    var countChip = document.getElementById("ticket-count-chip");
    if (countChip) countChip.textContent = res.count + (res.count === 1 ? " Item" : " Items");

    var weightChip = document.getElementById("ticket-weight-chip");
    if (weightChip) {
      weightChip.textContent = res.grams >= 1000
        ? (res.grams / 1000).toFixed(2) + " kg Est."
        : res.grams + " g Est.";
    }

    var sliceChip = document.getElementById("ticket-slice-chip");
    if (sliceChip) sliceChip.textContent = res.slicingLabel;
  }

  function initBoxBuilder() {
    document.querySelectorAll("[data-step-item]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-step-item");
        var delta = parseInt(btn.getAttribute("data-step-delta"), 10);
        var next = (boxState.qty[key] || 0) + delta;
        if (next < 0) next = 0;
        if (next > 12) next = 12;
        boxState.qty[key] = next;
        renderBox();
      });
    });

    // Quick add buttons from Daily Bakes cards
    document.querySelectorAll("[data-quick-add]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-quick-add");
        boxState.qty[key] = Math.min(12, (boxState.qty[key] || 0) + 1);
        renderBox();
        var orig = btn.getAttribute("data-orig-label") || btn.textContent;
        btn.setAttribute("data-orig-label", orig);
        btn.textContent = "Added (" + boxState.qty[key] + " in Box)";
      });
    });

    document.querySelectorAll("[data-slice-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        boxState.slicing = btn.getAttribute("data-slice-choice");
        document.querySelectorAll("[data-slice-choice]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        renderBox();
      });
    });

    document.querySelectorAll("[data-coffee-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        boxState.coffee = btn.getAttribute("data-coffee-choice");
        document.querySelectorAll("[data-coffee-choice]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        renderBox();
      });
    });

    var giftChk = document.getElementById("gift-twine-chk");
    if (giftChk) {
      giftChk.addEventListener("change", function () {
        boxState.giftTwine = giftChk.checked;
        renderBox();
      });
    }

    var lockBtn = document.getElementById("lock-box-btn");
    if (lockBtn) {
      lockBtn.addEventListener("click", function () {
        var res = computeBox();
        var banner = document.getElementById("locked-box-banner");
        var notes = document.getElementById("pickup-notes");
        var summary = res.lines.map(function (l) { return l.label; }).join(", ");
        var fullSummary =
          (summary || "Custom Morning Box") + " · " + res.slicingLabel +
          (res.coffeeFee > 0 ? " · " + res.coffeeLabel : "") +
          (res.giftFee > 0 ? " · Gift Twine" : "") +
          " — Total " + fmtMoney(res.total);

        if (banner) {
          banner.hidden = false;
          banner.textContent = "Locked Morning Box: " + fullSummary;
        }
        if (notes) {
          notes.value = fullSummary;
        }
        var pickupSec = document.getElementById("pickup");
        if (pickupSec) pickupSec.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    renderBox();
  }

  /* ---------- Pickup Form Validation ---------- */
  function initPickupForm() {
    var form = document.getElementById("pickup-form");
    var status = document.getElementById("pickup-status");
    if (!form || !status) return;

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = document.getElementById("pickup-name").value.trim();
      var email = document.getElementById("pickup-email").value.trim();
      var date = document.getElementById("pickup-date").value.trim();
      var win = document.getElementById("pickup-window").value;

      if (!name || !email || email.indexOf("@") === -1 || !date) {
        status.hidden = false;
        status.className = "form-status is-error";
        status.textContent = "Please enter your name, a valid email address, and preferred pickup date to reserve your bake ticket.";
        return;
      }

      var code = "HR-" + (5000 + ((name.length * 173 + email.length * 61 + date.length * 97) % 4500));
      status.hidden = false;
      status.className = "form-status is-success";
      status.textContent =
        "Bake Ticket " + code + " reserved for " + name + " on " + date + " (" + win +
        "). Confirmation sent to " + email + " — please present this ticket at the Lyndale counter.";
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(getTheme());
    document.querySelectorAll("[data-theme-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.getAttribute("data-theme-choice"));
      });
    });
    initDrawer();
    initMenuFilter();
    initBoxBuilder();
    initPickupForm();
  });
})();
