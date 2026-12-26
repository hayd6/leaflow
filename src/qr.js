import { loadConfig, campaignDestination, sources } from "./campaign.js";
const go = new URLSearchParams(location.search).get("go");
if (go && Object.hasOwn(sources, go)) {
  location.replace(campaignDestination(await loadConfig(), go));
} else {
  location.replace(new URL("./", location.href));
}
