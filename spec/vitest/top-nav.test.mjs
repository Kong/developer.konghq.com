import { afterEach, beforeEach, expect, test } from "vitest";
import TopNav from "../../app/_assets/javascripts/components/top_nav";

// `top_nav.js` dismisses an open nav menu on any document click that lands
// outside `#top-nav`. The configuration menu is mounted inside the drawer, so a
// click on its desktop presentation (the gear and its popover) must still
// dismiss the nav menu the way it did when the mount sat outside the drawer,
// while a tap on the drawer's inline mobile theme row must leave an open nav
// item alone.
const NAV_DOM = `
  <div id="top-nav" class="top-nav">
    <div class="top-nav__controls">
      <button id="top-nav-back"></button>
      <button id="top-nav-close"></button>
    </div>
    <ul class="navbar-items">
      <li class="navbar-item" aria-haspopup="true" aria-expanded="false">
        <span class="navbar-item__trigger">Platform</span>
        <div class="navbar-item__menu"><a href="#">Overview</a></div>
      </li>
    </ul>
    <div class="configuration-menu-mount">
      <div class="configuration-menu-desktop">
        <button class="configuration-menu-trigger" type="button"></button>
        <div role="menu">
          <button class="configuration-menu-item" type="button" role="menuitemradio"></button>
        </div>
      </div>
      <div role="radiogroup">
        <button class="theme-radio" type="button" role="radio" aria-label="Light theme"></button>
      </div>
    </div>
  </div>
  <button id="top-nav-open"></button>
`;

let nav;

function clickOn(selector) {
  document
    .querySelector(selector)
    .dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

function navItemOpened() {
  return document
    .querySelector(".navbar-item")
    .classList.contains("navbar-item--opened");
}

beforeEach(() => {
  document.body.innerHTML = NAV_DOM;
  nav = new TopNav();
});

afterEach(() => {
  document.body.innerHTML = "";
  nav = null;
});

test("opening a nav item marks it opened", () => {
  clickOn(".navbar-item__trigger");
  expect(navItemOpened()).toBe(true);
});

test("the config desktop presentation inside the drawer dismisses an open nav item", () => {
  clickOn(".navbar-item__trigger");
  expect(navItemOpened()).toBe(true);

  clickOn(".configuration-menu-trigger");

  expect(navItemOpened()).toBe(false);
});

test("a click on an item in the config desktop popover dismisses an open nav item", () => {
  clickOn(".navbar-item__trigger");
  expect(navItemOpened()).toBe(true);

  clickOn(".configuration-menu-item");

  expect(navItemOpened()).toBe(false);
});

test("a tap on the inline theme row leaves an open nav item alone", () => {
  clickOn(".navbar-item__trigger");
  expect(navItemOpened()).toBe(true);

  clickOn(".theme-radio");

  expect(navItemOpened()).toBe(true);
});

test("a click outside the drawer dismisses an open nav item", () => {
  const outside = document.createElement("div");
  document.body.appendChild(outside);
  clickOn(".navbar-item__trigger");
  expect(navItemOpened()).toBe(true);

  outside.dispatchEvent(new MouseEvent("click", { bubbles: true }));

  expect(navItemOpened()).toBe(false);
});
