const channel = "https://baystep07-blip.github.io/mil-updates.";
async function refreshRelease() {
  const response = await fetch(channel + "/miles-channel.json", {cache: "no-cache"});
  if (!response.ok) return;
  const {state} = await response.json();
  const release = state?.release;
  if (release && typeof release.version === "string" && typeof release.file === "string" &&
      /^\d+(?:\.\d+){1,3}$/.test(release.version) && /^[a-f0-9]{64}$/.test(release.sha256) &&
      release.file === "MilLauncher-" + release.version + "-" + release.sha256.slice(0,16) + ".exe") {
    document.querySelector("#release-link").href = channel + "/" + release.file;
    document.querySelector("#release-note").textContent = "Опубликованная версия " + release.version;
  }
}
refreshRelease().catch(() => {});
