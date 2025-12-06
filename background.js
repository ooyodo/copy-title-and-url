chrome.runtime.onInstalled.addListener(() => {
    // ページ上の何もないところ用
    const pageContexts = ["page"];
    chrome.contextMenus.create({ id: "copy-page-default", title: "ページのタイトルとURL (Default)", contexts: pageContexts });
    chrome.contextMenus.create({ id: "copy-page-slack", title: "ページのリンク (Slack)", contexts: pageContexts });
    chrome.contextMenus.create({ id: "copy-page-notion", title: "ページのリンク (Notion)", contexts: pageContexts });
    chrome.contextMenus.create({ id: "copy-page-markdown", title: "ページのリンク (Markdown)", contexts: pageContexts });

    // リンク用
    const linkContexts = ["link"];
    chrome.contextMenus.create({ id: "copy-link-default", title: "リンクのタイトルとURL (Default)", contexts: linkContexts });
    chrome.contextMenus.create({ id: "copy-link-slack", title: "リンク (Slack)", contexts: linkContexts });
    chrome.contextMenus.create({ id: "copy-link-notion", title: "リンク (Notion)", contexts: linkContexts });
    chrome.contextMenus.create({ id: "copy-link-markdown", title: "リンク (Markdown)", contexts: linkContexts });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    switch (info.menuItemId) {
        case "copy-page-default":
            copyPageInfo(tab, "default");
            break;
        case "copy-page-slack":
            copyPageInfo(tab, "slack");
            break;
        case "copy-page-notion":
            copyPageInfo(tab, "notion");
            break;
        case "copy-page-markdown":
            copyPageInfo(tab, "markdown");
            break;
        case "copy-link-default":
            copyLinkInfo(info, tab, "default");
            break;
        case "copy-link-slack":
            copyLinkInfo(info, tab, "slack");
            break;
        case "copy-link-notion":
            copyLinkInfo(info, tab, "notion");
            break;
        case "copy-link-markdown":
            copyLinkInfo(info, tab, "markdown");
            break;
    }
});

function formatText(title, url, format) {
    if (!title) return url;
    switch (format) {
        case "markdown":
            return `[${title}](${url})`;
        default:
            return `${title}\n${url}`;
    }
}

// ページ情報をタブ内で取得・生成してクリップボードにコピー
function copyPageInfo(tab, format) {
    chrome.scripting.executeScript({
        target: { tabId: tab.id },
        args: [format],
        func: (format) => {
            const title = document.title;
            const url = location.href;

            if (format === "slack" || format === "notion") {
                // HTMLでコピーしてリンクとして認識させる
                const html = `<a href="${url}">${title}</a>`;

                let plain = "";
                if (format === "slack") {
                    plain = `<${url}|${title}>`; // Slack Fallback
                } else {
                    plain = `[${title}](${url})`; // Notion Fallback (Markdown)
                }

                const blobHtml = new Blob([html], { type: "text/html" });
                const blobText = new Blob([plain], { type: "text/plain" });

                const data = [new ClipboardItem({
                    ["text/html"]: blobHtml,
                    ["text/plain"]: blobText,
                })];

                navigator.clipboard.write(data).then(() => {
                    console.log(`Copied to clipboard (HTML/${format})`);
                }).catch(err => {
                    console.error("Failed to copy:", err);
                });
            } else {
                // Other formats: Plain text copy
                const formatText = (t, u, f) => {
                    if (!t) return u;
                    switch (f) {
                        case "markdown": return `[${t}](${u})`;
                        default: return `${t}\n${u}`;
                    }
                };
                const text = formatText(title, url, format);
                navigator.clipboard.writeText(text).then(() => {
                    console.log("Copied to clipboard:", text);
                }).catch(err => {
                    console.error("Failed to copy:", err);
                });
            }
        }
    });
}

// リンク情報を取得してクリップボードにコピー
function copyLinkInfo(info, tab, format) {
    const linkUrl = info.linkUrl;

    // Content Scriptからリンクテキストを取得
    chrome.tabs.sendMessage(tab.id, { action: "getLinkText" }, (response) => {
        const linkText = (response && response.text) ? response.text : "";

        // データが揃ったらScript Injectionでクリップボード書き込み
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            args: [linkText, linkUrl, format],
            func: (text, url, format) => {

                if (format === "slack" || format === "notion") {
                    // HTML Copy
                    const title = text || url;
                    const html = `<a href="${url}">${title}</a>`;

                    let plain = "";
                    if (format === "slack") {
                        plain = `<${url}|${title}>`;
                    } else {
                        plain = `[${title}](${url})`;
                    }

                    const blobHtml = new Blob([html], { type: "text/html" });
                    const blobText = new Blob([plain], { type: "text/plain" });

                    const data = [new ClipboardItem({
                        ["text/html"]: blobHtml,
                        ["text/plain"]: blobText,
                    })];

                    navigator.clipboard.write(data).then(() => {
                        console.log(`Link info copied (HTML/${format})`);
                    }).catch(err => {
                        console.error("Failed to copy link info:", err);
                    });
                } else {
                    // Other formats
                    const formatText = (t, u, f) => {
                        if (!t) return u;
                        switch (f) {
                            case "markdown": return `[${t}](${u})`;
                            default: return `${t}\n${u}`;
                        }
                    };

                    const copyContent = formatText(text, url, format);
                    navigator.clipboard.writeText(copyContent).then(() => {
                        console.log("Link info copied:", copyContent);
                    }).catch(err => {
                        console.error("Failed to copy link info:", err);
                    });
                }
            }
        });
    });
}
