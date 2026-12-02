/* v1985 UI refresh - page-side bits (see rp_skin css twin rp_refresh.css): the Forge gets the full-screen title bar, the Buildings List view becomes a framed page
   with the in-page title bar (like Troops / Research). Runtime injection for the before / after check; the same changes go into test/index.html. */
(function () {
  var TP = (/\/test\/[^\/]*$/.test(location.pathname) ? "../" : "") + "art/ui/", U2 = function (n) { return "url(" + TP + n + ".webp?v=1814)"; };
  var st = document.createElement("style");
  st.textContent = "@media (max-width:900px){" +
    "html body #forgePanel > .ksbar .l{width:130px!important;background:" + U2("tb2_cap_long_left") + " 0 0/100% 100% no-repeat!important}" +
    "html body #forgePanel > .ksbar .r{width:130px!important;background:" + U2("tb2_cap_long_right") + " 0 0/100% 100% no-repeat!important}" +
    "html body #forgePanel > .ksbar{display:flex!important;margin:0 -61px!important}" +
    "html body #forgePanel > .ksbar .bk{left:100px!important} html body #forgePanel > .ksbar .t{left:158px!important;right:110px!important}" +
    "html body #buildingsModeContent > .ksbar .l{width:60px!important;background:" + U2("tb2_cap_short_left") + " 0 0/100% 100% no-repeat!important}" +
    "html body #buildingsModeContent > .ksbar .r{width:60px!important;background:" + U2("tb2_cap_short_right") + " 0 0/100% 100% no-repeat!important}" +
    "html body #buildingsModeContent > .ksbar .bk{left:29px!important} html body #buildingsModeContent > .ksbar .t{left:87px!important;right:20px!important}}";
  document.head.appendChild(st);
  var oF = window.renderForge; window.renderForge = function () { oF.apply(this, arguments); var p = document.getElementById("forgePanel"); if (p && !p.querySelector(":scope > .ksbar")) p.insertBefore(ksBarEl("FORGE", "", function () { closeForge(); }), p.firstChild); };
  var oB = window.renderBuildings; window.renderBuildings = function () { oB.apply(this, arguments); var el = document.getElementById("buildingsModeContent"); if (!el) return;
    var bv = "rig"; try { bv = localStorage.getItem("kingdom_bld_view_v1") || "rig"; } catch (e) {} el.classList.toggle("bv-list", bv === "list");
    if (!el.querySelector(":scope > .ksbar")) el.insertBefore(ksBarEl("Buildings", "🏗️", function () { setBldView("rig"); }), el.firstChild); };
})();
