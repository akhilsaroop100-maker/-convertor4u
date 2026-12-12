(() => {
  const memory = new Map();
  const storage = {
    getItem(key) { try { return localStorage.getItem(key); } catch { return memory.get(key) ?? null; } },
    setItem(key, val) { try { localStorage.setItem(key,val); } catch { memory.set(key,val); } },
    removeItem(key) { try { localStorage.removeItem(key); } catch {} memory.delete(key); }
  };
  function read(key) {
    try {
      return JSON.parse(storage.getItem(key) || "[]").filter(item =>
        typeof item?.text === "string" && /^\/[a-z0-9-]+\/[a-z0-9-]+\/(?:\?[^#]*)?$/.test(item.url));
    } catch { return []; }
  }
  if (storage.getItem("convertor4u-theme") === "dark") document.body.classList.add("dark");
  document.querySelector(".theme")?.addEventListener("click", () => {
    storage.setItem("convertor4u-theme",document.body.classList.toggle("dark") ? "dark" : "light");
  });
  const catalog = JSON.parse(document.getElementById("catalog")?.textContent || "{}");
  if ("serviceWorker" in navigator && document.getElementById("catalog")) {
    navigator.serviceWorker.register("/converter-worker.js").catch(() => {});
  }
  for (const suffix of ["recent", "favorites", "theme"]) {
    const oldKey = `convert26-${suffix}`, newKey = `convertor4u-${suffix}`;
    if (storage.getItem(newKey) === null && storage.getItem(oldKey) !== null) storage.setItem(newKey, storage.getItem(oldKey));
  }
  const art = document.getElementById("orbit");
  if (art) for (let i=0;i<48;i++) {
    const a = i*Math.PI/24, ellipse = document.createElementNS(art.namespaceURI,"ellipse");
    const attrs = {cx:0,cy:0,rx:43,ry:43,transform:"matrix("+[Math.cos(a),0.44*Math.sin(a),0,0.9,94*Math.cos(a),41.36*Math.sin(a)].join(" ")+")"};
    for (const [k,v] of Object.entries(attrs)) ellipse.setAttribute(k,v);
    art.append(ellipse);
  }
  const box = document.querySelector("#converter");
  const commandForm = document.querySelector("#command-form");
  const commandInput = document.querySelector("#command-input");
  const commandResult = document.querySelector("#command-result");
  if (!box) return;

  const value = document.querySelector("#from-value");
  const from = document.querySelector("#from-unit");
  const to = document.querySelector("#to-unit");
  const result = document.querySelector("#result");
  const rate = document.querySelector("#rate");
  const formatMode = document.querySelector("#format-mode");
  const precision = document.querySelector("#precision");
  const multiPanel = document.querySelector("#multi-results");
  const providerStatus = document.querySelector("#provider-status");
  const searchResults = document.querySelector("#unit-search-results");
  let timer;
  let requestNumber = 0;
  let historyTimer, multiNumber = 0, queryNumber = 0;

  const selected = select => select.options[select.selectedIndex];
  for (const select of [from,to]) for (const o of select.options) o.dataset.slug = o.value;
  const unitSymbol = select => selected(select)?.dataset.symbol || "";
  const fraction = (number, denominator) => {
    const sign = number < 0 ? "−" : "";
    const absolute = Math.abs(number);
    let whole = Math.floor(absolute);
    let numerator = Math.round((absolute - whole) * denominator);
    if (numerator === denominator) { whole += 1; numerator = 0; }
    const gcd = (a, b) => b ? gcd(b, a % b) : a;
    if (!numerator) return `${sign}${whole}`;
    const divisor = gcd(numerator, denominator);
    return `${sign}${whole ? whole + " " : ""}${numerator / divisor}/${denominator / divisor}`;
  };
  const formatNumber = (number, targetSymbol = "", exactText = "") => {
    if (!Number.isFinite(number)) return "—";

    const digits = Number(precision?.value || 4);
    const mode = formatMode?.value || "auto";
    if (mode === "auto" && exactText) return exactText;
    if (mode === "fixed") return number.toFixed(digits);
    if (mode === "significant") return Number(number.toPrecision(digits)).toString();
    if (mode === "scientific") return number.toExponential(digits).replace("e+", "e");
    if (mode === "fraction" && targetSymbol === "in") return fraction(number, 2 ** digits);
    if (Math.abs(number) >= 1e12 || Math.abs(number) < 1e-8) return number.toExponential(8).replace("e+", "e");
    return Number(number.toPrecision(12)).toString();
  };
  const setProviderStatus = status => {
    if (!providerStatus) return;
    const labels = {live: "DATED RATES", cached: "CACHED RATES", unavailable: "RATES UNAVAILABLE", exact: "ON DEVICE"};
    providerStatus.classList.toggle("unavailable", status === "unavailable");
    providerStatus.innerHTML = `<i></i> ${labels[status] || "READY_"}`;
  };

  const definitions = () => catalog[box.dataset.category] || JSON.parse(document.getElementById("unit-data")?.textContent || "[]");
  const amountText = () => value.value.trim().replace(",", ".");
  function pairURL() {
    const query = new URLSearchParams({value:amountText(),format:formatMode.value,precision:precision.value});
    return "/" + box.dataset.category + "/" + from.value + "-to-" + to.value + "/?" + query;
  }
  async function api(path, params) {
    const response = await fetch("/api/" + path + "/?" + new URLSearchParams(params));
    if (!response.headers.get("content-type")?.includes("application/json"))
      throw Error("Service is starting. Try again shortly.");
    const data = await response.json();
    if (!response.ok || data.error) throw Error(data.error || "Conversion unavailable.");
    return data;
  }
  async function renderMulti() {
    const id = ++multiNumber;
    if (!multiPanel || multiPanel.hidden) return;
    const list = multiPanel.querySelector("ul");
    list.textContent = "Loading comparisons…";
    try {
      const category = box.dataset.category, amount = amountText();
      const units = definitions(), source = units.find(u => u.slug === from.value);
      const rows = category === "currency"
        ? (await api("multi-convert",{category,from:from.value,value:amount})).items
        : units.filter(u => u !== source).map(u => ({...u,result:UnitMath.convert(amount,source,u)}));
      if (id !== multiNumber) return;
      list.replaceChildren(...rows.map(item => {
        const row = document.createElement("li"), strong = document.createElement("strong"), label = document.createElement("span");
        strong.textContent = formatNumber(Number(item.result),item.symbol,item.result);
        label.textContent = item.symbol + " · " + item.name;
        row.append(strong,label); return row;
      }));
    } catch (error) { if (id === multiNumber) list.textContent = error.message; }
  }
  function calculate(event) {
    if (event?.type) { queryNumber++; if (commandResult) commandResult.replaceChildren(); }
    const id = ++requestNumber, category = box.dataset.category;
    multiNumber++;
    clearTimeout(timer); clearTimeout(historyTimer);
    const actions = document.querySelectorAll("#favorite,#copy,#share-conversion,#toggle-multi");
    actions.forEach(b => b.disabled = true);
    document.getElementById("favorite").textContent = "☆ FAVORITE";
    if (multiPanel) multiPanel.querySelector("ul").replaceChildren();
    const run = async () => {
      try {
        const amount = amountText();
        UnitMath.decimal(amount);
        if (!from.value || !to.value) throw Error("Choose two units.");
        const source = selected(from).dataset, target = selected(to).dataset;
        const data = category === "currency"
          ? await api("convert",{category,from:from.value,to:to.value,value:amount})
          : {result:UnitMath.convert(amount,source,target),rate:UnitMath.convert("1",source,target),provider_status:"exact"};
        if (id !== requestNumber) return;
        const shown = formatNumber(Number(data.result),unitSymbol(to),data.result);
        result.textContent = shown;
        result.classList.toggle("long-number",shown.length > 10);
        const dated = data.rate_date ? " · " + data.rate_date + (data.rate_stale ? " · last known rate" : "") : "";
        rate.textContent = "1 " + unitSymbol(from) + " = " + data.rate + " " + unitSymbol(to) + dated;
        setProviderStatus(data.provider_status);
        actions.forEach(b => b.disabled = false);
        if (event !== "initial") historyTimer = setTimeout(() => saveRecent(pairURL(),shown),350);
        renderMulti();
      } catch (error) {
        if (id !== requestNumber) return;
        result.textContent = "—";
        rate.textContent = category === "currency" && error instanceof TypeError ? "Connect to the internet for currency rates." : error.message;
        setProviderStatus(category === "currency" ? "unavailable" : "exact");
      }
    };
    if (category === "currency") {
      result.textContent = "…"; rate.textContent = "Checking dated exchange rates…";
      setProviderStatus("pending"); timer = setTimeout(run,250);
    } else run();
  }

  function saveRecent(url, converted) {
    const key = "convertor4u-recent";
    let items = read(key);
    const row = {url, text: `${value.value} ${from.value} → ${converted} ${to.value}`};
    items = [row, ...items.filter(item => item.url !== url)].slice(0, 5);
    storage.setItem(key, JSON.stringify(items)); renderLocal();
  }
  function renderLocal() {
    for (const [key, id] of [["convertor4u-recent", "recent-list"], ["convertor4u-favorites", "favorite-list"]]) {
      const element = document.getElementById(id); if (!element) continue;
      const items = read(key);
      element.replaceChildren();
      if (!items.length) { element.textContent = key.includes("recent") ? "Your recent conversions stay on this device." : "Star a conversion for quick access."; continue; }
      for (const item of items) {
        const row = document.createElement("p"), link = document.createElement("a"), remove = document.createElement("button");
        link.href = item.url;
        if (!item.url.includes("?") && key.endsWith("recent")) {
          const old = item.text.split(" ")[0];
          if (Number.isFinite(Number(old))) link.search = new URLSearchParams({value:old});
        }
        link.addEventListener("click", event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          const [,slug,pair] = link.pathname.split("/");
          const [left,right] = pair.split("-to-");
          if (!catalog[slug]?.some(u => u.slug === left) || !catalog[slug].some(u => u.slug === right)) return;
          event.preventDefault();
          loadCategory(slug); from.value = left; to.value = right;
          restore(new URL(link.href).searchParams);
          calculate(event); box.scrollIntoView();
        }); link.textContent = item.text;
        remove.type = "button"; remove.textContent = "REMOVE"; remove.dataset.removeLocal = key; remove.dataset.url = item.url; remove.setAttribute("aria-label", `Remove ${item.text}`);
        row.append(link, remove); element.append(row);
      }
    }
  }

  function loadCategory(slug, activeButton = null) {
    if (!Object.hasOwn(catalog,slug) || !catalog[slug].length) throw Error("Category unavailable.");
    const data = {units:catalog[slug]};
    box.dataset.category = slug;
    document.querySelectorAll(".category-tabs [data-category]").forEach(item => item.classList.toggle("active", item === activeButton || item.dataset.category === slug));
    const buildOptions = () => data.units.map(unit => {
      const option = document.createElement("option");
      option.dataset.slug = option.value = unit.slug; option.textContent = `${unit.name} · ${unit.symbol}`;
      option.dataset.scale = unit.scale; option.dataset.offset = unit.offset; option.dataset.symbol = unit.symbol; option.dataset.mode = unit.mode;
      option.dataset.search = [unit.name, unit.plural, unit.symbol, unit.slug, unit.aliases].join(" ");
      return option;
    });
    from.replaceChildren(...buildOptions()); to.replaceChildren(...buildOptions()); to.selectedIndex = Math.min(1, to.length - 1);
    if (slug === "temperature" && data.units.some(u => u.slug === "celsius") && data.units.some(u => u.slug === "fahrenheit")) {
      from.value = "celsius"; to.value = "fahrenheit";
    }
    const search = document.getElementById("unit-search");
    if (search) search.value = "";
    const picker = document.getElementById("category-picker");
    if (picker) picker.value = slug;
    document.querySelector("#unit-search")?.dispatchEvent(new Event("input"));
  }

  value.addEventListener("input", calculate); from.addEventListener("change", calculate); to.addEventListener("change", calculate);
  formatMode?.addEventListener("change", calculate); precision?.addEventListener("change", calculate);
  document.querySelector(".swap")?.addEventListener("click", () => { const current = from.value; from.value = to.value; to.value = current; calculate({type:"swap"}); });
  function clipboard(selector, getText) {
    document.querySelector(selector)?.addEventListener("click", async event => {
      const button = event.currentTarget, content = getText();
      try {
        await navigator.clipboard.writeText(content);
        button.dataset.label ||= button.textContent;
        button.textContent = "COPIED ✓";
        setTimeout(() => button.textContent = button.dataset.label,1200);
      } catch { window.prompt("Copy this text",content); }
    });
  }
  clipboard("#copy", () => value.value + " " + unitSymbol(from) + " = " + result.textContent + " " + unitSymbol(to) + "\n" + rate.textContent);
  clipboard("#share-conversion", () => location.origin + pairURL());
  document.querySelector("#favorite")?.addEventListener("click", event => {
    const key = "convertor4u-favorites", url = pairURL();
    let items = read(key);
    items = [{url, text: `${amountText()} ${from.value} → ${to.value}`}, ...items.filter(item => item.url !== url)].slice(0, 8);
    storage.setItem(key, JSON.stringify(items)); event.currentTarget.textContent = "★ FAVORITED"; renderLocal();
  });
  document.addEventListener("click", event => {
    const remove = event.target.closest("[data-remove-local]");
    if (remove) {
      clearTimeout(historyTimer);
      const key = remove.dataset.removeLocal;
      const items = read(key).filter(item => item.url !== remove.dataset.url);
      storage.setItem(key, JSON.stringify(items)); renderLocal();
    }
    const clear = event.target.closest("[data-clear-local]");
    if (clear) { clearTimeout(historyTimer); storage.removeItem(clear.dataset.clearLocal); renderLocal(); }
    const choose = event.target.closest("[data-unit-choice]");
    if (choose) { const select = choose.dataset.unitChoice === "from" ? from : to; select.value = choose.dataset.unitSlug; select.dispatchEvent(new Event("change")); }
  });
  document.querySelector("#toggle-multi")?.addEventListener("click", event => { multiPanel.hidden = false; event.currentTarget.setAttribute("aria-expanded", "true"); renderMulti(); });
  document.querySelector("#close-multi")?.addEventListener("click", () => { multiPanel.hidden = true; document.querySelector("#toggle-multi")?.setAttribute("aria-expanded", "false"); });
  document.querySelectorAll(".category-tabs [data-category]").forEach(button => button.addEventListener("click", event => { try { loadCategory(button.dataset.category, button); calculate(event); } catch (error) { rate.textContent = error.message; } }));
  const normalizeSearch = text => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9°/]+/g, " ").trim();
  const distance = (a, b) => { const row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let previous = row[0]; row[0] = i; for (let j = 1; j <= b.length; j++) { const saved = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1)); previous = saved; } } return row[b.length]; };
  const searchScore = (haystack, needle) => {
    if (!needle) return 0; if (haystack === needle) return 100; if (haystack.includes(needle)) return 80 - haystack.indexOf(needle);
    const words = haystack.split(" "); const closest = Math.min(...words.map(word => distance(word, needle)));
    return closest <= Math.max(1, Math.floor(needle.length / 3)) ? 50 - closest : -1;
  };
  document.querySelector("#unit-search")?.addEventListener("input", event => {
    const query = normalizeSearch(event.target.value);
    const options = [...from.options];
    for (const select of [from, to]) for (const option of select.options) option.hidden = Boolean(query) && searchScore(normalizeSearch(option.dataset.search || option.text), query) < 0;
    if (!searchResults) return;
    searchResults.replaceChildren(); searchResults.hidden = !query;
    if (!query) return;
    const matches = options.map(option => ({option, score: searchScore(normalizeSearch(option.dataset.search || option.text), query)})).filter(item => item.score >= 0).sort((a, b) => b.score - a.score).slice(0, 6);
    if (!matches.length) { searchResults.textContent = "No close unit matches."; return; }
    for (const {option} of matches) {
      const row = document.createElement("div"), name = document.createElement("strong"), fromButton = document.createElement("button"), toButton = document.createElement("button");
      name.textContent = option.text; fromButton.textContent = "USE FROM"; toButton.textContent = "USE TO";
      fromButton.type = toButton.type = "button"; fromButton.dataset.unitChoice = "from"; toButton.dataset.unitChoice = "to"; fromButton.dataset.unitSlug = toButton.dataset.unitSlug = option.value;
      row.append(name, fromButton, toButton); searchResults.append(row);
    }
  });
  document.getElementById("category-picker")?.addEventListener("change",event => {
    loadCategory(event.target.value); calculate(event);
  });
  commandForm?.addEventListener("submit",async event => {
    event.preventDefault();
    const id = ++queryNumber;
    commandResult.textContent = "Checking units…";
    try {
      const q = commandInput.value;
      if (!q.trim()) throw Error("Type a conversion such as 100 C to F.");
      const data = UnitMath.parse(q,catalog) || await api("query",{q});
      if (id !== queryNumber) return;
      UnitMath.decimal(data.amount);
      loadCategory(data.category);
      value.value = data.amount; from.value = data.from; to.value = data.to;
      calculate();
      const link = document.createElement("a");
      link.href = pairURL();
      link.textContent = "Open details for " + data.amount + " " + unitSymbol(from) + " → " + unitSymbol(to) + " ↗";
      commandResult.replaceChildren(link);
    } catch (error) {
      if (id === queryNumber) commandResult.textContent = error instanceof TypeError ? "Try a fixed unit such as 5 km to miles while offline." : error.message;
    }
  });
  document.addEventListener("keydown",event => {
    if (commandInput && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault(); commandInput.focus(); commandInput.select();
    }
  });
  function restore(params) {
    value.value = params.get("value") ?? "1";
    formatMode.value = params.get("format") || "auto";
    precision.value = params.get("precision") || "4";
    if (!formatMode.value) formatMode.value = "auto";
    if (!precision.value) precision.value = "4";
  }
  const params = new URLSearchParams(location.search);
  const category = params.get("category");
  if (category && Object.hasOwn(catalog,category)) loadCategory(category);
  for (const [name,select] of [["from",from],["to",to]]) {
    if ([...select.options].some(o => o.value === params.get(name))) select.value = params.get(name);
  }
  restore(params);
  renderLocal(); calculate(params.has("value") ? "shared" : "initial");

  const chart = document.querySelector("[data-currency-chart]");
  if (chart) (async () => {
    const canvas = chart.querySelector("canvas"), summary = chart.querySelector(".chart-summary");
    try {
      const response = await fetch(`/api/currency/history/?from=${encodeURIComponent(chart.dataset.from)}&to=${encodeURIComponent(chart.dataset.to)}&days=30`);
      const data = await response.json(); if (!response.ok || data.error) throw new Error(data.error || "History unavailable.");
      const values = data.points.map(point => Number(point.rate)), context = canvas.getContext("2d"), ratio = window.devicePixelRatio || 1;
      const width = canvas.clientWidth || 760, height = canvas.clientHeight || 260; canvas.width = width * ratio; canvas.height = height * ratio; context.scale(ratio, ratio);
      const min = Math.min(...values), max = Math.max(...values), range = max - min || 1, pad = 24;
      context.clearRect(0, 0, width, height); context.strokeStyle = getComputedStyle(document.body).getPropertyValue("--line"); context.lineWidth = 1;
      for (let i = 0; i < 4; i++) { const y = pad + (height - pad * 2) * i / 3; context.beginPath(); context.moveTo(pad, y); context.lineTo(width - pad, y); context.stroke(); }
      context.strokeStyle = getComputedStyle(document.body).getPropertyValue("--orange"); context.lineWidth = 3; context.beginPath();
      values.forEach((point, index) => { const x = pad + (width - pad * 2) * index / Math.max(values.length - 1, 1), y = height - pad - ((point - min) / range) * (height - pad * 2); index ? context.lineTo(x, y) : context.moveTo(x, y); }); context.stroke();
      const change = ((values.at(-1) / values[0] - 1) * 100).toFixed(2); summary.textContent = `${data.points[0].date} to ${data.points.at(-1).date} · ${values[0]} to ${values.at(-1)} · ${Number(change) >= 0 ? "+" : ""}${change}%`;
    } catch (error) { summary.textContent = `${error.message} Current conversion remains available when a cached rate exists.`; }
  })();
})();
