// Decimal inputs and database coefficients stay rational until the display boundary.
const UnitMath = (() => {
  function decimal(text) {
    const s = String(text).trim();
    const m = /^([+-]?)(\d*\.?\d+|\d+\.)(?:e([+-]?\d+))?$/i.exec(s);
    if (!m || s.length > 100 || Math.abs(Number(m[3] || 0)) > 200)
      throw Error("Enter a number with an exponent between −200 and 200.");
    const [whole, fraction = ""] = m[2].split(".");
    const power = fraction.length - Number(m[3] || 0);
    return [BigInt((m[1] === "-" ? "-" : "") + whole + fraction) * 10n ** BigInt(Math.max(-power, 0)),
            10n ** BigInt(Math.max(power, 0))];
  }
  function divide([a,b], [c,d]) {
    if (!c) throw Error("Cannot divide by zero in this conversion.");
    return [a*d,b*c];
  }
  function display([a,b]) {
    if (!a) return "0";
    const sign = (a < 0n) !== (b < 0n) ? "-" : "";
    if (a < 0n) a = -a;
    if (b < 0n) b = -b;
    let e = String(a).length - String(b).length;
    if (a * 10n ** BigInt(Math.max(0,-e)) < b * 10n ** BigInt(Math.max(0,e))) e--;
    const scientific = e < -8 || e >= 12;
    const places = scientific ? 8 - e : 10;
    a *= 10n ** BigInt(Math.max(places,0));
    b *= 10n ** BigInt(Math.max(-places,0));
    let q = a/b;
    const twice = 2n*(a%b);
    if (twice > b || (twice === b && q%2n)) q++;
    if (scientific && q === 1000000000n) { q /= 10n; e++; }
    const digits = String(q).padStart(scientific ? 9 : 11, "0");
    const point = scientific ? 1 : digits.length - 10;
    return sign + (digits.slice(0,point)+"."+digits.slice(point)).replace(/\.?0+$/, "") +
      (scientific ? "e"+e : "");
  }
  function convert(text, source, target) {
    const [a,b] = decimal(text);
    // The recurring 5/9 coefficient cannot be represented exactly by a DecimalField.
    const temperatures = {kelvin:[1n,1n,0n,1n], celsius:[1n,1n,27315n,100n],
      fahrenheit:[5n,9n,45967n,180n], rankine:[5n,9n,0n,1n]};
    if (Object.hasOwn(temperatures,source.slug) && Object.hasOwn(temperatures,target.slug)) {
      const [c,d,g,h] = temperatures[source.slug], [i,j,k,l] = temperatures[target.slug];
      return display(divide([(a*c*h+g*b*d)*l-k*b*d*h,b*d*h*l],[i,j]));
    }
    const [c,d] = decimal(source.scale), [g,h] = decimal(source.offset);
    const [i,j] = decimal(target.scale), [k,l] = decimal(target.offset);
    const [n,m] = source.mode === "reciprocal" ? divide([c,d],[a,b]) : [a*c*h+g*b*d,b*d*h];
    return display(target.mode === "reciprocal" ? divide([i,j],[n,m]) : divide([n*l-k*m,m*l],[i,j]));
  }
  function parse(text, catalog) {
    const input = text.trim();
    const height = /^(\d+)\s*(?:ft|feet|')\s*(\d+(?:\.\d+)?)\s*(?:in|inches|")\s*(?:to|in)\s+(.+)$/i.exec(input);
    const match = /^([+-]?(?:\d*\.?\d+)(?:e[+-]?\d+)?)\s*(.+?)\s+(?:to|into|in)\s+(.+)$/i.exec(input);
    if (!height && !match) return null;
    const [,amount,left,right] = height ? [null,String(Number(height[1])*12+Number(height[2])),"inch",height[3]] : match;
    function find(units, name) {
      return units.find(u => u.symbol === name) || units.find(u =>
        [u.name,u.plural,u.slug,u.symbol,...u.aliases.split(",")].some(s => s.trim().toLowerCase() === name.toLowerCase()));
    }
    for (const [category,units] of Object.entries(catalog)) {
      const a = find(units,left), b = find(units,right);
      if (a && b) return {category,amount,from:a.slug,to:b.slug};
    }
    return null;
  }
  return {convert,parse,decimal};
})();
if (typeof module !== "undefined") module.exports = UnitMath;
