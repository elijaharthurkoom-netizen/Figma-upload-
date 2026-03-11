import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to handle Figma Proxy
  // Note: In a production environment, this would need to handle 
  // cookies, subdomains, and complex asset paths.
  app.get("/api/proxy", async (req, res) => {
    const targetUrl = req.query.url as string;
    if (!targetUrl) {
      return res.status(400).send("URL is required");
    }

    try {
      const response = await fetch(targetUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });

      let html = await response.text();

      // Inject Custom CSS and JS
      const injection = `
        <style id="figma-mobile-overrides">
          /* Hide native sidebars by default on mobile */
          [class*="fixed_sidebars--"] { display: none !important; }
          
          /* Canvas scaling and scroll prevention */
          html, body, #react-page {
            overflow: hidden !important;
            position: fixed !important;
            width: 100vw !important;
            height: 100vh !important;
          }

          /* Focus Mode: Scale panels when toggled via class on body */
          body.focus-mode [class*="layers_panel--"],
          body.focus-mode [class*="properties_panel--"] {
            display: block !important;
            transform: scale(1.2);
            transform-origin: top left;
            z-index: 9999;
          }
        </style>
        <script id="figma-mobile-bridge">
          (function() {
            let touchTimer;
            document.addEventListener('touchstart', (e) => {
              if (e.touches.length === 1) {
                touchTimer = setTimeout(() => {
                  const touch = e.touches[0];
                  const event = new MouseEvent('contextmenu', {
                    bubbles: true,
                    cancelable: true,
                    view: window,
                    button: 2,
                    buttons: 2,
                    clientX: touch.clientX,
                    clientY: touch.clientY
                  });
                  touch.target.dispatchEvent(event);
                }, 600); // 600ms for long press
              }
            });
            document.addEventListener('touchend', () => clearTimeout(touchTimer));
            document.addEventListener('touchmove', () => clearTimeout(touchTimer));

            // Listen for messages from parent to toggle focus mode
            window.addEventListener('message', (event) => {
              if (event.data === 'toggle-focus') {
                document.body.classList.toggle('focus-mode');
              }
              if (event.data.type === 'shortcut') {
                const keyEvent = new KeyboardEvent('keydown', {
                  key: event.data.key,
                  code: 'Key' + event.data.key.toUpperCase(),
                  bubbles: true
                });
                document.dispatchEvent(keyEvent);
              }
            });
          })();
        </script>
      `;

      html = html.replace("</head>", `${injection}</head>`);
      
      // Basic URL rewriting for relative paths (very limited)
      const baseUrl = new URL(targetUrl).origin;
      html = html.replace(/(src|href)="\/([^/])/g, `$1="${baseUrl}/$2`);

      res.send(html);
    } catch (error) {
      res.status(500).send("Proxy error: " + error);
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
