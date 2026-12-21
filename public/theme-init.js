try {
  var saved = localStorage.getItem("llm_host_checker_theme");
  var resolved = saved === "light" || saved === "dark" ? saved : "dark";
  document.documentElement.classList.toggle("dark", resolved === "dark");
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute("content", resolved);
} catch (e) {}
