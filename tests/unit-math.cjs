// Run after seeding a local database. The Django management command supplies JSON on stdin.
const { strict: assert } = require("node:assert");
const { convert, parse } = require("../static/js/unit-math");
const { catalog, fixtures } = JSON.parse(require("node:fs").readFileSync(0,"utf8"));
for (const [category,i,j,input,expected] of fixtures) {
  const units = catalog[category];
  const actual = Number(convert(input,units[i],units[j]));
  const delta = Math.abs(actual-Number(expected));
  assert.ok(delta <= Math.max(1e-10, Math.abs(Number(expected))*1e-8),
    [category,i,j,input,expected,actual].join(" "));
}
for (const [query,expected] of [
  ["5 ft 11 in to cm","180.34"],["100 c to f","212"],["32 f to c","0"],
  ["-40 c to f","-40"],["1 GB to GiB","0.9313225746"],["1 km to m","1000"]
]) {
  const q = parse(query,catalog);
  assert.ok(q,query);
  const unit = slug => catalog[q.category].find(u=>u.slug===slug);
  assert.equal(convert(q.amount,unit(q.from),unit(q.to)),expected,query);
}
assert.equal(parse("1 m to kg",catalog),null);
assert.equal(parse("200 usd to zar",catalog).category,"currency");
const reciprocal = catalog["fuel-economy"].find(u=>u.mode==="reciprocal");
assert.throws(()=>convert("0",reciprocal,catalog["fuel-economy"][0]));
assert.throws(()=>convert("1e9999",catalog.length[0],catalog.length[1]));
console.log(fixtures.length+" server comparisons and all examples passed.");
