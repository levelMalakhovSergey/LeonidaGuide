// "/" picks a language from the browser and forwards to /ru, /en or /pl.
// On a server deployment this moves to next-intl middleware.
export default function Root() {
  const script = `(function(){var l=(navigator.language||'ru').slice(0,2);var m={en:'en',pl:'pl'};location.replace('./'+(m[l]||'ru')+'/');})();`;
  return (
    <html lang="ru">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Leonida Guide</title>
        <script dangerouslySetInnerHTML={{ __html: script }} />
      </head>
      <body style={{ background: "#140a26", color: "#f7e9d4", fontFamily: "system-ui" }}>
        <p style={{ padding: 24 }}><a href="./ru/" style={{ color: "#2fe3e0" }}>Leonida Guide →</a></p>
      </body>
    </html>
  );
}
