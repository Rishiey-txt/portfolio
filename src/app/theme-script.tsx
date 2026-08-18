export function ThemeScript() {
  const code = `(function(){try{var s=localStorage.getItem("theme");var mql=window.matchMedia("(prefers-color-scheme: light)");var r=(s==="light"||s==="dark")?s:(mql.matches?"light":"dark");document.documentElement.setAttribute("data-theme",r);document.documentElement.style.colorScheme=r;}catch(e){document.documentElement.setAttribute("data-theme","dark");}})();`;
  // eslint-disable-next-line react/no-danger
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
