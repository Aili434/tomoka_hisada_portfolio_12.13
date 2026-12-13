(() => {
    const getUniqueFileName = (rawSrc, index, usedNames) => {
        try {
            const url = new URL(rawSrc, window.location.href);
            const baseName = decodeURIComponent(url.pathname.split('/').pop() || `work-${index + 1}`);
            const safeName = baseName.replace(/[\\/:*?"<>|]/g, '_') || `work-${index + 1}`;
            if (!usedNames.has(safeName)) {
                usedNames.add(safeName);
                return safeName;
            }
            const dotIndex = safeName.lastIndexOf('.');
            const stem = dotIndex > 0 ? safeName.slice(0, dotIndex) : safeName;
            const ext = dotIndex > 0 ? safeName.slice(dotIndex) : '';
            let counter = 2;
            let candidate = `${stem}-${counter}${ext}`;
            while (usedNames.has(candidate)) {
                counter += 1;
                candidate = `${stem}-${counter}${ext}`;
            }
            usedNames.add(candidate);
            return candidate;
        } catch {
            return `work-${index + 1}`;
        }
    };

    const triggerDownload = (blob, fileName) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    };

    document.addEventListener('DOMContentLoaded', () => {
        const btn = document.getElementById('bulk-download-btn');
        const statusEl = document.getElementById('bulk-download-status');
        if (!btn || typeof JSZip === 'undefined') return;

        btn.addEventListener('click', async () => {
            const imgs = Array.from(document.querySelectorAll('.artwork-preview img'));
            const links = Array.from(document.querySelectorAll('.site-url a'));

            if (imgs.length === 0 && links.length === 0) {
                if (statusEl) statusEl.textContent = 'ダウンロードできる作品が見つかりませんでした。';
                return;
            }

            btn.disabled = true;
            const originalHtml = btn.innerHTML;
            btn.textContent = 'ZIPを作成中...';
            if (statusEl) statusEl.textContent = '';

            try {
                const zip = new JSZip();
                const usedNames = new Set();
                let addedCount = 0;

                for (let i = 0; i < imgs.length; i += 1) {
                    const src = imgs[i].getAttribute('src');
                    if (!src) continue;
                    const resolvedUrl = new URL(src, window.location.href).href;
                    const response = await fetch(resolvedUrl);
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    const blob = await response.blob();
                    const fileName = getUniqueFileName(src, i, usedNames);
                    zip.file(fileName, blob);
                    addedCount += 1;
                }

                if (links.length > 0) {
                    const urlLines = links.map((a) => {
                        const card = a.closest('.mockup-showcase');
                        const title = card ? card.querySelector('h2')?.textContent?.trim() : '';
                        return title ? `${title}: ${a.href}` : a.href;
                    });
                    zip.file('urls.txt', urlLines.join('\n') + '\n');
                }

                const zipBlob = await zip.generateAsync({ type: 'blob' });
                const zipName = btn.dataset.zipName || 'portfolio-works.zip';
                triggerDownload(zipBlob, zipName);
                if (statusEl) {
                    const msg = addedCount > 0
                        ? `${addedCount}点の作品をZIPでダウンロードしました。`
                        : '作品URL一覧をZIPでダウンロードしました。';
                    statusEl.textContent = msg;
                }
            } catch (error) {
                console.error(error);
                if (statusEl) {
                    statusEl.textContent = '一括ダウンロードに失敗しました。Webサーバー上から開いているかご確認ください。';
                }
            } finally {
                btn.disabled = false;
                btn.innerHTML = originalHtml;
            }
        });
    });
})();
