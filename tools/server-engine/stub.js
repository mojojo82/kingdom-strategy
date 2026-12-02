// permissive browser stand-in: any DOM access returns a harmless object
var __NULLP = { parentNode:1, offsetParent:1, parentElement:1, nextSibling:1, previousSibling:1, firstChild:1, lastChild:1, nextElementSibling:1, previousElementSibling:1, firstElementChild:1, lastElementChild:1, host:1, ownerSVGElement:1, then:1 };
var __ZEROP = { offsetLeft:1, offsetTop:1, offsetWidth:1, offsetHeight:1, clientWidth:1, clientHeight:1, clientLeft:1, clientTop:1, scrollLeft:1, scrollTop:1, scrollWidth:1, scrollHeight:1, width:1, height:1, naturalWidth:1, naturalHeight:1, videoWidth:1, videoHeight:1, length:1, childElementCount:1, nodeType:1, scrollX:1, scrollY:1, currentTime:1, duration:1, readyState:1, left:1, top:1, right:1, bottom:1, x:1, y:1, value:0 };
var __ARRP = { children:1, childNodes:1, classList:0, files:1, touches:1, changedTouches:1 };
function __mk(name){ const f=function(){ return __mk(name+"()"); }; return new Proxy(f,{ get(t,k){ if(k===Symbol.toPrimitive) return ()=>""; if(k==="toString"||k==="valueOf") return ()=>""; if(k===Symbol.iterator) return function*(){}; if(typeof k==="string"){ if(__NULLP[k]) return null; if(__ZEROP[k]) return (k in t)?t[k]:0; if(__ARRP[k]) return (k in t)?t[k]:(t[k]=[]); if(k==="querySelectorAll"||k==="getElementsByClassName"||k==="getElementsByTagName"||k==="getClientRects") return ()=>[]; if(k==="closest"||k==="querySelector"&&name.startsWith("document.body")) return ()=>null; if(k==="getAttribute") return (a)=>(t["@"+a]!==undefined?t["@"+a]:null); if(k==="setAttribute") return (a,v)=>{t["@"+a]=String(v)}; if(k==="contains") return ()=>false; } if(k in t) return t[k]; return t[k]=__mk(name+"."+String(k)); }, set(t,k,v){ t[k]=v; return true; }, apply(){ return __mk(name+"()"); }, construct(){ return __mk("new "+name); } }); }
// ---- v1966: SERVER ENGINE stand-in (tools/build-server-engine.js). The game's own script runs inside Cloud Functions to referee fights (trade raids, later Arena / World PvP).
// No page, no network, no timers: DOM access returns harmless objects (above, from the Unity port's stub), storage is in memory, the clock is the server's.
var window = globalThis; var self = globalThis; var top = globalThis, parent = globalThis;
var document = __mk("document"); var navigator = { userAgent: "server", language: "en", maxTouchPoints: 0, onLine: false };
function __mkStore() { var m = {}; return { getItem: function (k) { k = String(k); return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem: function (k, v) { m[String(k)] = String(v); }, removeItem: function (k) { delete m[String(k)]; }, clear: function () { m = {}; }, key: function (i) { return Object.keys(m)[i] || null; }, get length() { return Object.keys(m).length; } }; }
var localStorage = __mkStore(), sessionStorage = __mkStore();
var location = { href: "https://server/", search: "", hash: "", hostname: "server", pathname: "/", origin: "https://server", protocol: "https:", host: "server", replace: function () {}, reload: function () {}, assign: function () {} };
var Image = function () { this.src = ""; this.complete = false; this.naturalWidth = 0; this.addEventListener = function () {}; };
var Audio = function () { return __mk("audio"); }; var AudioContext = function () { return __mk("audioctx"); }; var webkitAudioContext = AudioContext;
var requestAnimationFrame = function () { return 0; }, cancelAnimationFrame = function () {}, requestIdleCallback = function () { return 0; };
var matchMedia = function () { return { matches: false, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {} }; };
var getComputedStyle = function () { return __mk("style"); }, addEventListener = function () {}, removeEventListener = function () {}, dispatchEvent = function () { return true; };
var fetch = function () { return Promise.reject(new Error("offline")); }, XMLHttpRequest = function () { return __mk("xhr"); }, WebSocket = function () { return __mk("ws"); };
var innerWidth = 430, innerHeight = 932, devicePixelRatio = 1, screen = { width: 430, height: 932 }, history = { replaceState: function () {}, pushState: function () {} };
var MutationObserver = function () { return { observe: function () {}, disconnect: function () {} }; }, ResizeObserver = MutationObserver, IntersectionObserver = MutationObserver;
var CustomEvent = function (t, o) { this.type = t; this.detail = o && o.detail; }, Event = CustomEvent, KeyboardEvent = CustomEvent;
var alert = function () {}, confirm = function () { return false; }, prompt = function () { return null; };
var ksAsk = function () {}, ksTell = function () {}, ksNoAutofill = function () {}; /* v2001: the game's own "are you sure?" box (a separate <script> in the page) */
var firebase = undefined, Blob = function () {}, FileReader = function () { return __mk("fr"); };
var ksA = function (p) { return "../" + String(p || ""); }; /* the page's asset-path helper lives in another script */
