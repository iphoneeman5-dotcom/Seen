const apiUrlEl = document.getElementById("apiUrl");
const tokenEl = document.getElementById("token");
const savedEl = document.getElementById("saved");

chrome.storage.sync.get(["seenToken", "seenApiUrl"]).then(({ seenToken, seenApiUrl }) => {
  if (seenToken) tokenEl.value = seenToken;
  apiUrlEl.value = seenApiUrl || "http://localhost:3000";
});

document.getElementById("save").addEventListener("click", async () => {
  await chrome.storage.sync.set({
    seenToken: tokenEl.value.trim(),
    seenApiUrl: apiUrlEl.value.trim().replace(/\/$/, ""),
  });
  savedEl.textContent = "Saved.";
  setTimeout(() => (savedEl.textContent = ""), 2000);
});
