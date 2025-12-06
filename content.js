let lastContextMenuTarget = null;

document.addEventListener("contextmenu", (event) => {
    lastContextMenuTarget = event.target;
}, true);

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "getLinkText") {
        if (lastContextMenuTarget) {
            // Find closest anchor tag if the target itself isn't one (e.g. image inside link)
            const anchor = lastContextMenuTarget.closest('a');
            const text = anchor ? anchor.innerText : lastContextMenuTarget.innerText;
            sendResponse({ text: text || "" });
        } else {
            sendResponse({ text: "" });
        }
    }
});
