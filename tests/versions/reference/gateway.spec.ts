import { dropdownPaths, readReleases } from "../../support/releases.js";
import { describeReferencePages } from "./cases.js";

const gatewayReleases = readReleases("products/gateway.yml");

describeReferencePages("Gateway reference pages", [
  {
    title: "auto generated page lists a page for each release within a major",
    path: "/gateway/pdk/reference/",
    robots: "follow,index",
    dropdown: dropdownPaths("/gateway/pdk/reference/", gatewayReleases),
  },
  {
    title: "plugin reference page lists a page for each release within a major",
    path: "/plugins/acme/reference/",
    robots: "follow,index",
    dropdown: dropdownPaths("/plugins/acme/reference/", gatewayReleases),
  },
  {
    title: "page with versioned: true lists a page for each release within a major",
    path: "/gateway/install/",
    robots: "follow,index",
    dropdown: dropdownPaths("/gateway/install/", gatewayReleases),
  },
]);
