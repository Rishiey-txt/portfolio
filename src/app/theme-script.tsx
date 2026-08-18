/** Blocking, pre-paint. Light is the default, so this only ever writes "dark". */
const script = `(function(){try{var t=localStorage.getItem("theme");
if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
if(t==="dark"){document.documentElement.dataset.theme="dark";
document.documentElement.style.colorScheme="dark";}}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
