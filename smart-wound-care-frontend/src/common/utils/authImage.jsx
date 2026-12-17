import { useEffect, useState } from 'react';
import axios from 'axios';

// Wound images now live behind /api/wound-images/file/{filename}, which
// requires a valid staff JWT (see WoundImageController's @PreAuthorize).
// A plain <img src="..."> or window.open(url) is a direct browser
// navigation — it can't attach an "Authorization: Bearer <token>" header,
// so it gets a 403 from Spring Security. The fix is to fetch the image
// ourselves (through axios, which does attach the header), get it back as
// a blob, and hand the browser a local blob: URL to render/open instead.

// relativeUrl is what the backend returns, e.g. "/api/wound-images/file/xxx.jpeg"
export async function fetchAuthImageBlobUrl(relativeUrl) {
    const token = localStorage.getItem('token');
    const fullUrl = `http://localhost:8080${relativeUrl}`;
    const res = await axios.get(fullUrl, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
    });
    return URL.createObjectURL(res.data);
}

// Hook: turns a relative wound-image URL into a local blob: URL you can
// pass straight to <img src>. Cleans up the object URL on unmount / change.
export function useAuthImage(relativeUrl) {
    const [blobUrl, setBlobUrl] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let currentObjectUrl = null;
        let cancelled = false;

        setBlobUrl(null);
        setFailed(false);

        if (!relativeUrl) return undefined;

        fetchAuthImageBlobUrl(relativeUrl)
            .then((url) => {
                if (cancelled) {
                    URL.revokeObjectURL(url);
                    return;
                }
                currentObjectUrl = url;
                setBlobUrl(url);
            })
            .catch((err) => {
                console.error('Failed to load wound image:', err);
                if (!cancelled) setFailed(true);
            });

        return () => {
            cancelled = true;
            if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
        };
    }, [relativeUrl]);

    return { blobUrl, failed };
}

// For "View" / "open in new tab" buttons.
//
// This does NOT navigate window.open() straight at the blob: URL. A plain
// <img> tag renders a blob by sniffing the actual file bytes, so it doesn't
// care what MIME type got attached to it — but a full-tab navigation to a
// blob: URL is stricter: Chrome decides "show this" vs "download this"
// purely from the Blob's declared type, and that can come back empty/wrong
// depending on how the browser read the response. When it guesses wrong,
// instead of showing the photo it silently downloads the raw file — which
// is exactly what was happening. So instead we open a blank tab and put an
// <img> in it ourselves, the same reliable path the gallery thumbnails use.
//
// The blank tab is opened FIRST, synchronously, before any awaiting —
// opening it only after the fetch resolves would happen outside the
// original click's "user gesture" window and get silently popup-blocked.
export function openAuthImage(relativeUrl) {
    const win = window.open('', '_blank');
    if (!win) {
        alert('Please allow pop-ups for this site to view the image.');
        return;
    }
    win.document.write(
        '<body style="margin:0;background:#111;color:#94a3b8;font-family:sans-serif;' +
        'display:flex;align-items:center;justify-content:center;min-height:100vh;">Loading image&hellip;</body>'
    );

    fetchAuthImageBlobUrl(relativeUrl)
        .then((blobUrl) => {
            win.document.open();
            win.document.write(
                '<title>Wound Image</title>' +
                '<body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh;">' +
                `<img src="${blobUrl}" style="max-width:100%;max-height:100vh;object-fit:contain;" />` +
                '</body>'
            );
            win.document.close();
            // Give the tab a moment to actually load the blob before revoking it.
            setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
        })
        .catch((err) => {
            console.error('Failed to open wound image:', err);
            win.document.body.textContent = "Couldn't load this image.";
        });
}

// Drop-in replacement for <img src={`http://localhost:8080${relativeUrl}`} />
// that fetches the image with the auth header instead of a bare navigation.
export function AuthImage({ src, alt, style, ...rest }) {
    const { blobUrl, failed } = useAuthImage(src);

    if (failed) {
        return (
            <div style={{ ...style, background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b91c1c', fontSize: '0.75rem', textAlign: 'center', padding: '0.5rem' }}>
                Couldn't load image
            </div>
        );
    }

    if (!blobUrl) {
        return (
            <div style={{ ...style, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '0.75rem' }}>
                Loading&hellip;
            </div>
        );
    }

    return <img src={blobUrl} alt={alt} style={style} {...rest} />;
}