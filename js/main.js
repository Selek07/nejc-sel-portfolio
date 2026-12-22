// Entry point: the only script index.html loads.
// import runs each file once, in this order (same as the old script tags).
import './sections/intro.js';   // ./ means "starting from this file's folder"
import './ui/reveal.js';
import './ui/nav.js';
import './ui/compare.js';
import './sections/journey.js';
import './sections/contact.js';              // nav, journey, form: we split this one next
import './sections/about.js';
import './sections/work.js';
import './sections/hero.js';
import './sections/warp.js';